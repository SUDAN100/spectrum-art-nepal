import { revalidatePath } from 'next/cache';

export function revalidatePublicSite(extraPaths: string[] = []) {
  const paths = [
    '/',
    '/about',
    '/committee',
    '/gallery',
    '/artists',
    '/activities',
    '/news',
    '/contact',
    '/sitemap.xml',
    '/robots.txt',
    ...extraPaths,
  ];
  for (const p of paths) {
    try {
      revalidatePath(p);
    } catch {
      // Safe no-op outside Next request context
    }
  }
}
