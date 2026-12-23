import { asc, eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '../../../../db/index.ts';
import { galleries, galleryImages } from '../../../../db/schema.ts';
import { logCmsActivity, requireCmsUser } from '../../../../lib/auth-server.ts';
import { revalidatePublicSite } from '../../../../lib/revalidate-site.ts';
import { isSafeUrl, slugify } from '../../../../lib/sanitize.ts';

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

const gallerySchema = z.object({
  title: z.string().trim().min(1).max(200),
  slug: z.string().trim().max(200).optional(),
  coverImage: safeImgUrl.optional().default(''),
  description: z.string().max(4000).optional().default(''),
  category: z.string().max(100).optional().default('Paintings'),
  associatedArtistIds: z.array(z.number().int().positive()).optional().default([]),
  displayOrder: z.number().int().optional().default(0),
  featured: z.boolean().optional().default(false),
  status: z.enum(['draft', 'pending_review', 'published', 'scheduled', 'archived']).optional().default('published'),
  images: z.array(galleryImageItemSchema).optional(),
});

export async function GET(req: Request) {
  const auth = await requireCmsUser(req, 'editor');
  if (auth.errorResponse) return auth.errorResponse;
  try {
    const allGalleries = await db.select().from(galleries).orderBy(asc(galleries.displayOrder), asc(galleries.id));
    const allImages = await db
      .select()
      .from(galleryImages)
      .orderBy(asc(galleryImages.sortOrder), asc(galleryImages.id));

    const imagesByGallery = new Map<number, typeof allImages>();
    for (const img of allImages) {
      const list = imagesByGallery.get(img.galleryId) ?? [];
      list.push(img);
      imagesByGallery.set(img.galleryId, list);
    }

    return NextResponse.json({
      items: allGalleries.map((g) => ({
        ...g,
        images: imagesByGallery.get(g.id) ?? [],
      })),
    });
  } catch (err) {
    console.error('Failed to list galleries:', err);
    return NextResponse.json({ error: 'Failed to load galleries.' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const auth = await requireCmsUser(req, 'editor');
  if (auth.errorResponse) return auth.errorResponse;
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON.' }, { status: 400 });
  }
  const parsed = gallerySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Invalid input.' }, { status: 400 });
  }
  const baseSlug = slugify(parsed.data.slug || parsed.data.title);
  try {
    const existing = await db.select({ id: galleries.id }).from(galleries).where(eq(galleries.slug, baseSlug)).limit(1);
    const finalSlug = existing.length > 0 ? `${baseSlug}-${Date.now().toString(36).slice(-4)}` : baseSlug;

    const { images: initialImages, ...galleryData } = parsed.data;
    const [created] = await db
      .insert(galleries)
      .values({
        ...galleryData,
        slug: finalSlug,
        publishedAt: galleryData.status === 'published' ? new Date() : null,
      })
      .returning();

    let insertedImages: (typeof galleryImages.$inferSelect)[] = [];
    if (initialImages && initialImages.length > 0) {
      insertedImages = await db
        .insert(galleryImages)
        .values(
          initialImages.map((img, idx) => ({
            galleryId: created.id,
            paintingId: img.paintingId ?? null,
            imageUrl: img.imageUrl,
            title: img.title,
            caption: img.caption,
            altText: img.altText,
            category: img.category || created.category,
            sortOrder: img.sortOrder ?? idx,
          }))
        )
        .returning();
    }

    await logCmsActivity(auth.user, 'create', 'gallery', created.title);
    revalidatePublicSite(['/gallery']);
    return NextResponse.json({ item: { ...created, images: insertedImages } }, { status: 201 });
  } catch (err) {
    console.error('Failed to create gallery:', err);
    return NextResponse.json({ error: 'Failed to create gallery.' }, { status: 500 });
  }
}
