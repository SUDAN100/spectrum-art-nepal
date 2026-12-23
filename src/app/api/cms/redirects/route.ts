import { desc, eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '../../../../db/index.ts';
import { redirects } from '../../../../db/schema.ts';
import { logCmsActivity, requireCmsUser } from '../../../../lib/auth-server.ts';
import { isSafeUrl } from '../../../../lib/sanitize.ts';

const redirectSchema = z.object({
  sourcePath: z
    .string()
    .trim()
    .min(1)
    .max(300)
    .refine((v) => v.startsWith('/') && !v.startsWith('//'), 'Source path must start with /'),
  destinationPath: z
    .string()
    .trim()
    .min(1)
    .max(500)
    .refine((v) => isSafeUrl(v), 'Invalid destination URL or path.'),
  statusCode: z.union([z.literal(301), z.literal(302)]).optional().default(301),
  active: z.boolean().optional().default(true),
});

export async function GET(req: Request) {
  const auth = await requireCmsUser(req, 'editor');
  if (auth.errorResponse) return auth.errorResponse;
  try {
    const rows = await db.select().from(redirects).orderBy(desc(redirects.createdAt), desc(redirects.id));
    return NextResponse.json({ items: rows });
  } catch (err) {
    console.error('Failed to list redirects:', err);
    return NextResponse.json({ error: 'Failed to load redirects.' }, { status: 500 });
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
  const parsed = redirectSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Invalid input.' }, { status: 400 });
  }
  const normalizedSource = parsed.data.sourcePath.length > 1
    ? parsed.data.sourcePath.replace(/\/+$/, '')
    : parsed.data.sourcePath;

  if (normalizedSource === parsed.data.destinationPath) {
    return NextResponse.json({ error: 'Source and destination cannot be identical.' }, { status: 400 });
  }

  try {
    const existing = await db.select().from(redirects).where(eq(redirects.sourcePath, normalizedSource)).limit(1);
    if (existing.length > 0) {
      return NextResponse.json({ error: 'A redirect for that source path already exists.' }, { status: 409 });
    }
    const [created] = await db
      .insert(redirects)
      .values({ ...parsed.data, sourcePath: normalizedSource })
      .returning();
    await logCmsActivity(auth.user, 'create', 'redirect', `${created.sourcePath} → ${created.destinationPath}`);
    return NextResponse.json({ item: created }, { status: 201 });
  } catch (err) {
    console.error('Failed to create redirect:', err);
    return NextResponse.json({ error: 'Failed to create redirect.' }, { status: 500 });
  }
}
