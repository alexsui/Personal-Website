import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generate, generateSecret } from 'otplib';
import sharp from 'sharp';
import { authenticateAdmin, createLocalLimiter, loginKey } from '../../lib/login-guard.ts';
import { isUploadTarget, normalizeUpload } from '../../lib/upload-image.ts';

const valid = { ip: 'local', emailMatches: true, checkPassword: async () => true };

test('login limits span requests, expire, and reject a failed shared store', async () => {
  let now = 0;
  const reserve = createLocalLimiter(() => now);
  const results = await Promise.all(Array.from({ length: 10 }, () => authenticateAdmin({ ...valid, reserve })));
  assert.equal(results.filter(Boolean).length, 5);
  now += 15 * 60 * 1000;
  assert.ok(await authenticateAdmin({ ...valid, reserve }));
  assert.equal(await authenticateAdmin({ ...valid, reserve: async () => { throw new Error('offline'); } }), false);
  assert.equal(await authenticateAdmin({ ...valid, reserve, emailMatches: false }), false);
  assert.equal(await authenticateAdmin({ ...valid, reserve, checkPassword: async () => false }), false);
});

test('the admin limit applies across sources and the keys are pseudonymous', async () => {
  const reserve = createLocalLimiter();
  for (let i = 0; i < 20; i++) {
    assert.ok(await authenticateAdmin({ ...valid, ip: String(i), reserve }));
  }
  assert.equal(await authenticateAdmin({ ...valid, reserve }), false);
  assert.match(loginKey('example', 'ip:local'), /^[a-f0-9]{64}$/);
  assert.notEqual(loginKey('example', 'ip:local'), loginKey('example', 'admin'));
});

test('an enrolled admin needs a fresh authenticator code in addition to the password', async () => {
  const totpSecret = generateSecret();
  const reserve = createLocalLimiter();
  const options = { ...valid, reserve, totpSecret };
  assert.equal(await authenticateAdmin(options), false);
  assert.equal(await authenticateAdmin({ ...options, otp: 'bad' }), false);
  const otp = await generate({ secret: totpSecret });
  const results = await Promise.all([
    authenticateAdmin({ ...options, otp }),
    authenticateAdmin({ ...options, ip: 'second-instance', otp }),
  ]);
  assert.equal(results.filter(Boolean).length, 1);
});

test('new uploads permit only known targets and reject invalid images and mislabeled files', async () => {
  assert.equal(isUploadTarget('gallery', 'collections/Tamsui'), true);
  assert.equal(isUploadTarget('gallery', 'moments'), true);
  for (const path of ['collections/../foo', 'collections/%2f', 'collections/', '', 'moments/child']) {
    assert.equal(isUploadTarget('gallery', path), false);
  }
  assert.equal(isUploadTarget('other', ''), false);
  assert.equal(isUploadTarget('profile', 'moments'), false);
  const png = await sharp({ create: { width: 4, height: 2, channels: 3, background: 'green' } }).png().toBuffer();
  for (const bytes of [png, '<svg/>', Buffer.from([255, 216, 255, 0])]) {
    await assert.rejects(normalizeUpload(new File([bytes], 'test.jpg', { type: 'image/jpeg' }), 'profile', ''));
  }
});

test('re-encoding rotates pixels, strips metadata and never reuses the client path', async () => {
  const source = await sharp({ create: { width: 4, height: 2, channels: 3, background: 'green' } })
    .withMetadata({ orientation: 6 }).jpeg().toBuffer();
  const file = new File([source], '../../private.jpg', { type: 'image/jpeg' });
  const a = await normalizeUpload(file, 'gallery', 'moments');
  const b = await normalizeUpload(file, 'gallery', 'moments');
  assert.notEqual(a.path, b.path);
  assert.match(a.path, /^moments\/[0-9a-f-]{36}\.webp$/);
  const meta = await sharp(a.bytes).metadata();
  assert.equal(meta.format, 'webp');
  assert.equal(meta.exif, undefined);
  assert.equal(meta.orientation, undefined);
  assert.deepEqual([meta.width, meta.height], [2, 4]);
});
