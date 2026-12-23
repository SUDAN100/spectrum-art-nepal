import { asc, eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '../../../../db/index.ts';
import { artists, paintings } from '../../../../db/schema.ts';
import { logCmsActivity, requireCmsUser } from '../../../../lib/auth-server.ts';
import { revalidatePublicSite } from '../../../../lib/revalidate-site.ts';
import { isSafeUrl, slugify } from '../../../../lib/sanitize.ts';

const paintingSchema = z.object({
  title: z.string().trim().min(1).max(200),
  slug: z.string().trim().max(200).optional(),
  artistName: z.string().trim().max(180).optional().default('Spectrum Art Association Collection'),
  artistId: z.number().int().positive().nullable().optional(),
  category: z.string().max(100).optional().default('Paintings'),
  medium: z.string().max(160).optional().default(''),
  materials: z.string().max(300).optional().default(''),
  dimensions: z.string().max(120).optional().default(''),
  year: z.string().max(40).optional().default(''),
  location: z.string().max(160).optional().default('Kathmandu, Nepal'),
  image: z
    .string()
    .max(1000)
    .refine((v) => !v || isSafeUrl(v), 'Invalid image URL.')
    .optional()
    .default(''),
  alt: z.string().max(400).optional().default(''),
  description: z.string().max(5000).optional().default(''),
  featured: z.boolean().optional().default(false),
  displayOrder: z.number().int().optional().default(0),
  status: z.enum(['draft', 'pending_review', 'published', 'scheduled', 'archived']).optional().default('published'),
});

export async function GET(req: Request) {
  const auth = await requireCmsUser(req, 'editor');
  if (auth.errorResponse) return auth.errorResponse;
  try {
    const rows = await db.select().from(paintings).orderBy(asc(paintings.displayOrder), asc(paintings.id));
    return NextResponse.json({ items: rows });
  } catch (err) {
    console.error('Failed to list paintings:', err);
    return NextResponse.json({ error: 'Failed to load paintings.' }, { status: 500 });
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
  const parsed = paintingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Invalid input.' }, { status: 400 });
  }
  const baseSlug = slugify(parsed.data.slug || parsed.data.title);
  try {
    const existing = await db.select({ id: paintings.id }).from(paintings).where(eq(paintings.slug, baseSlug)).limit(1);
    const finalSlug = existing.length > 0 ? `${baseSlug}-${Date.now().toString(36).slice(-4)}` : baseSlug;

    let resolvedArtistName = parsed.data.artistName;
    if (parsed.data.artistId) {
      const [artist] = await db.select({ name: artists.name }).from(artists).where(eq(artists.id, parsed.data.artistId)).limit(1);
      if (artist && (!parsed.data.artistName || parsed.data.artistName === 'Spectrum Art Association Collection')) {
        resolvedArtistName = artist.name;
      }
    }

    const [created] = await db
      .insert(paintings)
      .values({
        ...parsed.data,
        artistId: parsed.data.artistId ?? null,
        artistName: resolvedArtistName,
        slug: finalSlug,
      })
      .returning();

    await logCmsActivity(auth.user, 'create', 'painting', created.title);
    revalidatePublicSite(['/gallery', `/gallery/${created.slug}`]);
    return NextResponse.json({ item: created }, { status: 201 });
  } catch (err) {
    console.error('Failed to create painting:', err);
    return NextResponse.json({ error: 'Failed to create painting.' }, { status: 500 });
  }
}
