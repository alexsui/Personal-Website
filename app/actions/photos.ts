'use server';

import { revalidatePath } from 'next/cache';
import { revalidateLocalized } from '@/lib/i18n/revalidate';
import { requireAuth } from '@/lib/auth';
import { createPhoto, deletePhoto, reorderPhotos } from '@/lib/db/photos';
import { deleteFile } from '@/lib/storage';

export async function createPhotoAction(photo: {
  collection_id: string | null;
  storage_path: string;
  filename: string;
  sort_order: number;
}) {
  await requireAuth();
  const newPhoto = await createPhoto({
    collection_id: photo.collection_id,
    storage_path: photo.storage_path,
    filename: photo.filename,
    alt: null,
    sort_order: photo.sort_order,
  });
  revalidateLocalized('/projects');
  revalidateLocalized('/');
  return newPhoto;
}

export async function deletePhotoAction(
  id: string,
  storagePath: string,
  collectionSlug?: string
) {
  await requireAuth();
  await deleteFile('gallery', storagePath);
  const deletedCoverPhoto = await deletePhoto(id);
  if (deletedCoverPhoto) revalidatePath('/sitemap.xml');
  revalidateLocalized('/projects');
  if (collectionSlug) revalidateLocalized(`/projects/${collectionSlug}`);
  revalidateLocalized('/');
}

export async function reorderPhotosAction(
  updates: Array<{ id: string; sort_order: number }>,
  collectionSlug?: string
) {
  await requireAuth();
  await reorderPhotos(updates);
  if (collectionSlug) revalidateLocalized(`/projects/${collectionSlug}`);
}
