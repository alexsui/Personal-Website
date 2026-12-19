import { createHmac } from 'node:crypto';
import { verify } from 'otplib';

export type Reserve = (key: string, maxAttempts: number) => Promise<boolean>;
const windowMs = 15 * 60 * 1000;

export function createLocalLimiter(now = Date.now): Reserve {
  const attempts = new Map<string, { count: number; expiry: number }>();
  return async (key, maxAttempts) => {
    const time = now();
    const current = attempts.get(key);
    if (!current || current.expiry <= time) {
      if (attempts.size >= 1024) {
        for (const [id, item] of attempts.entries()) {
          if (item.expiry <= time) attempts.delete(id);
        }
        if (attempts.size >= 1024) return false;
      }
      attempts.set(key, { count: 1, expiry: time + windowMs });
      return true;
    }
    if (current.count >= maxAttempts) return false;
    current.count += 1;
    return true;
  };
}

export function loginKey(secret: string, key: string) {
  return createHmac('sha256', secret).update(key).digest('hex');
}

// Each configured server instance uses the same store. Reserve before the
// password check so parallel requests can't all pass a separate "read" step.
export async function authenticateAdmin({
  ip, emailMatches, checkPassword, otp, totpSecret, reserve,
}: {
  ip: string;
  emailMatches: boolean;
  checkPassword: () => Promise<boolean>;
  otp?: string;
  totpSecret?: string;
  reserve: Reserve;
}) {
  try {
    if (!await reserve('ip:' + ip, 5) || !emailMatches) return false;
    if (!await reserve('admin', 20) || !await checkPassword()) return false;
    if (!totpSecret) return true;
    if (!otp || !/^\d{6}$/.test(otp)) return false;
    const result = await verify({ token: otp, secret: totpSecret, epochTolerance: [30, 0] });
    return result.valid && 'timeStep' in result && await reserve('totp:' + result.timeStep, 1);
  } catch {
    // A database outage or bad TOTP configuration must never bypass a check.
    return false;
  }
}
