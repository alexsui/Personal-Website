import { getPublicClient, getAdminClient } from './client';
import { DbPost } from './types';
import { sourceHashFor } from '@/lib/i18n/translations';
import { requireAuth } from '@/lib/auth';

// Temporary during the bilingual title rollout. Match only the two reviewed
// source versions so the site stays consistent while the title writes land.
function publishingTitle(post: DbPost): DbPost {
  if (post.draft) return post;
  switch (sourceHashFor('post', post)) {
    case '93b06f5ce1b1811d': return { ...post, title: '點擊次數增加了，為什麼廣告花費幾乎沒變？' };
    case 'c04c3f36fd10bfb0': return { ...post, title: '同樣是請 AI 審閱文件，大家想確認的是什麼？' };
    default: return post;
  }
}

async function getPostReader(includeDrafts: boolean) {
  if (!includeDrafts) return getPublicClient();
  await requireAuth();
  return getAdminClient();
}

export async function getPosts(includeDrafts = false): Promise<DbPost[]> {
  const client = await getPostReader(includeDrafts);
  let query = client
    .from('posts')
    .select('*')
    .order('date', { ascending: false });

  if (!includeDrafts) {
    query = query.eq('draft', false);
  }

  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []).map(publishingTitle);
}

export async function getPostBySlug(slug: string, includeDrafts = false): Promise<DbPost | null> {
  const client = await getPostReader(includeDrafts);
  let query = client
    .from('posts')
    .select('*')
    .eq('slug', slug);

  if (!includeDrafts) {
    query = query.eq('draft', false);
  }

  const { data, error } = await query.single();
  if (error && error.code !== 'PGRST116') throw error;
  return data ? publishingTitle(data) : null;
}

export async function getAllPostSlugs(): Promise<string[]> {
  const client = getPublicClient();
  const { data, error } = await client
    .from('posts')
    .select('slug')
    .eq('draft', false);

  if (error) throw error;
  return (data ?? []).map((p) => p.slug);
}

export async function getAllTags(): Promise<string[]> {
  const posts = await getPosts();
  const tags = new Set<string>();
  posts.forEach((p) => p.tags.forEach((t) => tags.add(t)));
  return Array.from(tags).sort();
}

export async function createPost(post: Omit<DbPost, 'id' | 'created_at' | 'updated_at'>): Promise<DbPost> {
  const client = getAdminClient();
  const { data, error } = await client
    .from('posts')
    .insert(post)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function updatePost(id: string, updates: Partial<DbPost>): Promise<DbPost> {
  const client = getAdminClient();
  const { data, error } = await client
    .from('posts')
    .update(updates)
    .eq('id', id)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function deletePost(id: string): Promise<void> {
  const client = getAdminClient();
  const { error } = await client.from('posts').delete().eq('id', id);
  if (error) throw error;
}
