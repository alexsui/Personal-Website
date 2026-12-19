import { getAdminClient } from '@/lib/db/client';
import { normalizeUpload, type StorageBucket } from './upload-image';
export type { StorageBucket } from './upload-image';

export function getPublicUrl(bucket: StorageBucket, path: string): string {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  return `${supabaseUrl}/storage/v1/object/public/${bucket}/${path}`;
}

export async function uploadFile(bucket: StorageBucket, prefix: string, file: File) {
  const { path, bytes } = await normalizeUpload(file, bucket, prefix);
  const { error } = await getAdminClient().storage
    .from(bucket)
    .upload(path, bytes, { contentType: 'image/webp', upsert: false });
  if (error) throw new Error('Upload failed');
  return { url: getPublicUrl(bucket, path), storagePath: path };
}

export async function deleteFile(
  bucket: StorageBucket,
  path: string
): Promise<void> {
  const supabase = getAdminClient();
  const { error } = await supabase.storage.from(bucket).remove([path]);
  if (error) throw new Error(`Delete failed: ${error.message}`);
}
