import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkGfm from 'remark-gfm';
import remarkRehype from 'remark-rehype';
import rehypeSanitize from 'rehype-sanitize';
import rehypeStringify from 'rehype-stringify';
import type { Root, RootContent } from 'hast';
import type { Locale } from './i18n/config.ts';
import { localizeHref } from './i18n/paths.ts';

function plainText(node: RootContent): string {
  if (node.type === 'text') return node.value;
  return node.type === 'element' ? node.children.map(plainText).join('') : '';
}

// Build navigation from the sanitized tree. Section numbers are shared by
// both translations and don't expose author-supplied strings as DOM ids.
export async function renderArticle(markdown: string, locale?: Locale, labels: string[] = []) {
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
