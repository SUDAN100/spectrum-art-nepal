import { desc, eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '../../../../db/index.ts';
import { events } from '../../../../db/schema.ts';
import { logCmsActivity, requireCmsUser } from '../../../../lib/auth-server.ts';
import { revalidatePublicSite } from '../../../../lib/revalidate-site.ts';
import { isSafeUrl, slugify } from '../../../../lib/sanitize.ts';

const safeImgUrl = z
  .string()
  .max(1000)
  .refine((v) => !v || isSafeUrl(v), 'Invalid image URL.');

const eventSchema = z.object({
  title: z.string().trim().min(1).max(200),
  slug: z.string().trim().max(200).optional(),
  eventType: z.string().max(100).optional().default('Art Exhibition'),
  eventStatus: z.enum(['upcoming', 'ongoing', 'completed', 'cancelled']).optional().default('upcoming'),
  status: z.enum(['draft', 'pending_review', 'published', 'scheduled', 'archived']).optional().default('published'),
  featuredImage: safeImgUrl.optional().default(''),
  shortDescription: z.string().max(800).optional().default(''),
  description: z.string().max(8000).optional().default(''),
  fullDetails: z.array(z.string().max(1000)).optional().default([]),
  eventReport: z.string().max(8000).optional().default(''),
  dateLabel: z.string().max(120).optional().default(''),
  startDate: z.string().max(40).optional().default(''),
  endDate: z.string().max(40).optional().default(''),
  eventTime: z.string().max(80).optional().default(''),
  location: z.string().max(240).optional().default('Kathmandu, Nepal'),
  organizer: z.string().max(200).optional().default('Spectrum Art Association'),
  registrationInfo: z.string().max(1000).optional().default(''),
  galleryImages: z.array(safeImgUrl).optional().default([]),
  scheduledAt: z.string().nullable().optional(),
});

export async function GET(req: Request) {
  const auth = await requireCmsUser(req, 'author');
  if (auth.errorResponse) return auth.errorResponse;
  try {
    const rows = await db.select().from(events).orderBy(desc(events.createdAt), desc(events.id));
    return NextResponse.json({ items: rows });
  } catch (err) {
    console.error('Failed to list events:', err);
    return NextResponse.json({ error: 'Failed to load events.' }, { status: 500 });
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
  const parsed = eventSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Invalid input.' }, { status: 400 });
  }
  const baseSlug = slugify(parsed.data.slug || parsed.data.title);
  try {
    const existing = await db.select({ id: events.id }).from(events).where(eq(events.slug, baseSlug)).limit(1);
    const finalSlug = existing.length > 0 ? `${baseSlug}-${Date.now().toString(36).slice(-4)}` : baseSlug;
    const scheduledAt =
      parsed.data.scheduledAt && !Number.isNaN(Date.parse(parsed.data.scheduledAt))
        ? new Date(parsed.data.scheduledAt)
        : null;
    const [created] = await db
      .insert(events)
      .values({
        ...parsed.data,
        slug: finalSlug,
        scheduledAt,
      })
      .returning();
    await logCmsActivity(auth.user, 'create', 'event', created.title);
    revalidatePublicSite(['/activities', '/events']);
    return NextResponse.json({ item: created }, { status: 201 });
  } catch (err) {
    console.error('Failed to create event:', err);
    return NextResponse.json({ error: 'Failed to create event.' }, { status: 500 });
  }
}
