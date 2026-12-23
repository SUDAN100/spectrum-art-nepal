import { eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '../../../../../db/index.ts';
import { redirects } from '../../../../../db/schema.ts';
import { logCmsActivity, requireCmsUser } from '../../../../../lib/auth-server.ts';
import { isSafeUrl } from '../../../../../lib/sanitize.ts';

const patchSchema = z.object({
  sourcePath: z
    .string()
    .trim()
    .min(1)
    .max(300)
    .refine((v) => v.startsWith('/') && !v.startsWith('//'), 'Source path must start with /')
    .optional(),
  destinationPath: z
    .string()
    .trim()
    .min(1)
    .max(500)
    .refine((v) => isSafeUrl(v), 'Invalid destination URL or path.')
    .optional(),
  statusCode: z.union([z.literal(301), z.literal(302)]).optional(),
  active: z.boolean().optional(),
});

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireCmsUser(req, 'editor');
  if (auth.errorResponse) return auth.errorResponse;
  const { id } = await context.params;
  const numericId = Number(id);
  if (!Number.isInteger(numericId) || numericId <= 0) {
    return NextResponse.json({ error: 'Invalid ID.' }, { status: 400 });
  }
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON.' }, { status: 400 });
  }
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Invalid input.' }, { status: 400 });
  }
  try {
    const [existing] = await db.select().from(redirects).where(eq(redirects.id, numericId)).limit(1);
    if (!existing) return NextResponse.json({ error: 'Redirect not found.' }, { status: 404 });

    const [updated] = await db
      .update(redirects)
      .set({
        ...parsed.data,
        updatedAt: new Date(),
      })
      .where(eq(redirects.id, numericId))
      .returning();

    await logCmsActivity(auth.user, 'update', 'redirect', `${updated.sourcePath} → ${updated.destinationPath}`);
    return NextResponse.json({ item: updated });
  } catch (err) {
    console.error('Failed to update redirect:', err);
    return NextResponse.json({ error: 'Failed to update redirect.' }, { status: 500 });
  }
}

export async function DELETE(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireCmsUser(req, 'editor');
  if (auth.errorResponse) return auth.errorResponse;
  const { id } = await context.params;
  const numericId = Number(id);
  if (!Number.isInteger(numericId) || numericId <= 0) {
    return NextResponse.json({ error: 'Invalid ID.' }, { status: 400 });
  }
  try {
    const [deleted] = await db.delete(redirects).where(eq(redirects.id, numericId)).returning();
    if (!deleted) return NextResponse.json({ error: 'Redirect not found.' }, { status: 404 });
    await logCmsActivity(auth.user, 'delete', 'redirect', deleted.sourcePath);
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('Failed to delete redirect:', err);
    return NextResponse.json({ error: 'Failed to delete redirect.' }, { status: 500 });
  }
}
