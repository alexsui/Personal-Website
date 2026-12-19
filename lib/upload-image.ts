import { randomUUID } from 'node:crypto';
import sharp from 'sharp';

export const maxImageBytes = 10 * 1024 * 1024;
export const maxBatchBytes = 2 * maxImageBytes;
export const maxFiles = 8;
const contentTypes = new Map([
  ['jpeg', 'image/jpeg'], ['png', 'image/png'], ['webp', 'image/webp'],
]);

export type StorageBucket = 'gallery' | 'covers' | 'profile';

export function isUploadTarget(bucket: unknown, prefix: unknown): bucket is StorageBucket {
  if (bucket === 'gallery') {
    return typeof prefix === 'string' && (prefix === 'moments' || /^collections\/[a-zA-Z0-9][a-zA-Z0-9_-]{0,127}$/.test(prefix));
  }
  return (bucket === 'covers' || bucket === 'profile') && prefix === '';
}

export async function normalizeUpload(file: File, bucket: StorageBucket, prefix: string) {
  if (!isUploadTarget(bucket, prefix)) throw new Error('Invalid destination');
  if (!file.size || file.size > maxImageBytes) throw new Error('Please use an image up to 10 MB');
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) throw new Error('Use JPEG, PNG or WebP');
  const input = Buffer.from(await file.arrayBuffer());
  // Reject SVG and other decoders before handing the file to the image library.
  const magic = file.type === 'image/jpeg' ? input.subarray(0, 3).toString('hex') === 'ffd8ff'
    : file.type === 'image/png' ? input.subarray(0, 8).toString('hex') === '89504e470d0a1a0a'
    : input.toString('ascii', 0, 4) === 'RIFF' && input.toString('ascii', 8, 12) === 'WEBP';
  if (!magic) throw new Error('Invalid image');
  const image = sharp(input, { limitInputPixels: 60_000_000, failOn: 'warning' });
  const meta = await image.metadata();
  if (contentTypes.get(meta.format) !== file.type || (meta.pages ?? 1) !== 1) {
    throw new Error('Invalid or animated image');
  }
  // Re-encoding with sharp's defaults discards metadata, including EXIF GPS.
  const bytes = await image.autoOrient().webp({ quality: 90 }).toBuffer();
  if (bytes.length > maxImageBytes) throw new Error('Image too large after processing');
  const path = (prefix ? prefix + '/' : '') + randomUUID() + '.webp';
  return { bytes, path };
}
