import { eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '../../../../../db/index.ts';
import { boardMembers } from '../../../../../db/schema.ts';
import { logCmsActivity, requireCmsUser } from '../../../../../lib/auth-server.ts';
import { revalidatePublicSite } from '../../../../../lib/revalidate-site.ts';

const patchSchema = z.object({
  name: z.string().trim().min(1).max(160).optional(),
  position: z.string().trim().min(1).max(120).optional(),
  category: z.enum(['executive', 'advisor']).optional(),
  subRole: z.string().max(120).optional(),
  location: z.string().max(140).optional(),
  image: z.string().max(1000).optional(),
  shortBio: z.string().max(1000).optional(),
  fullBio: z.string().max(5000).optional(),
  experience: z.string().max(2000).optional(),
  socialLinks: z
    .object({
      facebook: z.string().max(400).optional(),
      instagram: z.string().max(400).optional(),
      website: z.string().max(400).optional(),
      linkedin: z.string().max(400).optional(),
    })
    .optional(),
  displayOrder: z.number().int().optional(),
  featured: z.boolean().optional(),
  status: z.enum(['draft', 'pending_review', 'published', 'scheduled', 'archived']).optional(),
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
    const [updated] = await db
      .update(boardMembers)
      .set({ ...parsed.data, updatedAt: new Date() })
      .where(eq(boardMembers.id, numericId))
      .returning();
    if (!updated) return NextResponse.json({ error: 'Member not found.' }, { status: 404 });
    await logCmsActivity(auth.user, 'update', 'board_member', updated.name, updated.position);
    revalidatePublicSite(['/committee']);
    return NextResponse.json({ item: updated });
  } catch (err) {
    console.error('Failed to update board member:', err);
    return NextResponse.json({ error: 'Failed to update board member.' }, { status: 500 });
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
    const [deleted] = await db.delete(boardMembers).where(eq(boardMembers.id, numericId)).returning();
    if (!deleted) return NextResponse.json({ error: 'Member not found.' }, { status: 404 });
    await logCmsActivity(auth.user, 'delete', 'board_member', deleted.name);
    revalidatePublicSite(['/committee']);
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('Failed to delete board member:', err);
    return NextResponse.json({ error: 'Failed to delete board member.' }, { status: 500 });
  }
}
