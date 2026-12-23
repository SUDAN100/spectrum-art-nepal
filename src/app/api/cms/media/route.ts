import { desc, eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { db } from '../../../../db/index.ts';
import { media, mediaBlobs } from '../../../../db/schema.ts';
import { logCmsActivity, requireCmsUser } from '../../../../lib/auth-server.ts';
import {
  ALLOWED_IMAGE_MIME_TYPES,
  detectImageMagicBytes,
  MAX_UPLOAD_BYTES,
  slugify,
} from '../../../../lib/sanitize.ts';

function sanitizeFilename(name: string): string {
  const base = name.split(/[/\\]/).pop() ?? 'image';
  const dot = base.lastIndexOf('.');
  const stem = dot > 0 ? base.slice(0, dot) : base;
  const ext = dot > 0 ? base.slice(dot + 1).toLowerCase().replace(/[^a-z0-9]/g, '') : 'jpg';
  return `${slugify(stem)}.${ext || 'jpg'}`;
}

export async function GET(req: Request) {
  const auth = await requireCmsUser(req, 'author');
  if (auth.errorResponse) return auth.errorResponse;
  try {
    const url = new URL(req.url);
    const query = (url.searchParams.get('q') ?? '').trim().toLowerCase();
    const source = (url.searchParams.get('source') ?? 'all').trim(); // 'all' | 'uploaded' | 'static'
    const rows = await db.select().from(media).orderBy(desc(media.createdAt), desc(media.id));
    const filtered = rows.filter((item) => {
      if (source === 'uploaded' && item.isExternal) return false;
      if (source === 'static' && !item.isExternal) return false;
      if (query) {
        return (
          item.filename.toLowerCase().includes(query) ||
          item.originalName.toLowerCase().includes(query) ||
          item.altText.toLowerCase().includes(query) ||
          item.caption.toLowerCase().includes(query)
        );
      }
      return true;
    });
    return NextResponse.json({ items: filtered });
  } catch (err) {
    console.error('Failed to list media:', err);
    return NextResponse.json({ error: 'Failed to load media library.' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const auth = await requireCmsUser(req, 'author');
  if (auth.errorResponse) return auth.errorResponse;
  try {
    const formData = await req.formData();
    const file = formData.get('file');
    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'Please select an image file to upload.' }, { status: 400 });
    }
    if (file.size <= 0 || file.size > MAX_UPLOAD_BYTES) {
      return NextResponse.json(
        { error: `Image must be smaller than ${Math.round(MAX_UPLOAD_BYTES / (1024 * 1024))} MB.` },
        { status: 400 }
      );
    }

    const declaredMime = (file.type || '').toLowerCase();
    if (declaredMime && !ALLOWED_IMAGE_MIME_TYPES.has(declaredMime)) {
      return NextResponse.json(
        { error: 'Only JPEG, PNG, WebP, and AVIF images are allowed.' },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const detectedMime = detectImageMagicBytes(buffer);
    if (!detectedMime || !ALLOWED_IMAGE_MIME_TYPES.has(detectedMime)) {
      return NextResponse.json(
        { error: 'File content does not match a valid image format (JPEG, PNG, WebP, AVIF).' },
        { status: 400 }
      );
    }

    const altText = String(formData.get('altText') ?? '').trim().slice(0, 400);
    const caption = String(formData.get('caption') ?? '').trim().slice(0, 500);
    const cleanFilename = sanitizeFilename(file.name || 'artwork.jpg');
    const tempUrl = `/api/media/pending-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

    const created = await db.transaction(async (tx) => {
      const [row] = await tx
        .insert(media)
        .values({
          filename: cleanFilename,
          originalName: file.name.slice(0, 200) || cleanFilename,
          mimeType: detectedMime,
          fileSize: buffer.length,
          url: tempUrl,
          altText,
          caption,
          isExternal: false,
          uploadedBy: auth.user.id,
        })
        .returning();

      const finalUrl = `/api/media/${row.id}`;
      const [updated] = await tx
        .update(media)
        .set({ url: finalUrl, updatedAt: new Date() })
        .where(eq(media.id, row.id))
        .returning();

      await tx.insert(mediaBlobs).values({
        mediaId: row.id,
        mimeType: detectedMime,
        dataBase64: buffer.toString('base64'),
      });

      return updated;
    });

    await logCmsActivity(auth.user, 'upload', 'media', created.filename);
    return NextResponse.json({ item: created }, { status: 201 });
  } catch (err) {
    console.error('Failed to upload media:', err);
    return NextResponse.json({ error: 'Failed to upload image.' }, { status: 500 });
  }
}
