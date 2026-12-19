'use server';

import { requireAuth } from '@/lib/auth';
import { mdToHtml } from '@/lib/markdown';

export async function renderMarkdown(md: string): Promise<string> {
  await requireAuth();
  if (typeof md !== 'string' || md.length > 250_000) throw new Error('Invalid preview');
  return mdToHtml(md);
}
