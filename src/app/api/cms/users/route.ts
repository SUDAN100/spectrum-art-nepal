import { asc, desc, eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '../../../../db/index.ts';
import { activityLogs, profiles } from '../../../../db/schema.ts';
import { logCmsActivity, requireCmsUser } from '../../../../lib/auth-server.ts';

const patchUserSchema = z.object({
  userId: z.number().int().positive(),
  role: z.enum(['super_admin', 'editor', 'author']).optional(),
  status: z.enum(['active', 'disabled']).optional(),
});

export async function GET(req: Request) {
  const auth = await requireCmsUser(req, 'super_admin');
  if (auth.errorResponse) return auth.errorResponse;
  try {
    const [users, logs] = await Promise.all([
      db.select().from(profiles).orderBy(asc(profiles.id)),
      db.select().from(activityLogs).orderBy(desc(activityLogs.createdAt)).limit(60),
    ]);
    return NextResponse.json({ items: users, logs });
  } catch (err) {
    console.error('Failed to load users:', err);
    return NextResponse.json({ error: 'Failed to load users.' }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  const auth = await requireCmsUser(req, 'super_admin');
  if (auth.errorResponse) return auth.errorResponse;
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON.' }, { status: 400 });
  }
  const parsed = patchUserSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Invalid input.' }, { status: 400 });
  }
  try {
    const allUsers = await db.select().from(profiles);
    const target = allUsers.find((u) => u.id === parsed.data.userId);
    if (!target) return NextResponse.json({ error: 'User not found.' }, { status: 404 });

    const nextRole = parsed.data.role ?? target.role;
    const nextStatus = parsed.data.status ?? target.status;

    const activeSuperAdminsAfter = allUsers.filter((u) => {
      if (u.id === target.id) return nextRole === 'super_admin' && nextStatus === 'active';
      return u.role === 'super_admin' && u.status === 'active';
    });

    if (activeSuperAdminsAfter.length === 0) {
      return NextResponse.json(
        { error: 'At least one active Super Admin account is required.' },
        { status: 400 }
      );
    }

    const [updated] = await db
      .update(profiles)
      .set({ role: nextRole, status: nextStatus, updatedAt: new Date() })
      .where(eq(profiles.id, target.id))
      .returning();

    await logCmsActivity(
      auth.user,
      'update',
      'user',
      updated.email,
      `role=${updated.role}, status=${updated.status}`
    );
    return NextResponse.json({ item: updated });
  } catch (err) {
    console.error('Failed to update user:', err);
    return NextResponse.json({ error: 'Failed to update user.' }, { status: 500 });
  }
}
