import { asc } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '../../../../db/index.ts';
import { navigationItems } from '../../../../db/schema.ts';
import { logCmsActivity, requireCmsUser } from '../../../../lib/auth-server.ts';
import { revalidatePublicSite } from '../../../../lib/revalidate-site.ts';
import { isSafeUrl } from '../../../../lib/sanitize.ts';

const navItemSchema = z.object({
  id: z.number().int().positive().optional(),
  label: z.string().trim().min(1).max(80),
  href: z.string().trim().min(1).max(400).refine((v) => isSafeUrl(v), 'Invalid menu link URL.'),
  parentId: z.number().int().positive().nullable().optional().default(null),
  sortOrder: z.number().int().optional().default(0),
  enabled: z.boolean().optional().default(true),
  isExternal: z.boolean().optional().default(false),
});

const putSchema = z.object({
  items: z.array(navItemSchema).min(1).max(30),
});

export async function GET(req: Request) {
  const auth = await requireCmsUser(req, 'editor');
  if (auth.errorResponse) return auth.errorResponse;
  try {
    const rows = await db
      .select()
      .from(navigationItems)
      .orderBy(asc(navigationItems.sortOrder), asc(navigationItems.id));
    return NextResponse.json({ items: rows });
  } catch (err) {
    console.error('Failed to list navigation items:', err);
    return NextResponse.json({ error: 'Failed to load navigation menu.' }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  const auth = await requireCmsUser(req, 'editor');
  if (auth.errorResponse) return auth.errorResponse;
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON.' }, { status: 400 });
  }
  const parsed = putSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Invalid input.' }, { status: 400 });
  }
  try {
    const saved = await db.transaction(async (tx) => {
      await tx.delete(navigationItems);
      return tx
        .insert(navigationItems)
        .values(
          parsed.data.items.map((item, idx) => ({
            label: item.label,
            href: item.href,
            parentId: item.parentId ?? null,
            sortOrder: idx,
            enabled: item.enabled,
            isExternal: item.isExternal,
          }))
        )
        .returning();
    });
    await logCmsActivity(auth.user, 'update', 'navigation', `Saved ${saved.length} menu items`);
    revalidatePublicSite();
    return NextResponse.json({ items: saved });
  } catch (err) {
    console.error('Failed to save navigation items:', err);
    return NextResponse.json({ error: 'Failed to save navigation menu.' }, { status: 500 });
  }
}
