import { eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '../../../../../db/index.ts';
import { articles } from '../../../../../db/schema.ts';
import { logCmsActivity, requireCmsUser } from '../../../../../lib/auth-server.ts';
import { revalidatePublicSite } from '../../../../../lib/revalidate-site.ts';
import { estimateReadingTime, sanitizeHtml, slugify } from '../../../../../lib/sanitize.ts';

const patchSchema = z.object({
  title: z.string().trim().min(1).max(240).optional(),
  slug: z.string().trim().max(200).optional(),
  featuredImage: z.string().max(1000).optional(),
  imageAlt: z.string().max(300).optional(),
  shortDescription: z.string().max(1000).optional(),
  contentHtml: z.string().max(100000).optional(),
  authorName: z.string().max(140).optional(),
  categoryName: z.string().max(100).optional(),
  tags: z.array(z.string().trim().max(60)).optional(),
  relatedArticleIds: z.array(z.number().int()).optional(),
  dateLabel: z.string().max(80).optional(),
  status: z.enum(['draft', 'pending_review', 'published', 'scheduled', 'archived']).optional(),
  scheduledAt: z.string().nullable().optional(),
});

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireCmsUser(req, 'author');
  if (auth.errorResponse) return auth.errorResponse;

  const { id } = await context.params;
  const numericId = Number(id);
  if (!Number.isInteger(numericId) || numericId <= 0) {
    return NextResponse.json({ error: 'Invalid article ID.' }, { status: 400 });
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
    const [existing] = await db.select().from(articles).where(eq(articles.id, numericId)).limit(1);
    if (!existing) return NextResponse.json({ error: 'Article not found.' }, { status: 404 });

    if (auth.user.role === 'author' && existing.authorId !== auth.user.id) {
      return NextResponse.json({ error: 'Forbidden: You can only edit your own articles.' }, { status: 403 });
    }

    const nextStatus =
      auth.user.role === 'author' &&
      (parsed.data.status === 'published' || parsed.data.status === 'scheduled')
        ? 'pending_review'
        : parsed.data.status ?? existing.status;

    const cleanHtml =
      parsed.data.contentHtml !== undefined ? sanitizeHtml(parsed.data.contentHtml) : existing.contentHtml;

    const [updated] = await db
      .update(articles)
      .set({
        title: parsed.data.title ?? existing.title,
        slug: parsed.data.slug ? slugify(parsed.data.slug) : existing.slug,
        featuredImage: parsed.data.featuredImage ?? existing.featuredImage,
        imageAlt: parsed.data.imageAlt ?? existing.imageAlt,
        shortDescription: parsed.data.shortDescription ?? existing.shortDescription,
        contentHtml: cleanHtml,
        authorName: parsed.data.authorName ?? existing.authorName,
        categoryName: parsed.data.categoryName ?? existing.categoryName,
        tags: parsed.data.tags ?? existing.tags,
        relatedArticleIds: parsed.data.relatedArticleIds ?? existing.relatedArticleIds,
        readingTime: estimateReadingTime(cleanHtml || parsed.data.shortDescription || existing.shortDescription),
        dateLabel: parsed.data.dateLabel ?? existing.dateLabel,
        status: nextStatus,
        publishedAt:
          nextStatus === 'published' && !existing.publishedAt ? new Date() : existing.publishedAt,
        scheduledAt:
          parsed.data.scheduledAt !== undefined
            ? parsed.data.scheduledAt
              ? new Date(parsed.data.scheduledAt)
              : null
            : existing.scheduledAt,
        updatedAt: new Date(),
      })
      .where(eq(articles.id, numericId))
      .returning();

    await logCmsActivity(auth.user, 'update', 'article', updated.title, `Status: ${updated.status}`);
    revalidatePublicSite(['/news', `/news/${existing.slug}`, `/news/${updated.slug}`]);
    return NextResponse.json({ item: updated });
  } catch (err) {
    console.error('Failed to update article:', err);
    return NextResponse.json({ error: 'Failed to update article.' }, { status: 500 });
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
    return NextResponse.json({ error: 'Invalid article ID.' }, { status: 400 });
  }

  try {
    const [deleted] = await db.delete(articles).where(eq(articles.id, numericId)).returning();
    if (!deleted) return NextResponse.json({ error: 'Article not found.' }, { status: 404 });
    await logCmsActivity(auth.user, 'delete', 'article', deleted.title);
    revalidatePublicSite(['/news', `/news/${deleted.slug}`]);
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('Failed to delete article:', err);
    return NextResponse.json({ error: 'Failed to delete article.' }, { status: 500 });
  }
}
