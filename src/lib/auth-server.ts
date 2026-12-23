import { count, eq } from 'drizzle-orm';
import type { DecodedIdToken } from 'firebase-admin/auth';
import { NextResponse } from 'next/server';
import { db } from '../db/index.ts';
import { activityLogs, profiles } from '../db/schema.ts';
import { verifyCmsSessionToken } from './password-auth.ts';

export type CmsRole = 'super_admin' | 'editor' | 'author';

export interface AuthenticatedProfile {
  id: number;
  uid: string;
  email: string;
  displayName: string;
  avatarUrl: string | null;
  role: CmsRole;
  status: string;
}

const ROLE_WEIGHT: Record<CmsRole, number> = {
  author: 1,
  editor: 2,
  super_admin: 3,
};

export async function verifyBearerRequest(req: Request): Promise<DecodedIdToken | null> {
  const authHeader = req.headers.get('authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) return null;
  try {
    const { getAdminAuth } = await import('./firebase-admin.ts');
    return await getAdminAuth().verifyIdToken(token);
  } catch (error) {
    console.error('Error verifying Firebase ID token:', error);
    return null;
  }
}

export async function getOrSyncProfile(decoded: DecodedIdToken): Promise<AuthenticatedProfile> {
  const uid = decoded.uid;
  const email = (decoded.email ?? '').toLowerCase();
  const displayName =
    typeof decoded.name === 'string' && decoded.name.trim()
      ? decoded.name.trim()
      : email.split('@')[0] || 'CMS User';
  const avatarUrl = typeof decoded.picture === 'string' ? decoded.picture : null;

  try {
    const existing = await db.select().from(profiles).where(eq(profiles.uid, uid)).limit(1);
    if (existing.length > 0) {
      const updated = await db
        .update(profiles)
        .set({
          email,
          avatarUrl: avatarUrl ?? existing[0].avatarUrl,
          lastLoginAt: new Date(),
          updatedAt: new Date(),
        })
        .where(eq(profiles.id, existing[0].id))
        .returning();
      return {
        id: updated[0].id,
        uid: updated[0].uid,
        email: updated[0].email,
        displayName: updated[0].displayName || displayName,
        avatarUrl: updated[0].avatarUrl,
        role: (updated[0].role as CmsRole) || 'author',
        status: updated[0].status,
      };
    }

    // Check if this is the very first user (claims super_admin) or matches optional INITIAL_ADMIN_EMAIL env var
    const [{ total }] = await db.select({ total: count() }).from(profiles);
    const initialAdminEnv = (process.env['INITIAL_ADMIN_EMAIL'] ?? '').trim().toLowerCase();
    const assignedRole: CmsRole =
      total === 0 || (initialAdminEnv && email === initialAdminEnv) ? 'super_admin' : 'author';

    const inserted = await db
      .insert(profiles)
      .values({
        uid,
        email,
        displayName,
        avatarUrl,
        role: assignedRole,
        status: 'active',
        lastLoginAt: new Date(),
      })
      .onConflictDoUpdate({
        target: profiles.uid,
        set: { email, lastLoginAt: new Date(), updatedAt: new Date() },
      })
      .returning();

    return {
      id: inserted[0].id,
      uid: inserted[0].uid,
      email: inserted[0].email,
      displayName: inserted[0].displayName,
      avatarUrl: inserted[0].avatarUrl,
      role: (inserted[0].role as CmsRole) || 'author',
      status: inserted[0].status,
    };
  } catch (error) {
    console.error('Database profile sync failed:', error);
    throw new Error('Authentication profile sync failed. Please try again.', { cause: error });
  }
}

export async function requireCmsUser(
  req: Request,
  minRole: CmsRole = 'author'
): Promise<{ user: AuthenticatedProfile; errorResponse: null } | { user: null; errorResponse: NextResponse }> {
  const authHeader = req.headers.get('authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return {
      user: null,
      errorResponse: NextResponse.json({ error: 'Unauthorized: Please sign in.' }, { status: 401 }),
    };
  }
  const bearerToken = authHeader.slice('Bearer '.length).trim();
  if (!bearerToken) {
    return {
      user: null,
      errorResponse: NextResponse.json({ error: 'Unauthorized: Please sign in.' }, { status: 401 }),
    };
  }

  let profile: AuthenticatedProfile | null = null;

  // 1. Check custom Email/Password session token (SHA-256 hashed in PostgreSQL)
  const sessionUser = await verifyCmsSessionToken(bearerToken);
  if (sessionUser) {
    profile = {
      id: sessionUser.id,
      uid: sessionUser.uid,
      email: sessionUser.email,
      displayName: sessionUser.displayName,
      avatarUrl: sessionUser.avatarUrl,
      role: sessionUser.role,
      status: sessionUser.status,
    };
  } else {
    // 2. Fallback to Firebase Google Sign-In ID token
    const decoded = await verifyBearerRequest(req);
    if (!decoded || !decoded.email) {
      return {
        user: null,
        errorResponse: NextResponse.json({ error: 'Unauthorized: Invalid or expired session.' }, { status: 401 }),
      };
    }
    try {
      profile = await getOrSyncProfile(decoded);
    } catch {
      return {
        user: null,
        errorResponse: NextResponse.json({ error: 'Database unavailable while verifying session.' }, { status: 500 }),
      };
    }
  }

  if (profile.status !== 'active') {
    return {
      user: null,
      errorResponse: NextResponse.json({ error: 'Account is disabled. Contact a Super Admin.' }, { status: 403 }),
    };
  }

  const userLevel = ROLE_WEIGHT[profile.role] ?? 0;
  const requiredLevel = ROLE_WEIGHT[minRole] ?? 1;
  if (userLevel < requiredLevel) {
    return {
      user: null,
      errorResponse: NextResponse.json(
        { error: `Forbidden: Requires ${minRole.replace('_', ' ')} permission.` },
        { status: 403 }
      ),
    };
  }

  return { user: profile, errorResponse: null };
}

export async function logCmsActivity(
  user: AuthenticatedProfile | null,
  action: string,
  entityType: string,
  entityLabel: string,
  details = ''
) {
  try {
    await db.insert(activityLogs).values({
      userId: user?.id ?? null,
      userEmail: user?.email ?? 'system',
      action,
      entityType,
      entityLabel,
      details,
    });
  } catch (err) {
    console.error('Failed to record activity log:', err);
  }
}
