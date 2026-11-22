import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkGfm from 'remark-gfm';
import remarkRehype from 'remark-rehype';
import rehypeSanitize from 'rehype-sanitize';
import rehypeStringify from 'rehype-stringify';
import type { Locale } from '@/lib/i18n/config';
import { localizeHref } from '@/lib/i18n/paths';

type HastNode = { type: string; tagName?: string; properties?: Record<string, unknown>; children?: HastNode[] };

// Keep readers in their language when an article links to another page on this site.
function rehypeLocalizeLinks(locale?: Locale) {
  return () => (tree: HastNode) => {
    if (!locale) return;
    const visit = (node: HastNode) => {
      if (node.tagName === 'a' && typeof node.properties?.href === 'string') {
        node.properties.href = localizeHref(node.properties.href, locale);
      }
      node.children?.forEach(visit);
    };
    visit(tree);
  };
}

export async function mdToHtml(markdown: string, locale?: Locale): Promise<string> {
  const file = await unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkRehype)
    .use(rehypeSanitize)
    .use(rehypeLocalizeLinks(locale))
    .use(rehypeStringify)
    .process(markdown);
  return String(file);
}
