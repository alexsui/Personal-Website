import { getPublicClient, getAdminClient } from './client';
import { DbAboutSection, AboutSectionType } from './types';
import { sourceHashFor } from '@/lib/i18n/translations';

// Stage the reviewed copy until the English CMS record is updated.
// Only the exact previous version can be replaced.
function stageMomoExperience(section: DbAboutSection): DbAboutSection {
  if (section.type !== 'experience' || section.title !== 'momo' ||
      sourceHashFor('about', section) !== '60abc95bbb83c919') return section;

  const bullets = [
    'Increased **product-page ad revenue by 39%** by building a sequence-based user-tower retrieval channel, filling more ad slots with relevant candidates.',
    'Increased **ad CTR by 6.75%** by upgrading the CTR ranking model with a DIN user-behavior sequence module and page-to-candidate item interaction features.',
    ...(section.content.bullets as string[]).slice(2),
  ];
  return { ...section, content: { ...section.content, bullets } };
}

export async function getAboutSections(): Promise<DbAboutSection[]> {
  const client = getPublicClient();
  const { data, error } = await client
    .from('about_sections')
    .select('*')
    .order('sort_order', { ascending: true });

  if (error) throw error;
  return (data ?? []).map(stageMomoExperience);
}

export async function getAboutSectionsByType(
  type: AboutSectionType
): Promise<DbAboutSection[]> {
  const client = getPublicClient();
  const { data, error } = await client
    .from('about_sections')
    .select('*')
    .eq('type', type)
    .order('sort_order', { ascending: true });

  if (error) throw error;
  return (data ?? []).map(stageMomoExperience);
}

export async function createAboutSection(
  section: Omit<DbAboutSection, 'id' | 'created_at' | 'updated_at'>
): Promise<DbAboutSection> {
  const client = getAdminClient();
  const { data, error } = await client
    .from('about_sections')
    .insert(section)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function updateAboutSection(
  id: string,
  updates: Partial<DbAboutSection>
): Promise<DbAboutSection> {
  const client = getAdminClient();
  const { data, error } = await client
    .from('about_sections')
    .update(updates)
    .eq('id', id)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function deleteAboutSection(id: string): Promise<void> {
  const client = getAdminClient();
  const { error } = await client.from('about_sections').delete().eq('id', id);
  if (error) throw error;
}
