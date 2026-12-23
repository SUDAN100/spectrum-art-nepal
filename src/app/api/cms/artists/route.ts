import { asc, eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '../../../../db/index.ts';
import { artists } from '../../../../db/schema.ts';
import { logCmsActivity, requireCmsUser } from '../../../../lib/auth-server.ts';
import { revalidatePublicSite } from '../../../../lib/revalidate-site.ts';
import { slugify } from '../../../../lib/sanitize.ts';

const artistSchema = z.object({
  name: z.string().trim().min(1).max(160),
  slug: z.string().trim().max(160).optional(),
  artistCategory: z.string().max(100).optional().default('Visual Artist'),
  discipline: z.string().max(120).optional().default('Visual Artists'),
  location: z.string().max(140).optional().default('Kathmandu, Nepal'),
  shortBio: z.string().max(600).optional().default(''),
  bio: z.string().max(6000).optional().default(''),
  education: z.string().max(2000).optional().default(''),
  experience: z.string().max(2000).optional().default(''),
  awards: z.string().max(2000).optional().default(''),
  image: z.string().max(1000).optional().default(''),
  portfolioUrl: z.string().max(400).optional().default(''),
  socials: z
    .object({
      instagram: z.string().max(400).optional(),
      facebook: z.string().max(400).optional(),
      website: z.string().max(400).optional(),
    })
    .optional()
    .default({}),
  selectedArtworks: z.array(z.string().max(200)).optional().default([]),
  featured: z.boolean().optional().default(false),
  displayOrder: z.number().int().optional().default(0),
  status: z.enum(['draft', 'pending_review', 'published', 'scheduled', 'archived']).optional().default('published'),
});

export async function GET(req: Request) {
  const auth = await requireCmsUser(req, 'editor');
  if (auth.errorResponse) return auth.errorResponse;
  try {
    const rows = await db.select().from(artists).orderBy(asc(artists.displayOrder), asc(artists.id));
    return NextResponse.json({ items: rows });
  } catch (err) {
    console.error('Failed to list artists:', err);
    return NextResponse.json({ error: 'Failed to load artists.' }, { status: 500 });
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
  const parsed = artistSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Invalid input.' }, { status: 400 });
  }
  const slug = slugify(parsed.data.slug || parsed.data.name);
  try {
    const existing = await db.select({ id: artists.id }).from(artists).where(eq(artists.slug, slug)).limit(1);
    const finalSlug = existing.length > 0 ? `${slug}-${Date.now().toString(36).slice(-4)}` : slug;
    const [created] = await db
      .insert(artists)
      .values({ ...parsed.data, slug: finalSlug })
      .returning();
    await logCmsActivity(auth.user, 'create', 'artist', created.name);
    revalidatePublicSite(['/artists', `/artists/${created.slug}`]);
    return NextResponse.json({ item: created }, { status: 201 });
  } catch (err) {
    console.error('Failed to create artist:', err);
    return NextResponse.json({ error: 'Failed to create artist.' }, { status: 500 });
  }
}
