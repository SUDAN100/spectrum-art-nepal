import { desc, eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '../../../../db/index.ts';
import { articles } from '../../../../db/schema.ts';
import { logCmsActivity, requireCmsUser } from '../../../../lib/auth-server.ts';
import { revalidatePublicSite } from '../../../../lib/revalidate-site.ts';
import { estimateReadingTime, sanitizeHtml, slugify } from '../../../../lib/sanitize.ts';

const articleSchema = z.object({
  title: z.string().trim().min(1).max(240),
  slug: z.string().trim().max(200).optional(),
  featuredImage: z.string().max(1000).optional().default(''),
  imageAlt: z.string().max(300).optional().default(''),
  shortDescription: z.string().max(1000).optional().default(''),
  contentHtml: z.string().max(100000).optional().default(''),
  authorName: z.string().max(140).optional(),
  categoryName: z.string().max(100).optional().default('Association Update'),
  tags: z.array(z.string().trim().max(60)).optional().default([]),
  relatedArticleIds: z.array(z.number().int()).optional().default([]),
  dateLabel: z.string().max(80).optional().default(''),
  status: z.enum(['draft', 'pending_review', 'published', 'scheduled', 'archived']).optional().default('draft'),
  scheduledAt: z.string().nullable().optional(),
});

export async function GET(req: Request) {
  const auth = await requireCmsUser(req, 'author');
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const rows =
      auth.user.role === 'author'
        ? await db
            .select()
            .from(articles)
            .where(eq(articles.authorId, auth.user.id))
            .orderBy(desc(articles.updatedAt), desc(articles.id))
        : await db
            .select()
            .from(articles)
            .orderBy(desc(articles.updatedAt), desc(articles.id));
    return NextResponse.json({ items: rows });
  } catch (err) {
    console.error('Failed to list articles:', err);
    return NextResponse.json({ error: 'Failed to load articles.' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const auth = await requireCmsUser(req, 'author');
  if (auth.errorResponse) return auth.errorResponse;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON.' }, { status: 400 });
  }

  const parsed = articleSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Invalid input.' }, { status: 400 });
  }

  // Authors can only save drafts or submit for review
  const requestedStatus = parsed.data.status;
  const effectiveStatus =
    auth.user.role === 'author' && (requestedStatus === 'published' || requestedStatus === 'scheduled')
      ? 'pending_review'
      : requestedStatus;

  const cleanHtml = sanitizeHtml(parsed.data.contentHtml);
  const slug = slugify(parsed.data.slug || parsed.data.title);

  try {
    const existing = await db.select({ id: articles.id }).from(articles).where(eq(articles.slug, slug)).limit(1);
    const finalSlug = existing.length > 0 ? `${slug}-${Date.now().toString(36).slice(-4)}` : slug;

    const [created] = await db
      .insert(articles)
      .values({
        title: parsed.data.title,
        slug: finalSlug,
        featuredImage: parsed.data.featuredImage,
        imageAlt: parsed.data.imageAlt || parsed.data.title,
        shortDescription: parsed.data.shortDescription,
        contentHtml: cleanHtml,
        authorName: parsed.data.authorName?.trim() || auth.user.displayName || 'Spectrum Editorial Desk',
        authorId: auth.user.id,
        categoryName: parsed.data.categoryName,
        tags: parsed.data.tags,
        relatedArticleIds: parsed.data.relatedArticleIds,
        readingTime: estimateReadingTime(cleanHtml || parsed.data.shortDescription),
        dateLabel:
          parsed.data.dateLabel ||
          new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
        status: effectiveStatus,
        publishedAt: effectiveStatus === 'published' ? new Date() : null,
        scheduledAt: parsed.data.scheduledAt ? new Date(parsed.data.scheduledAt) : null,
      })
      .returning();

    await logCmsActivity(auth.user, 'create', 'article', created.title, `Status: ${created.status}`);
    revalidatePublicSite(['/news', `/news/${created.slug}`]);
    return NextResponse.json({ item: created }, { status: 201 });
  } catch (err) {
    console.error('Failed to create article:', err);
    return NextResponse.json({ error: 'Failed to create article.' }, { status: 500 });
  }
}
