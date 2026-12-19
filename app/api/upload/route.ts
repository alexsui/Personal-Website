import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { uploadFile } from '@/lib/storage';
import { isUploadTarget, maxBatchBytes, maxFiles, maxImageBytes } from '@/lib/upload-image';

const bodyLimit = maxBatchBytes + 64 * 1024; // allow multipart boundaries and headers
const tooLarge = () => NextResponse.json({ error: 'Upload too large' }, { status: 413 });
const invalid = () => NextResponse.json({ error: 'Invalid upload' }, { status: 400 });

export async function POST(request: NextRequest) {
  if (!(await getSession())) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const type = request.headers.get('content-type') ?? '';
  if (!request.body || !/^multipart\/form-data;/i.test(type)) return invalid();
  if (Number(request.headers.get('content-length')) > bodyLimit) return tooLarge();

  // Bound chunked requests too, before multipart parsing can buffer an unbounded body.
  let received = 0;
  const limited = request.body.pipeThrough(new TransformStream<Uint8Array, Uint8Array>({
    transform(chunk, controller) {
      received += chunk.byteLength;
      if (received > bodyLimit) throw new Error('Upload too large');
      controller.enqueue(chunk);
    },
  }));
  let data: FormData;
  try {
    data = await new Response(limited, { headers: { 'content-type': type } }).formData();
  } catch {
    return received > bodyLimit ? tooLarge() : invalid();
  }
  const bucket = data.get('bucket');
  const prefix = data.get('path') ?? '';
  const files = data.getAll('files');
  if (typeof prefix !== 'string' || !isUploadTarget(bucket, prefix) ||
      !files.length || !files.every((value): value is File => value instanceof File)) return invalid();
  if (files.length > maxFiles || files.some((file) => file.size > maxImageBytes) ||
      files.reduce((total, file) => total + file.size, 0) > maxBatchBytes) return tooLarge();

  const results = [];
  const errors = [];
  for (const file of files) {
    try {
      results.push({ filename: file.name, ...await uploadFile(bucket, prefix, file) });
    } catch {
      errors.push({ filename: file.name, error: 'Upload failed. Check image format and size.' });
    }
  }
  return NextResponse.json({ results, errors });
}
