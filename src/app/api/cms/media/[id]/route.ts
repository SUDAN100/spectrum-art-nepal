import { eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '../../../../../db/index.ts';
import {
  articles,
  artists,
  boardMembers,
  events,
  galleries,
  galleryImages,
  media,
  mediaBlobs,
  pageSections,
  paintings,
} from '../../../../../db/schema.ts';
import { logCmsActivity, requireCmsUser } from '../../../../../lib/auth-server.ts';
import { revalidatePublicSite } from '../../../../../lib/revalidate-site.ts';
import {
  ALLOWED_IMAGE_MIME_TYPES,
  detectImageMagicBytes,
  MAX_UPLOAD_BYTES,
  slugify,
} from '../../../../../lib/sanitize.ts';

const patchMetaSchema = z.object({
  filename: z.string().trim().min(1).max(200).optional(),
  altText: z.string().max(400).optional(),
  caption: z.string().max(500).optional(),
});

async function findMediaReferences(targetUrl: string): Promise<string[]> {
  const refs: string[] = [];
  const [
    sectionRows,
    articleRows,
    boardRows,
    artistRows,
    eventRows,
    paintingRows,
    galleryRows,
    galleryImgRows,
  ] = await Promise.all([
    db.select({ heading: pageSections.heading, imageUrl: pageSections.imageUrl, bg: pageSections.backgroundImage }).from(pageSections),
    db.select({ title: articles.title, featuredImage: articles.featuredImage, contentHtml: articles.contentHtml }).from(articles),
    db.select({ name: boardMembers.name, image: boardMembers.image }).from(boardMembers),
    db.select({ name: artists.name, image: artists.image }).from(artists),
    db.select({ title: events.title, featuredImage: events.featuredImage, galleryImages: events.galleryImages }).from(events),
    db.select({ title: paintings.title, image: paintings.image }).from(paintings),
    db.select({ title: galleries.title, coverImage: galleries.coverImage }).from(galleries),
    db.select({ title: galleryImages.title, imageUrl: galleryImages.imageUrl }).from(galleryImages),
  ]);

  for (const s of sectionRows) {
    if (s.imageUrl === targetUrl || s.bg === targetUrl) refs.push(`Page Section: ${s.heading || 'Untitled'}`);
  }
  for (const a of articleRows) {
    if (a.featuredImage === targetUrl || a.contentHtml.includes(targetUrl)) refs.push(`Article: ${a.title}`);
  }
  for (const b of boardRows) {
    if (b.image === targetUrl) refs.push(`Board Member: ${b.name}`);
  }
  for (const ar of artistRows) {
    if (ar.image === targetUrl) refs.push(`Artist: ${ar.name}`);
  }
  for (const e of eventRows) {
    if (e.featuredImage === targetUrl || e.galleryImages.includes(targetUrl)) refs.push(`Event: ${e.title}`);
  }
  for (const p of paintingRows) {
    if (p.image === targetUrl) refs.push(`Painting: ${p.title}`);
  }
  for (const g of galleryRows) {
    if (g.coverImage === targetUrl) refs.push(`Gallery Cover: ${g.title}`);
  }
  for (const gi of galleryImgRows) {
    if (gi.imageUrl === targetUrl) refs.push(`Gallery Image: ${gi.title || 'Untitled'}`);
  }
  return refs;
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireCmsUser(req, 'author');
  if (auth.errorResponse) return auth.errorResponse;
  const { id } = await context.params;
  const numericId = Number(id);
  if (!Number.isInteger(numericId) || numericId <= 0) {
    return NextResponse.json({ error: 'Invalid ID.' }, { status: 400 });
  }
  try {
    const [existing] = await db.select().from(media).where(eq(media.id, numericId)).limit(1);
    if (!existing) return NextResponse.json({ error: 'Media item not found.' }, { status: 404 });

    const contentType = req.headers.get('content-type') ?? '';
    if (contentType.includes('multipart/form-data')) {
      const formData = await req.formData();
      const file = formData.get('file');
      if (!(file instanceof File)) {
        return NextResponse.json({ error: 'Missing replacement file.' }, { status: 400 });
      }
      if (file.size <= 0 || file.size > MAX_UPLOAD_BYTES) {
        return NextResponse.json({ error: 'Image must be smaller than 5 MB.' }, { status: 400 });
      }
      const buffer = Buffer.from(await file.arrayBuffer());
      const detectedMime = detectImageMagicBytes(buffer);
      if (!detectedMime || !ALLOWED_IMAGE_MIME_TYPES.has(detectedMime)) {
        return NextResponse.json({ error: 'Invalid image format.' }, { status: 400 });
      }

      const updated = await db.transaction(async (tx) => {
        const existingBlob = await tx
          .select({ id: mediaBlobs.id })
          .from(mediaBlobs)
          .where(eq(mediaBlobs.mediaId, numericId))
          .limit(1);

        if (existingBlob.length > 0) {
          await tx
            .update(mediaBlobs)
            .set({ mimeType: detectedMime, dataBase64: buffer.toString('base64') })
            .where(eq(mediaBlobs.mediaId, numericId));
        } else {
          await tx.insert(mediaBlobs).values({
            mediaId: numericId,
            mimeType: detectedMime,
            dataBase64: buffer.toString('base64'),
          });
        }

        const [row] = await tx
          .update(media)
          .set({
            mimeType: detectedMime,
            fileSize: buffer.length,
            isExternal: false,
            url: existing.isExternal ? `/api/media/${numericId}` : existing.url,
            updatedAt: new Date(),
          })
          .where(eq(media.id, numericId))
          .returning();
        return row;
      });

      await logCmsActivity(auth.user, 'update', 'media', updated.filename, 'Replaced image binary');
      revalidatePublicSite();
      return NextResponse.json({ item: updated });
    }

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: 'Invalid JSON.' }, { status: 400 });
    }
    const parsed = patchMetaSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Invalid input.' }, { status: 400 });
    }

    const cleanFilename = parsed.data.filename
      ? (() => {
          const parts = parsed.data.filename!.split('.');
          if (parts.length > 1) {
            const ext = parts.pop()!.toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg';
            return `${slugify(parts.join('.'))}.${ext}`;
          }
          return slugify(parsed.data.filename!);
        })()
      : existing.filename;

    const [updated] = await db
      .update(media)
      .set({
        filename: cleanFilename,
        altText: parsed.data.altText ?? existing.altText,
        caption: parsed.data.caption ?? existing.caption,
        updatedAt: new Date(),
      })
      .where(eq(media.id, numericId))
      .returning();

    await logCmsActivity(auth.user, 'update', 'media', updated.filename);
    return NextResponse.json({ item: updated });
  } catch (err) {
    console.error('Failed to update media:', err);
    return NextResponse.json({ error: 'Failed to update media item.' }, { status: 500 });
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
    const [existing] = await db.select().from(media).where(eq(media.id, numericId)).limit(1);
    if (!existing) return NextResponse.json({ error: 'Media item not found.' }, { status: 404 });

    const refs = await findMediaReferences(existing.url);
    if (refs.length > 0) {
      return NextResponse.json(
        {
          error: 'This image is currently in use and cannot be deleted until replaced or removed from those items.',
          references: refs,
        },
        { status: 409 }
      );
    }

    await db.delete(media).where(eq(media.id, numericId));
    await logCmsActivity(auth.user, 'delete', 'media', existing.filename);
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('Failed to delete media:', err);
    return NextResponse.json({ error: 'Failed to delete media item.' }, { status: 500 });
  }
}
