import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkGfm from 'remark-gfm';
import remarkRehype from 'remark-rehype';
import rehypeSanitize from 'rehype-sanitize';
import rehypeStringify from 'rehype-stringify';
import type { Element, Root, RootContent, Text } from 'hast';
import type { ArticleEmphasis } from './article-emphasis.ts';
import type { Locale } from './i18n/config.ts';
import { localizeHref } from './i18n/paths.ts';

function plainText(node: RootContent): string {
  if (node.type === 'text') return node.value;
  return node.type === 'element' ? node.children.map(plainText).join('') : '';
}

// Work on plain paragraphs after sanitization. Never search serialized HTML or
// alter nested links, lists, authored emphasis, tables, code or figure markers.
function emphasizeParagraphs(tree: Root, selection: ArticleEmphasis) {
  const paragraphs = tree.children.filter((node): node is Element =>
    node.type === 'element' && node.tagName === 'p'
  );
  const text = (value: string): Text => ({ type: 'text', value });
  function locate(quote: string) {
    if (!quote) return;
    const matches = paragraphs.filter(({ children }) =>
      children.length === 1 && children[0].type === 'text' &&
      !children[0].value.startsWith('{{') && children[0].value.includes(quote)
    );
    if (matches.length !== 1) return;
    const paragraph = matches[0];
    const value = plainText(paragraph);
    const start = value.indexOf(quote);
    if (start !== value.lastIndexOf(quote)) return;
    const end = start + quote.length;
    return { paragraph, before: value.slice(0, start), match: value.slice(start, end), after: value.slice(end) };
  }

  for (const tagName of ['mark', 'strong'] as const) {
    const quotes = tagName === 'mark' ? selection.marks : selection.bold;
    for (const quote of quotes) {
      const found = locate(quote);
      if (!found) continue;
      found.paragraph.children = [
        text(found.before),
        { type: 'element', tagName, properties: {}, children: [text(found.match)] },
        text(found.after),
      ];
    }
  }

  // A final reflection can be followed by a short sign-off or a paper link.
  // Split it in place so it is read once and the author’s order is preserved.
  const closing = locate(selection.closing);
  if (!closing || closing.after || !paragraphs.slice(-2).includes(closing.paragraph)) return;
  const { paragraph, before, match } = closing;
  if (before.trim()) {
    tree.children.splice(tree.children.indexOf(paragraph), 0, {
      type: 'element', tagName: 'p', properties: {}, children: [text(before.trimEnd())],
    });
  }
  paragraph.properties.className = ['article-closing'];
  paragraph.children = [text(match)];
}

// Build navigation from the sanitized tree. Section numbers are shared by
// both translations and don't expose author-supplied strings as DOM ids.
export async function renderArticle(
  markdown: string,
  locale?: Locale,
  labels: string[] = [],
  emphasis?: ArticleEmphasis,
) {
  const headings: Array<{ id: string; title: string }> = [];
  let minutes = 1;

  function prepareArticle() {
    return (tree: Root) => {
      const rules = tree.children.filter((node) => node.type === 'element' && node.tagName === 'hr');
      if (labels.length && rules.length === labels.length &&
          !tree.children.some((node) => node.type === 'element' && node.tagName === 'h2')) {
        rules.forEach((node, index) => {
          if (node.type !== 'element') return;
          node.tagName = 'h2';
          node.children = [{ type: 'text', value: labels[index] }];
        });
      }
      function visit(node: RootContent) {
        if (node.type !== 'element') return;
        if (locale && node.tagName === 'a' && typeof node.properties.href === 'string') {
          node.properties.href = localizeHref(node.properties.href, locale);
        }
        if (node.tagName === 'h2') {
          const title = plainText(node).trim();
          if (title) {
            const id = 'section-' + (headings.length + 1);
            node.properties.id = id;
            headings.push({ id, title });
          }
        }
        node.children.forEach(visit);
      }
      tree.children.forEach(visit);
      const text = tree.children.map(plainText).join(' ').replace(/\{\{[\w-]+\}\}/g, '');
      const han = text.match(/\p{Script=Han}/gu)?.length ?? 0;
      const words = text.replace(/\p{Script=Han}/gu, ' ').match(/[\p{L}\p{N}]+/gu)?.length ?? 0;
      minutes = Math.max(1, Math.ceil(han / 400 + words / 220));
      if (emphasis) emphasizeParagraphs(tree, emphasis);
    };
  }
  const file = await unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkRehype)
    .use(rehypeSanitize)
    .use(prepareArticle)
    .use(rehypeStringify)
    .process(markdown);
  return { html: String(file), headings, minutes };
}

export async function mdToHtml(markdown: string, locale?: Locale) {
  return (await renderArticle(markdown, locale)).html;
}
