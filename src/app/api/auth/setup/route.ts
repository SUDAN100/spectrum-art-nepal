import { isNotNull, eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db, isDatabaseConfigured } from '../../../../db/index.ts';
import { pages, profiles } from '../../../../db/schema.ts';
import { seedCmsDatabase } from '../../../../db/seed.ts';
import { logCmsActivity } from '../../../../lib/auth-server.ts';
import {
  createCmsSession,
  getEnvAdminConfig,
  hashPassword,
} from '../../../../lib/password-auth.ts';

export const runtime = 'nodejs';

const setupSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address.').max(200),
  password: z.string().min(8, 'Password must be at least 8 characters.').max(200),
  displayName: z.string().trim().max(120).optional(),
});

export async function GET() {
  try {
    const envAdmin = getEnvAdminConfig();
    if (envAdmin) {
      return NextResponse.json({ needsSetup: false, envConfigured: true });
    }
    const existingWithPassword = await db
      .select({ id: profiles.id })
      .from(profiles)
      .where(isNotNull(profiles.passwordHash))
      .limit(1);

    return NextResponse.json({
      needsSetup: existingWithPassword.length === 0,
      envConfigured: false,
    });
  } catch (err) {
    console.error('Failed to check admin setup status:', err);
    return NextResponse.json({ needsSetup: false, envConfigured: false });
  }
}

export async function POST(req: Request) {
  const envAdmin = getEnvAdminConfig();
  if (envAdmin) {
    return NextResponse.json(
      { error: 'Admin credentials are managed via server environment variables.' },
      { status: 403 }
    );
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: 'Database is not configured on this server. Add SQL_HOST, SQL_USER, SQL_PASSWORD, and SQL_DB_NAME in environment variables.' },
      { status: 503 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON.' }, { status: 400 });
  }

  const parsed = setupSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Invalid input.' },
      { status: 400 }
    );
  }

  const email = parsed.data.email.toLowerCase();
  const displayName = parsed.data.displayName?.trim() || email.split('@')[0] || 'Super Admin';
  const passwordHash = hashPassword(parsed.data.password);

  try {
    // Atomic check & claim inside a transaction
    const userRow = await db.transaction(async (tx) => {
      const alreadyClaimed = await tx
        .select({ id: profiles.id })
        .from(profiles)
        .where(isNotNull(profiles.passwordHash))
        .limit(1);

      if (alreadyClaimed.length > 0) {
        return null;
      }

      const existingEmail = await tx
        .select()
        .from(profiles)
        .where(eq(profiles.email, email))
        .limit(1);

      if (existingEmail.length > 0) {
        const [updated] = await tx
          .update(profiles)
          .set({
            passwordHash,
            role: 'super_admin',
            status: 'active',
            displayName: existingEmail[0].displayName || displayName,
            lastLoginAt: new Date(),
            updatedAt: new Date(),
          })
          .where(eq(profiles.id, existingEmail[0].id))
          .returning();
        return updated;
      }

      const [inserted] = await tx
        .insert(profiles)
        .values({
          uid: `local:${email}`,
          email,
          displayName,
          passwordHash,
          role: 'super_admin',
          status: 'active',
          lastLoginAt: new Date(),
        })
        .returning();
      return inserted;
    });

    if (!userRow) {
      return NextResponse.json(
        { error: 'Admin password has already been claimed. Please sign in.' },
        { status: 409 }
      );
    }

    // Auto-seed CMS database if pages table is empty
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
        role: 'super_admin',
        status: userRow.status,
      },
      'setup',
      'auth',
      userRow.email,
      'Initial admin password claimed'
    );

    return NextResponse.json(
      {
        token,
        user: {
          id: userRow.id,
          uid: userRow.uid,
          email: userRow.email,
          displayName: userRow.displayName,
          avatarUrl: userRow.avatarUrl,
          role: userRow.role,
          status: userRow.status,
          hasPassword: true,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error('Admin setup failed:', err);
    return NextResponse.json({ error: 'Unable to complete admin setup.' }, { status: 500 });
  }
}
