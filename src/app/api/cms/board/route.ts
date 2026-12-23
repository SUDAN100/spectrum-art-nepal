import { asc } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '../../../../db/index.ts';
import { boardMembers } from '../../../../db/schema.ts';
import { logCmsActivity, requireCmsUser } from '../../../../lib/auth-server.ts';
import { revalidatePublicSite } from '../../../../lib/revalidate-site.ts';

const memberSchema = z.object({
  name: z.string().trim().min(1).max(160),
  position: z.string().trim().min(1).max(120),
  category: z.enum(['executive', 'advisor']).default('executive'),
  subRole: z.string().max(120).optional().default(''),
  location: z.string().max(140).optional().default('Kathmandu, Nepal'),
  image: z.string().max(1000).optional().default(''),
  shortBio: z.string().max(1000).optional().default(''),
  fullBio: z.string().max(5000).optional().default(''),
  experience: z.string().max(2000).optional().default(''),
  socialLinks: z
    .object({
      facebook: z.string().max(400).optional(),
      instagram: z.string().max(400).optional(),
      website: z.string().max(400).optional(),
      linkedin: z.string().max(400).optional(),
    })
    .optional()
    .default({}),
  displayOrder: z.number().int().optional().default(0),
  featured: z.boolean().optional().default(false),
  status: z.enum(['draft', 'pending_review', 'published', 'scheduled', 'archived']).optional().default('published'),
});

export async function GET(req: Request) {
  const auth = await requireCmsUser(req, 'editor');
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const rows = await db
      .select()
      .from(boardMembers)
      .orderBy(asc(boardMembers.displayOrder), asc(boardMembers.id));
    return NextResponse.json({ items: rows });
  } catch (err) {
    console.error('Failed to list board members:', err);
    return NextResponse.json({ error: 'Failed to load board members.' }, { status: 500 });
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
  const parsed = memberSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Invalid input.' }, { status: 400 });
  }

  try {
    const [created] = await db.insert(boardMembers).values(parsed.data).returning();
    await logCmsActivity(auth.user, 'create', 'board_member', created.name, created.position);
    revalidatePublicSite(['/committee']);
    return NextResponse.json({ item: created }, { status: 201 });
  } catch (err) {
    console.error('Failed to create board member:', err);
    return NextResponse.json({ error: 'Failed to create board member.' }, { status: 500 });
  }
}
