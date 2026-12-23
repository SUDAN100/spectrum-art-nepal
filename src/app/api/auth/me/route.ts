import { eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '../../../../db/index.ts';
import { pages, profiles } from '../../../../db/schema.ts';
import { seedCmsDatabase } from '../../../../db/seed.ts';
import { logCmsActivity, requireCmsUser } from '../../../../lib/auth-server.ts';

export async function GET(req: Request) {
  const auth = await requireCmsUser(req, 'author');
  if (auth.errorResponse) return auth.errorResponse;

  // Automatically seed authentic existing website data once on first CMS login if pages table is empty
  try {
    const existingPages = await db.select({ id: pages.id }).from(pages).limit(1);
    if (existingPages.length === 0) {
      await seedCmsDatabase();
    }
  } catch (err) {
    console.error('Auto-seed check failed:', err);
  }

  let hasPassword = false;
  try {
    const [row] = await db
      .select({ passwordHash: profiles.passwordHash })
      .from(profiles)
      .where(eq(profiles.id, auth.user.id))
      .limit(1);
    hasPassword = Boolean(row?.passwordHash);
  } catch {
    hasPassword = false;
  }

  return NextResponse.json({ user: { ...auth.user, hasPassword } });
}

const patchMeSchema = z.object({
  displayName: z.string().trim().min(1).max(120),
});

export async function PATCH(req: Request) {
  const auth = await requireCmsUser(req, 'author');
  if (auth.errorResponse) return auth.errorResponse;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }
  const parsed = patchMeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Invalid input.' }, { status: 400 });
  }

  try {
    const [updated] = await db
      .update(profiles)
      .set({ displayName: parsed.data.displayName, updatedAt: new Date() })
      .where(eq(profiles.id, auth.user.id))
      .returning();
    await logCmsActivity(auth.user, 'update', 'profile', updated.email, 'Updated display name');
    return NextResponse.json({ user: { ...auth.user, displayName: updated.displayName } });
  } catch (err) {
    console.error('Profile update failed:', err);
    return NextResponse.json({ error: 'Failed to update profile.' }, { status: 500 });
  }
}
