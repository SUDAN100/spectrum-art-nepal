import { eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db, isDatabaseConfigured } from '../../../../db/index.ts';
import { pages, profiles } from '../../../../db/schema.ts';
import { seedCmsDatabase } from '../../../../db/seed.ts';
import { logCmsActivity } from '../../../../lib/auth-server.ts';
import {
  createCmsSession,
  getEnvAdminConfig,
  timingSafeEqualString,
  verifyPassword,
} from '../../../../lib/password-auth.ts';

export const runtime = 'nodejs';

const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address.').max(200),
  password: z.string().min(1, 'Please enter your password.').max(200),
});

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON.' }, { status: 400 });
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Invalid credentials.' },
      { status: 400 }
    );
  }

  const email = parsed.data.email.toLowerCase();
  const password = parsed.data.password;

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: 'Database is not configured on this server. Add SQL_HOST, SQL_USER, SQL_PASSWORD, and SQL_DB_NAME in environment variables.' },
      { status: 503 }
    );
  }

  try {
    let userRow: typeof profiles.$inferSelect | null = null;
    const envAdmin = getEnvAdminConfig();

    // 1. Server-side environment variable credentials always take precedence if configured
    if (
      envAdmin &&
      timingSafeEqualString(email, envAdmin.email) &&
      timingSafeEqualString(password, envAdmin.password)
    ) {
      const existing = await db.select().from(profiles).where(eq(profiles.email, email)).limit(1);
      if (existing.length > 0) {
        const [updated] = await db
          .update(profiles)
          .set({
            role: 'super_admin',
            status: 'active',
            lastLoginAt: new Date(),
            updatedAt: new Date(),
          })
          .where(eq(profiles.id, existing[0].id))
          .returning();
        userRow = updated;
      } else {
        const [inserted] = await db
          .insert(profiles)
          .values({
            uid: `env:${email}`,
            email,
            displayName: email.split('@')[0] || 'Super Admin',
            role: 'super_admin',
            status: 'active',
            lastLoginAt: new Date(),
          })
          .returning();
        userRow = inserted;
      }
    } else {
      // 2. Verify against salted scrypt hash in PostgreSQL
      const existing = await db.select().from(profiles).where(eq(profiles.email, email)).limit(1);
      if (
        existing.length === 0 ||
        !existing[0].passwordHash ||
        !verifyPassword(password, existing[0].passwordHash)
      ) {
        return NextResponse.json({ error: 'Invalid email or password.' }, { status: 401 });
      }
      if (existing[0].status !== 'active') {
        return NextResponse.json(
          { error: 'Account is disabled. Contact a Super Admin.' },
          { status: 403 }
        );
      }
      const [updated] = await db
        .update(profiles)
        .set({ lastLoginAt: new Date(), updatedAt: new Date() })
        .where(eq(profiles.id, existing[0].id))
        .returning();
      userRow = updated;
    }

    // Auto-seed CMS database on first login if pages table is empty
    const existingPages = await db.select({ id: pages.id }).from(pages).limit(1);
    if (existingPages.length === 0) {
      await seedCmsDatabase().catch((err) => console.error('Auto-seed failed:', err));
    }

    const token = await createCmsSession(userRow.id);
    await logCmsActivity(
      {
        id: userRow.id,
        uid: userRow.uid,
        email: userRow.email,
        displayName: userRow.displayName,
        avatarUrl: userRow.avatarUrl,
        role: (userRow.role as 'super_admin' | 'editor' | 'author') || 'author',
        status: userRow.status,
      },
      'login',
      'auth',
      userRow.email,
      'Password sign-in'
    );

    return NextResponse.json({
      token,
      user: {
        id: userRow.id,
        uid: userRow.uid,
        email: userRow.email,
        displayName: userRow.displayName || userRow.email.split('@')[0] || 'CMS Admin',
        avatarUrl: userRow.avatarUrl,
        role: userRow.role,
        status: userRow.status,
        hasPassword: Boolean(userRow.passwordHash) || Boolean(envAdmin),
      },
    });
  } catch (err) {
    console.error('Login failed:', err);
    return NextResponse.json({ error: 'Unable to sign in right now.' }, { status: 500 });
  }
}
