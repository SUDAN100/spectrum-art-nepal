import crypto from 'node:crypto';
import { and, eq, gt } from 'drizzle-orm';
import { db } from '../db/index.ts';
import { cmsSessions, profiles } from '../db/schema.ts';

const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt$${salt}$${derived}`;
}

export function verifyPassword(password: string, storedHash: string | null | undefined): boolean {
  if (!storedHash || !password) return false;
  const parts = storedHash.split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const [, salt, hexHash] = parts;
  if (!salt || !hexHash) return false;
  try {
    const expected = Buffer.from(hexHash, 'hex');
    const actual = crypto.scryptSync(password, salt, expected.length);
    if (actual.length !== expected.length) return false;
    return crypto.timingSafeEqual(actual, expected);
  } catch {
    return false;
  }
}

export function timingSafeEqualString(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) {
    // Still run a comparison to avoid leaking length trivially
    crypto.timingSafeEqual(bufA, bufA);
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
}

export function hashSessionToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export async function createCmsSession(userId: number): Promise<string> {
  const rawToken = crypto.randomBytes(32).toString('base64url');
  const tokenHash = hashSessionToken(rawToken);
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);

  await db.insert(cmsSessions).values({
    tokenHash,
    userId,
    expiresAt,
  });

  return rawToken;
}

export async function verifyCmsSessionToken(rawToken: string) {
  if (!rawToken || rawToken.length < 20 || rawToken.length > 256) return null;
  const tokenHash = hashSessionToken(rawToken);
  try {
    const rows = await db
      .select({
        sessionId: cmsSessions.id,
        expiresAt: cmsSessions.expiresAt,
        id: profiles.id,
        uid: profiles.uid,
        email: profiles.email,
        displayName: profiles.displayName,
        avatarUrl: profiles.avatarUrl,
        role: profiles.role,
        status: profiles.status,
        hasPassword: profiles.passwordHash,
      })
      .from(cmsSessions)
      .innerJoin(profiles, eq(cmsSessions.userId, profiles.id))
      .where(and(eq(cmsSessions.tokenHash, tokenHash), gt(cmsSessions.expiresAt, new Date())))
      .limit(1);

    if (rows.length === 0) return null;
    const row = rows[0];
    return {
      id: row.id,
      uid: row.uid,
      email: row.email,
      displayName: row.displayName || row.email.split('@')[0] || 'CMS Admin',
      avatarUrl: row.avatarUrl,
      role: (row.role as 'super_admin' | 'editor' | 'author') || 'author',
      status: row.status,
      hasPassword: Boolean(row.hasPassword),
    };
  } catch (err) {
    console.error('Session verification error:', err);
    return null;
  }
}

export async function revokeCmsSessionToken(rawToken: string): Promise<void> {
  if (!rawToken) return;
  const tokenHash = hashSessionToken(rawToken);
  try {
    await db.delete(cmsSessions).where(eq(cmsSessions.tokenHash, tokenHash));
  } catch (err) {
    console.error('Session revoke error:', err);
  }
}

export function getEnvAdminConfig(): { email: string; password: string } | null {
  const email = (process.env['ADMIN_EMAIL'] ?? '').trim().toLowerCase();
  const password = process.env['ADMIN_PASSWORD'] ?? '';
  if (!email || !password) return null;
  return { email, password };
}
