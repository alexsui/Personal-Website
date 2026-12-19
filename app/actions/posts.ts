'use server';

import { revalidatePath } from 'next/cache';
import { revalidateLocalized } from '@/lib/i18n/revalidate';
import { requireAuth } from '@/lib/auth';
import { createPost, updatePost, deletePost } from '@/lib/db/posts';
import { generateSlug } from '@/lib/slug';

export async function createPostAction(formData: {
  title: string;
  date: string;
  summary: string;
  content: string;
  tags: string[];
  cover_url?: string;
}) {
  await requireAuth();
  const slug = generateSlug(formData.title);
  const post = await createPost({
    slug,
    title: formData.title,
    date: formData.date,
    summary: formData.summary,
    content: formData.content,
    tags: formData.tags.map((t) => t.toLowerCase()),
    cover_url: formData.cover_url ?? null,
    draft: true,
  });
  revalidateLocalized('/blog');
  revalidateLocalized('/about');
  revalidatePath('/sitemap.xml');
  revalidateLocalized('/');
  return post;
}

export async function updatePostAction(
  id: string,
  updates: {
    title?: string;
    slug?: string;
    date?: string;
    summary?: string;
    content?: string;
    tags?: string[];
    cover_url?: string | null;
    draft?: boolean;
  }
) {
  await requireAuth();
  if (updates.tags) {
    updates.tags = updates.tags.map((t) => t.toLowerCase());
  }
  const post = await updatePost(id, updates);
  revalidateLocalized('/blog');
  revalidateLocalized('/about');
  revalidatePath('/sitemap.xml');
  revalidateLocalized(`/blog/${post.slug}`);
  revalidateLocalized('/');
  return post;
}

export async function deletePostAction(id: string, slug: string) {
  await requireAuth();
  await deletePost(id);
  revalidateLocalized('/blog');
  revalidateLocalized('/about');
  revalidatePath('/sitemap.xml');
  revalidateLocalized(`/blog/${slug}`);
  revalidateLocalized('/');
}

export async function toggleDraftAction(id: string, slug: string, draft: boolean) {
  await requireAuth();
  await updatePost(id, { draft });
  revalidateLocalized('/blog');
  revalidateLocalized('/about');
  revalidatePath('/sitemap.xml');
  revalidateLocalized(`/blog/${slug}`);
  revalidateLocalized('/');
}
