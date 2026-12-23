import { eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '../../../../../db/index.ts';
import { events } from '../../../../../db/schema.ts';
import { logCmsActivity, requireCmsUser } from '../../../../../lib/auth-server.ts';
import { revalidatePublicSite } from '../../../../../lib/revalidate-site.ts';
import { isSafeUrl, slugify } from '../../../../../lib/sanitize.ts';

const safeImgUrl = z
  .string()
  .max(1000)
  .refine((v) => !v || isSafeUrl(v), 'Invalid image URL.');

const patchSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  slug: z.string().trim().max(200).optional(),
  eventType: z.string().max(100).optional(),
  eventStatus: z.enum(['upcoming', 'ongoing', 'completed', 'cancelled']).optional(),
  status: z.enum(['draft', 'pending_review', 'published', 'scheduled', 'archived']).optional(),
  featuredImage: safeImgUrl.optional(),
  shortDescription: z.string().max(800).optional(),
  description: z.string().max(8000).optional(),
  fullDetails: z.array(z.string().max(1000)).optional(),
  eventReport: z.string().max(8000).optional(),
  dateLabel: z.string().max(120).optional(),
  startDate: z.string().max(40).optional(),
  endDate: z.string().max(40).optional(),
  eventTime: z.string().max(80).optional(),
  location: z.string().max(240).optional(),
  organizer: z.string().max(200).optional(),
  registrationInfo: z.string().max(1000).optional(),
  galleryImages: z.array(safeImgUrl).optional(),
  scheduledAt: z.string().nullable().optional(),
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
    const [existing] = await db.select().from(events).where(eq(events.id, numericId)).limit(1);
    if (!existing) return NextResponse.json({ error: 'Event not found.' }, { status: 404 });

    const { scheduledAt, slug, ...rest } = parsed.data;
    const nextScheduledAt =
      scheduledAt === undefined
        ? existing.scheduledAt
        : scheduledAt && !Number.isNaN(Date.parse(scheduledAt))
          ? new Date(scheduledAt)
          : null;

    const [updated] = await db
      .update(events)
      .set({
        ...rest,
        slug: slug ? slugify(slug) : existing.slug,
        scheduledAt: nextScheduledAt,
        updatedAt: new Date(),
      })
      .where(eq(events.id, numericId))
      .returning();

    await logCmsActivity(auth.user, 'update', 'event', updated.title);
    revalidatePublicSite(['/activities', '/events']);
    return NextResponse.json({ item: updated });
  } catch (err) {
    console.error('Failed to update event:', err);
    return NextResponse.json({ error: 'Failed to update event.' }, { status: 500 });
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
    const [deleted] = await db.delete(events).where(eq(events.id, numericId)).returning();
    if (!deleted) return NextResponse.json({ error: 'Event not found.' }, { status: 404 });
    await logCmsActivity(auth.user, 'delete', 'event', deleted.title);
    revalidatePublicSite(['/activities', '/events']);
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('Failed to delete event:', err);
    return NextResponse.json({ error: 'Failed to delete event.' }, { status: 500 });
  }
}
