import { eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '../../../../../db/index.ts';
import { artists, paintings } from '../../../../../db/schema.ts';
import { logCmsActivity, requireCmsUser } from '../../../../../lib/auth-server.ts';
import { revalidatePublicSite } from '../../../../../lib/revalidate-site.ts';
import { isSafeUrl, slugify } from '../../../../../lib/sanitize.ts';

const patchSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  slug: z.string().trim().max(200).optional(),
  artistName: z.string().trim().max(180).optional(),
  artistId: z.number().int().positive().nullable().optional(),
  category: z.string().max(100).optional(),
  medium: z.string().max(160).optional(),
  materials: z.string().max(300).optional(),
  dimensions: z.string().max(120).optional(),
  year: z.string().max(40).optional(),
  location: z.string().max(160).optional(),
  image: z
    .string()
    .max(1000)
    .refine((v) => !v || isSafeUrl(v), 'Invalid image URL.')
    .optional(),
  alt: z.string().max(400).optional(),
  description: z.string().max(5000).optional(),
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
    const [existing] = await db.select().from(paintings).where(eq(paintings.id, numericId)).limit(1);
    if (!existing) return NextResponse.json({ error: 'Painting not found.' }, { status: 404 });

    let nextArtistName = parsed.data.artistName ?? existing.artistName;
    if (parsed.data.artistId && !parsed.data.artistName) {
      const [artist] = await db.select({ name: artists.name }).from(artists).where(eq(artists.id, parsed.data.artistId)).limit(1);
      if (artist) nextArtistName = artist.name;
    }

    const [updated] = await db
      .update(paintings)
      .set({
        ...parsed.data,
        artistName: nextArtistName,
        slug: parsed.data.slug ? slugify(parsed.data.slug) : existing.slug,
        updatedAt: new Date(),
      })
      .where(eq(paintings.id, numericId))
      .returning();

    await logCmsActivity(auth.user, 'update', 'painting', updated.title);
    revalidatePublicSite(['/gallery', `/gallery/${existing.slug}`, `/gallery/${updated.slug}`]);
    return NextResponse.json({ item: updated });
  } catch (err) {
    console.error('Failed to update painting:', err);
    return NextResponse.json({ error: 'Failed to update painting.' }, { status: 500 });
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
    const [deleted] = await db.delete(paintings).where(eq(paintings.id, numericId)).returning();
    if (!deleted) return NextResponse.json({ error: 'Painting not found.' }, { status: 404 });
    await logCmsActivity(auth.user, 'delete', 'painting', deleted.title);
    revalidatePublicSite(['/gallery', `/gallery/${deleted.slug}`]);
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('Failed to delete painting:', err);
    return NextResponse.json({ error: 'Failed to delete painting.' }, { status: 500 });
  }
}
