import { NextResponse } from 'next/server';
import { seedCmsDatabase } from '../../../../db/seed.ts';
import { logCmsActivity, requireCmsUser } from '../../../../lib/auth-server.ts';
import { revalidatePublicSite } from '../../../../lib/revalidate-site.ts';

export async function POST(req: Request) {
  const auth = await requireCmsUser(req, 'super_admin');
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const result = await seedCmsDatabase();
    await logCmsActivity(auth.user, 'create', 'seed', 'Database Seed', JSON.stringify(result.counts));
    revalidatePublicSite();
    return NextResponse.json(result);
  } catch (err) {
    console.error('Seed failed:', err);
    return NextResponse.json({ error: 'Failed to seed CMS data.' }, { status: 500 });
  }
}
