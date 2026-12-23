import { eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '../../../../db/index.ts';
import { profiles } from '../../../../db/schema.ts';
import { logCmsActivity, requireCmsUser } from '../../../../lib/auth-server.ts';
import { hashPassword, verifyPassword } from '../../../../lib/password-auth.ts';

const passwordSchema = z.object({
  currentPassword: z.string().max(200).optional(),
  newPassword: z.string().min(8, 'New password must be at least 8 characters.').max(200),
});

export async function PATCH(req: Request) {
  const auth = await requireCmsUser(req, 'author');
  if (auth.errorResponse) return auth.errorResponse;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON.' }, { status: 400 });
  }

  const parsed = passwordSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Invalid password.' },
      { status: 400 }
    );
  }

  try {
    const [existing] = await db
      .select()
      .from(profiles)
      .where(eq(profiles.id, auth.user.id))
      .limit(1);
    if (!existing) {
      return NextResponse.json({ error: 'Account not found.' }, { status: 404 });
    }

    if (existing.passwordHash) {
      if (
        !parsed.data.currentPassword ||
        !verifyPassword(parsed.data.currentPassword, existing.passwordHash)
      ) {
        return NextResponse.json(
          { error: 'Current password is incorrect.' },
          { status: 400 }
        );
      }
    }

    const nextHash = hashPassword(parsed.data.newPassword);
    await db
      .update(profiles)
      .set({ passwordHash: nextHash, updatedAt: new Date() })
      .where(eq(profiles.id, auth.user.id));

    await logCmsActivity(auth.user, 'update', 'auth', auth.user.email, 'Updated password');
    return NextResponse.json({ success: true, hasPassword: true });
  } catch (err) {
    console.error('Password update failed:', err);
    return NextResponse.json({ error: 'Failed to update password.' }, { status: 500 });
  }
}
