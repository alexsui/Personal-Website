import { NextAuthOptions, getServerSession } from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';
import bcrypt from 'bcryptjs';
import { isIP } from 'node:net';
import { getAdminClient } from './db/client';
import { authenticateAdmin, createLocalLimiter, loginKey, type Reserve } from './login-guard';

const localLimiter = createLocalLimiter();
const totpSecret = process.env.ADMIN_TOTP_SECRET;
export const mfaRequired = Boolean(totpSecret) || process.env.ADMIN_REQUIRE_MFA === 'true';
const shared = mfaRequired || process.env.ADMIN_SHARED_LIMITS === 'true';
const secret = process.env.NEXTAUTH_SECRET;

const sharedLimiter: Reserve = async (key, maxAttempts) => {
  if (!secret) return false;
  const { data, error } = await getAdminClient().rpc('consume_admin_attempt', {
    key_hash_input: loginKey(secret, key),
    max_attempts: maxAttempts,
  });
  return !error && data === true;
};

export const authOptions: NextAuthOptions = {
  // Sign out existing password-only sessions on MFA enrollment or key rotation.
  ...(mfaRequired && secret ? { secret: loginKey(secret, 'mfa:' + (totpSecret ?? 'missing')) } : {}),
  providers: [
    CredentialsProvider({
      name: 'Admin Login',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
        otp: { label: 'Authenticator code', type: 'text' },
      },
      async authorize(credentials, req) {
        const adminEmail = process.env.ADMIN_EMAIL;
        const rawHash = process.env.ADMIN_PASSWORD_HASH;
        if (!adminEmail || !rawHash || (mfaRequired && (!totpSecret || !secret))) return null;
        if (typeof credentials?.email !== 'string' || typeof credentials.password !== 'string' ||
            !credentials.password || credentials.password.length > 1024) return null;

        // The hosting proxy must overwrite these headers. The account limit is
        // independent of all IP headers.
        const forwarded = req.headers?.['x-forwarded-for'] ?? req.headers?.['x-real-ip'];
        const source = typeof forwarded === 'string' ? forwarded.split(',')[0].trim() : '';
        const hash = rawHash.startsWith('$2') ? rawHash : Buffer.from(rawHash, 'base64').toString('utf8');
        const valid = await authenticateAdmin({
          ip: isIP(source) ? source : 'unknown',
          emailMatches: credentials.email === adminEmail,
          checkPassword: () => bcrypt.compare(credentials.password, hash),
          otp: credentials.otp,
          totpSecret,
          reserve: shared ? sharedLimiter : localLimiter,
        });
        return valid ? { id: '1', email: adminEmail, name: 'Admin' } : null;
      },
    }),
  ],
  session: { strategy: 'jwt' },
  pages: { signIn: '/' },
};

export async function getSession() {
  return getServerSession(authOptions);
}

export async function requireAuth() {
  const session = await getSession();
  if (!session) throw new Error('Unauthorized');
  return session;
}
