import { asc, eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '../../../../../db/index.ts';
import { pages, pageSections } from '../../../../../db/schema.ts';
import { logCmsActivity, requireCmsUser } from '../../../../../lib/auth-server.ts';
import { revalidatePublicSite } from '../../../../../lib/revalidate-site.ts';
import { slugify } from '../../../../../lib/sanitize.ts';

const sectionSchema = z.object({
  sectionKey: z.string().trim().max(80).default('content'),
  sectionType: z.string().trim().max(50).default('text_block'),
  heading: z.string().max(400).default(''),
  subheading: z.string().max(300).default(''),
  body: z.string().max(15000).default(''),
  imageUrl: z.string().max(1000).nullable().optional(),
  imageCaption: z.string().max(400).default(''),
  imageAlt: z.string().max(400).default(''),
  buttonLabel: z.string().max(120).default(''),
  buttonHref: z.string().max(500).default(''),
  secondaryButtonLabel: z.string().max(120).default(''),
  secondaryButtonHref: z.string().max(500).default(''),
  backgroundImage: z.string().max(1000).nullable().optional(),
  sortOrder: z.number().int().default(0),
  visible: z.boolean().default(true),
  settings: z.record(z.string(), z.unknown()).optional().default({}),
});

const updatePageSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  slug: z.string().trim().max(160).optional(),
  subtitle: z.string().max(600).optional(),
  eyebrow: z.string().max(160).optional(),
  status: z.enum(['draft', 'pending_review', 'published', 'scheduled', 'archived']).optional(),
  scheduledAt: z.string().nullable().optional(),
  sections: z.array(sectionSchema).optional(),
  action: z.enum(['duplicate']).optional(),
});

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireCmsUser(req, 'editor');
  if (auth.errorResponse) return auth.errorResponse;

  const { id } = await context.params;
  const pageId = Number(id);
  if (!Number.isInteger(pageId) || pageId <= 0) {
    return NextResponse.json({ error: 'Invalid page ID.' }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON.' }, { status: 400 });
  }

  const parsed = updatePageSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Invalid input.' }, { status: 400 });
  }

  try {
    const [existing] = await db.select().from(pages).where(eq(pages.id, pageId)).limit(1);
    if (!existing) {
      return NextResponse.json({ error: 'Page not found.' }, { status: 404 });
    }

    if (parsed.data.action === 'duplicate') {
      const existingSecs = await db
        .select()
        .from(pageSections)
        .where(eq(pageSections.pageId, pageId))
        .orderBy(asc(pageSections.sortOrder));
      const newSlug = `${existing.slug}-copy-${Date.now().toString(36).slice(-4)}`;
      const [copy] = await db
        .insert(pages)
        .values({
          slug: newSlug,
          title: `${existing.title} (Copy)`,
          subtitle: existing.subtitle,
          eyebrow: existing.eyebrow,
          status: 'draft',
          isSystem: false,
          authorId: auth.user.id,
        })
        .returning();
      for (const sec of existingSecs) {
        await db.insert(pageSections).values({
          pageId: copy.id,
          sectionKey: sec.sectionKey,
          sectionType: sec.sectionType,
          heading: sec.heading,
          subheading: sec.subheading,
          body: sec.body,
          imageUrl: sec.imageUrl,
          imageCaption: sec.imageCaption,
          imageAlt: sec.imageAlt,
          buttonLabel: sec.buttonLabel,
          buttonHref: sec.buttonHref,
          secondaryButtonLabel: sec.secondaryButtonLabel,
          secondaryButtonHref: sec.secondaryButtonHref,
          backgroundImage: sec.backgroundImage,
          sortOrder: sec.sortOrder,
          visible: sec.visible,
          settings: sec.settings ?? {},
        });
      }
      await logCmsActivity(auth.user, 'create', 'page', copy.title, `Duplicated from ${existing.slug}`);
      return NextResponse.json({ item: copy }, { status: 201 });
    }

    const nextStatus = parsed.data.status ?? existing.status;
    const [updated] = await db
      .update(pages)
      .set({
        title: parsed.data.title ?? existing.title,
        slug: !existing.isSystem && parsed.data.slug ? slugify(parsed.data.slug) : existing.slug,
        subtitle: parsed.data.subtitle ?? existing.subtitle,
        eyebrow: parsed.data.eyebrow ?? existing.eyebrow,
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
      .where(eq(pages.id, pageId))
      .returning();

    if (parsed.data.sections) {
      await db.delete(pageSections).where(eq(pageSections.pageId, pageId));
      for (let i = 0; i < parsed.data.sections.length; i++) {
        const sec = parsed.data.sections[i];
        await db.insert(pageSections).values({
          pageId,
          sectionKey: sec.sectionKey,
          sectionType: sec.sectionType,
          heading: sec.heading,
          subheading: sec.subheading,
          body: sec.body,
          imageUrl: sec.imageUrl ?? null,
          imageCaption: sec.imageCaption,
          imageAlt: sec.imageAlt,
          buttonLabel: sec.buttonLabel,
          buttonHref: sec.buttonHref,
          secondaryButtonLabel: sec.secondaryButtonLabel,
          secondaryButtonHref: sec.secondaryButtonHref,
          backgroundImage: sec.backgroundImage ?? null,
          sortOrder: i + 1,
          visible: sec.visible,
          settings: sec.settings ?? {},
        });
      }
    }

    const sections = await db
      .select()
      .from(pageSections)
      .where(eq(pageSections.pageId, pageId))
      .orderBy(asc(pageSections.sortOrder));

    await logCmsActivity(auth.user, 'update', 'page', updated.title, `Status: ${updated.status}`);
    revalidatePublicSite([updated.slug === 'home' ? '/' : `/${updated.slug}`]);
    return NextResponse.json({ item: { ...updated, sections } });
  } catch (err) {
    console.error('Failed to update page:', err);
    return NextResponse.json({ error: 'Failed to update page.' }, { status: 500 });
  }
}

export async function DELETE(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireCmsUser(req, 'editor');
  if (auth.errorResponse) return auth.errorResponse;

  const { id } = await context.params;
  const pageId = Number(id);
  if (!Number.isInteger(pageId) || pageId <= 0) {
    return NextResponse.json({ error: 'Invalid page ID.' }, { status: 400 });
  }

  try {
    const [existing] = await db.select().from(pages).where(eq(pages.id, pageId)).limit(1);
    if (!existing) {
      return NextResponse.json({ error: 'Page not found.' }, { status: 404 });
    }
    if (existing.isSystem) {
      return NextResponse.json({ error: 'Core system pages cannot be deleted. You can unpublish or edit them instead.' }, { status: 400 });
    }
    await db.delete(pages).where(eq(pages.id, pageId));
    await logCmsActivity(auth.user, 'delete', 'page', existing.title);
    revalidatePublicSite();
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('Failed to delete page:', err);
    return NextResponse.json({ error: 'Failed to delete page.' }, { status: 500 });
  }
}
