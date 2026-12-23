import { eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { db } from '../../../../db/index.ts';
import { mediaBlobs } from '../../../../db/schema.ts';

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const numericId = Number(id);
  if (!Number.isInteger(numericId) || numericId <= 0) {
    return NextResponse.json({ error: 'Invalid media ID.' }, { status: 400 });
  }

  try {
    const [blob] = await db
      .select()
      .from(mediaBlobs)
      .where(eq(mediaBlobs.mediaId, numericId))
      .limit(1);

    if (!blob) {
      return NextResponse.json({ error: 'Media not found.' }, { status: 404 });
    }

    const buffer = Buffer.from(blob.dataBase64, 'base64');
    return new NextResponse(buffer, {
      status: 200,
      headers: {
        'Content-Type': blob.mimeType,
        'Content-Length': String(buffer.byteLength),
        'Cache-Control': 'public, max-age=31536000, immutable',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch (err) {
    console.error('Media serve error:', err);
    return NextResponse.json({ error: 'Failed to serve media.' }, { status: 500 });
  }
}
