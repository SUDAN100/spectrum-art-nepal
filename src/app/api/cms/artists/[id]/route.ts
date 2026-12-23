import { eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '../../../../../db/index.ts';
import { artists } from '../../../../../db/schema.ts';
import { logCmsActivity, requireCmsUser } from '../../../../../lib/auth-server.ts';
import { revalidatePublicSite } from '../../../../../lib/revalidate-site.ts';
import { slugify } from '../../../../../lib/sanitize.ts';

const patchSchema = z.object({
  name: z.string().trim().min(1).max(160).optional(),
  slug: z.string().trim().max(160).optional(),
  artistCategory: z.string().max(100).optional(),
  discipline: z.string().max(120).optional(),
  location: z.string().max(140).optional(),
  shortBio: z.string().max(600).optional(),
  bio: z.string().max(6000).optional(),
  education: z.string().max(2000).optional(),
  experience: z.string().max(2000).optional(),
  awards: z.string().max(2000).optional(),
  image: z.string().max(1000).optional(),
  portfolioUrl: z.string().max(400).optional(),
  socials: z
    .object({
      instagram: z.string().max(400).optional(),
      facebook: z.string().max(400).optional(),
      website: z.string().max(400).optional(),
    })
    .optional(),
  selectedArtworks: z.array(z.string().max(200)).optional(),
  featured: z.boolean().optional(),
  displayOrder: z.number().int().optional(),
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
    const [existing] = await db.select().from(artists).where(eq(artists.id, numericId)).limit(1);
    if (!existing) return NextResponse.json({ error: 'Artist not found.' }, { status: 404 });
    const [updated] = await db
      .update(artists)
      .set({
        ...parsed.data,
        slug: parsed.data.slug ? slugify(parsed.data.slug) : existing.slug,
        updatedAt: new Date(),
      })
      .where(eq(artists.id, numericId))
      .returning();
    await logCmsActivity(auth.user, 'update', 'artist', updated.name);
    revalidatePublicSite(['/artists', `/artists/${existing.slug}`, `/artists/${updated.slug}`]);
    return NextResponse.json({ item: updated });
  } catch (err) {
    console.error('Failed to update artist:', err);
    return NextResponse.json({ error: 'Failed to update artist.' }, { status: 500 });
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
    const [deleted] = await db.delete(artists).where(eq(artists.id, numericId)).returning();
    if (!deleted) return NextResponse.json({ error: 'Artist not found.' }, { status: 404 });
    await logCmsActivity(auth.user, 'delete', 'artist', deleted.name);
    revalidatePublicSite(['/artists', `/artists/${deleted.slug}`]);
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('Failed to delete artist:', err);
    return NextResponse.json({ error: 'Failed to delete artist.' }, { status: 500 });
  }
}
