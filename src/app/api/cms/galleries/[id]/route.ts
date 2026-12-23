import { eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '../../../../../db/index.ts';
import { galleries, galleryImages } from '../../../../../db/schema.ts';
import { logCmsActivity, requireCmsUser } from '../../../../../lib/auth-server.ts';
import { revalidatePublicSite } from '../../../../../lib/revalidate-site.ts';
import { isSafeUrl, slugify } from '../../../../../lib/sanitize.ts';

const safeImgUrl = z
  .string()
  .max(1000)
  .refine((v) => !v || isSafeUrl(v), 'Invalid image URL.');

const galleryImageItemSchema = z.object({
  paintingId: z.number().int().positive().nullable().optional(),
  imageUrl: z.string().min(1).max(1000).refine((v) => isSafeUrl(v), 'Invalid image URL.'),
  title: z.string().max(200).optional().default(''),
  caption: z.string().max(500).optional().default(''),
  altText: z.string().max(400).optional().default(''),
  category: z.string().max(100).optional().default(''),
  sortOrder: z.number().int().optional().default(0),
});

const patchSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  slug: z.string().trim().max(200).optional(),
  coverImage: safeImgUrl.optional(),
  description: z.string().max(4000).optional(),
  category: z.string().max(100).optional(),
  associatedArtistIds: z.array(z.number().int().positive()).optional(),
  displayOrder: z.number().int().optional(),
  featured: z.boolean().optional(),
  status: z.enum(['draft', 'pending_review', 'published', 'scheduled', 'archived']).optional(),
  images: z.array(galleryImageItemSchema).optional(),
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
    const [existing] = await db.select().from(galleries).where(eq(galleries.id, numericId)).limit(1);
    if (!existing) return NextResponse.json({ error: 'Gallery not found.' }, { status: 404 });

    const { images: nextImages, slug, ...rest } = parsed.data;
    const [updated] = await db
      .update(galleries)
      .set({
        ...rest,
        slug: slug ? slugify(slug) : existing.slug,
        publishedAt:
          rest.status === 'published' && !existing.publishedAt ? new Date() : existing.publishedAt,
        updatedAt: new Date(),
      })
      .where(eq(galleries.id, numericId))
      .returning();

    let savedImages = await db.select().from(galleryImages).where(eq(galleryImages.galleryId, numericId));
    if (nextImages !== undefined) {
      await db.transaction(async (tx) => {
        await tx.delete(galleryImages).where(eq(galleryImages.galleryId, numericId));
        if (nextImages.length > 0) {
          savedImages = await tx
            .insert(galleryImages)
            .values(
              nextImages.map((img, idx) => ({
                galleryId: numericId,
                paintingId: img.paintingId ?? null,
                imageUrl: img.imageUrl,
                title: img.title,
                caption: img.caption,
                altText: img.altText,
                category: img.category || updated.category,
                sortOrder: idx,
              }))
            )
            .returning();
        } else {
          savedImages = [];
        }
      });
    }

    await logCmsActivity(auth.user, 'update', 'gallery', updated.title);
    revalidatePublicSite(['/gallery']);
    return NextResponse.json({ item: { ...updated, images: savedImages } });
  } catch (err) {
    console.error('Failed to update gallery:', err);
    return NextResponse.json({ error: 'Failed to update gallery.' }, { status: 500 });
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
    const [deleted] = await db.delete(galleries).where(eq(galleries.id, numericId)).returning();
    if (!deleted) return NextResponse.json({ error: 'Gallery not found.' }, { status: 404 });
    await logCmsActivity(auth.user, 'delete', 'gallery', deleted.title);
    revalidatePublicSite(['/gallery']);
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('Failed to delete gallery:', err);
    return NextResponse.json({ error: 'Failed to delete gallery.' }, { status: 500 });
  }
}
