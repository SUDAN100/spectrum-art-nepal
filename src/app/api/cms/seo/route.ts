import { and, asc, eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '../../../../db/index.ts';
import {
  articles,
  artists,
  events,
  galleries,
  media,
  pages,
  paintings,
  seoMetadata,
} from '../../../../db/schema.ts';
import { logCmsActivity, requireCmsUser } from '../../../../lib/auth-server.ts';
import { revalidatePublicSite } from '../../../../lib/revalidate-site.ts';
import { isSafeUrl, validateJsonLdString } from '../../../../lib/sanitize.ts';

const safeOptionalUrl = z
  .string()
  .max(1000)
  .refine((v) => !v || isSafeUrl(v), 'Invalid URL.');

const seoUpsertSchema = z.object({
  entityType: z.enum(['page', 'article', 'event', 'artist', 'painting', 'gallery']),
  entityKey: z.string().trim().min(1).max(200),
  seoTitle: z.string().max(180).optional().default(''),
  metaDescription: z.string().max(400).optional().default(''),
  focusKeyword: z.string().max(120).optional().default(''),
  secondaryKeywords: z.array(z.string().max(80)).optional().default([]),
  canonicalUrl: safeOptionalUrl.optional().default(''),
  robotsIndex: z.boolean().optional().default(true),
  robotsFollow: z.boolean().optional().default(true),
  ogTitle: z.string().max(180).optional().default(''),
  ogDescription: z.string().max(400).optional().default(''),
  ogImage: safeOptionalUrl.optional().default(''),
  twitterTitle: z.string().max(180).optional().default(''),
  twitterDescription: z.string().max(400).optional().default(''),
  twitterImage: safeOptionalUrl.optional().default(''),
  schemaType: z.string().max(80).optional().default('WebPage'),
  customJsonLd: z.string().max(12000).optional().default(''),
});

export async function GET(req: Request) {
  const auth = await requireCmsUser(req, 'author');
  if (auth.errorResponse) return auth.errorResponse;
  try {
    const [seoRows, pageRows, articleRows, eventRows, artistRows, paintingRows, galleryRows, mediaRows] =
      await Promise.all([
        db.select().from(seoMetadata).orderBy(asc(seoMetadata.entityType), asc(seoMetadata.entityKey)),
        db.select({ slug: pages.slug, title: pages.title, status: pages.status }).from(pages),
        db.select({ slug: articles.slug, title: articles.title, status: articles.status, imageAlt: articles.imageAlt }).from(articles),
        db.select({ slug: events.slug, title: events.title, status: events.status }).from(events),
        db.select({ slug: artists.slug, name: artists.name, status: artists.status }).from(artists),
        db.select({ slug: paintings.slug, title: paintings.title, status: paintings.status, alt: paintings.alt }).from(paintings),
        db.select({ slug: galleries.slug, title: galleries.title, status: galleries.status }).from(galleries),
        db.select({ id: media.id, filename: media.filename, altText: media.altText }).from(media),
      ]);

    const seoMap = new Map<string, (typeof seoRows)[number]>();
    for (const r of seoRows) {
      seoMap.set(`${r.entityType}:${r.entityKey}`, r);
    }

    const targets = [
      ...pageRows.map((p) => ({ entityType: 'page', entityKey: p.slug, label: p.title, status: p.status })),
      ...articleRows.map((a) => ({ entityType: 'article', entityKey: a.slug, label: a.title, status: a.status })),
      ...eventRows.map((e) => ({ entityType: 'event', entityKey: e.slug, label: e.title, status: e.status })),
      ...artistRows.map((ar) => ({ entityType: 'artist', entityKey: ar.slug, label: ar.name, status: ar.status })),
      ...paintingRows.map((pt) => ({ entityType: 'painting', entityKey: pt.slug, label: pt.title, status: pt.status })),
      ...galleryRows.map((g) => ({ entityType: 'gallery', entityKey: g.slug, label: g.title, status: g.status })),
    ];

    const missingMetaDescriptions: { entityType: string; entityKey: string; label: string }[] = [];
    const titleCounts = new Map<string, string[]>();
    for (const t of targets) {
      const seo = seoMap.get(`${t.entityType}:${t.entityKey}`);
      if (!seo || !seo.metaDescription.trim()) {
        missingMetaDescriptions.push({ entityType: t.entityType, entityKey: t.entityKey, label: t.label });
      }
      const resolvedTitle = (seo?.seoTitle || '').trim().toLowerCase();
      if (resolvedTitle) {
        const list = titleCounts.get(resolvedTitle) ?? [];
        list.push(`${t.entityType}:${t.label}`);
        titleCounts.set(resolvedTitle, list);
      }
    }

    const duplicateTitles = Array.from(titleCounts.entries())
      .filter(([, list]) => list.length > 1)
      .map(([title, items]) => ({ title, items }));

    const missingAltText: { source: string; label: string }[] = [
      ...paintingRows.filter((p) => !p.alt.trim()).map((p) => ({ source: 'painting', label: p.title })),
      ...articleRows.filter((a) => !a.imageAlt.trim()).map((a) => ({ source: 'article', label: a.title })),
      ...mediaRows.filter((m) => !m.altText.trim()).map((m) => ({ source: 'media', label: m.filename })),
    ];

    return NextResponse.json({
      items: seoRows,
      targets,
      audit: {
        missingMetaDescriptions,
        duplicateTitles,
        missingAltText,
      },
    });
  } catch (err) {
    console.error('Failed to load SEO metadata:', err);
    return NextResponse.json({ error: 'Failed to load SEO data.' }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  const auth = await requireCmsUser(req, 'author');
  if (auth.errorResponse) return auth.errorResponse;
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON.' }, { status: 400 });
  }
  const parsed = seoUpsertSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Invalid input.' }, { status: 400 });
  }

  // Authors may only edit article SEO
  if (auth.user.role === 'author' && parsed.data.entityType !== 'article') {
    return NextResponse.json({ error: 'Forbidden: Editors or Super Admins only.' }, { status: 403 });
  }

  if (parsed.data.customJsonLd.trim()) {
    const check = validateJsonLdString(parsed.data.customJsonLd);
    if (!check.valid) {
      return NextResponse.json({ error: `Invalid JSON-LD: ${check.error}` }, { status: 400 });
    }
  }

  try {
    const existing = await db
      .select()
      .from(seoMetadata)
      .where(
        and(
          eq(seoMetadata.entityType, parsed.data.entityType),
          eq(seoMetadata.entityKey, parsed.data.entityKey)
        )
      )
      .limit(1);

    let saved: typeof seoMetadata.$inferSelect;
    if (existing.length > 0) {
      const [updated] = await db
        .update(seoMetadata)
        .set({ ...parsed.data, updatedAt: new Date() })
        .where(eq(seoMetadata.id, existing[0].id))
        .returning();
      saved = updated;
    } else {
      const [inserted] = await db.insert(seoMetadata).values(parsed.data).returning();
      saved = inserted;
    }

    await logCmsActivity(auth.user, 'update', 'seo', `${saved.entityType}:${saved.entityKey}`);
    revalidatePublicSite();
    return NextResponse.json({ item: saved });
  } catch (err) {
    console.error('Failed to save SEO metadata:', err);
    return NextResponse.json({ error: 'Failed to save SEO metadata.' }, { status: 500 });
  }
}

export const POST = PUT;
