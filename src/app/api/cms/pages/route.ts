import { asc, eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '../../../../db/index.ts';
import { pages, pageSections } from '../../../../db/schema.ts';
import { logCmsActivity, requireCmsUser } from '../../../../lib/auth-server.ts';
import { revalidatePublicSite } from '../../../../lib/revalidate-site.ts';
import { slugify } from '../../../../lib/sanitize.ts';

const sectionSchema = z.object({
  id: z.number().int().optional(),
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

const createPageSchema = z.object({
  title: z.string().trim().min(1).max(200),
  slug: z.string().trim().max(160).optional(),
  subtitle: z.string().max(600).optional().default(''),
  eyebrow: z.string().max(160).optional().default(''),
  status: z.enum(['draft', 'pending_review', 'published', 'scheduled', 'archived']).default('draft'),
  scheduledAt: z.string().nullable().optional(),
  sections: z.array(sectionSchema).optional().default([]),
});

export async function GET(req: Request) {
  const auth = await requireCmsUser(req, 'editor');
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const allPages = await db.select().from(pages).orderBy(asc(pages.id));
    const allSections = await db
      .select()
      .from(pageSections)
      .orderBy(asc(pageSections.sortOrder), asc(pageSections.id));

    const result = allPages.map((p) => ({
      ...p,
      sections: allSections.filter((s) => s.pageId === p.id),
    }));
    return NextResponse.json({ items: result });
  } catch (err) {
    console.error('Failed to list pages:', err);
    return NextResponse.json({ error: 'Failed to load pages.' }, { status: 500 });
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

  const parsed = createPageSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Invalid input.' }, { status: 400 });
  }

  const slug = slugify(parsed.data.slug || parsed.data.title);
  try {
    const existing = await db.select({ id: pages.id }).from(pages).where(eq(pages.slug, slug)).limit(1);
    if (existing.length > 0) {
      return NextResponse.json({ error: 'A page with this slug already exists.' }, { status: 409 });
    }

    const [created] = await db
      .insert(pages)
      .values({
        slug,
        title: parsed.data.title,
        subtitle: parsed.data.subtitle,
        eyebrow: parsed.data.eyebrow,
        status: parsed.data.status,
        authorId: auth.user.id,
        publishedAt: parsed.data.status === 'published' ? new Date() : null,
        scheduledAt: parsed.data.scheduledAt ? new Date(parsed.data.scheduledAt) : null,
      })
      .returning();

    for (let i = 0; i < parsed.data.sections.length; i++) {
      const sec = parsed.data.sections[i];
      await db.insert(pageSections).values({
        pageId: created.id,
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

    await logCmsActivity(auth.user, 'create', 'page', created.title, `Status: ${created.status}`);
    revalidatePublicSite([`/${created.slug}`]);
    return NextResponse.json({ item: created }, { status: 201 });
  } catch (err) {
    console.error('Failed to create page:', err);
    return NextResponse.json({ error: 'Failed to create page.' }, { status: 500 });
  }
}
