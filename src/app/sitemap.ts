import { MetadataRoute } from "next";
import {
  getAllSeoMetadata,
  getPublicArticles,
  getPublicArtists,
  getPublicBoardMembers,
  getPublicEvents,
  getPublicPaintings,
  getPublicSiteConfig,
} from "@/lib/cms-data";

export const dynamic = "force-dynamic";

function toAbsoluteUrl(baseUrl: string, path: string): string {
  if (/^https?:\/\//i.test(path)) return path;
  return `${baseUrl}${path.startsWith("/") ? "" : "/"}${path}`;
}

function uniqueImages(baseUrl: string, paths: (string | undefined)[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const raw of paths) {
    const trimmed = raw?.trim();
    if (!trimmed) continue;
    const abs = toAbsoluteUrl(baseUrl, trimmed);
    if (!seen.has(abs)) {
      seen.add(abs);
      result.push(abs);
    }
  }
  return result;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [siteConfig, artists, paintings, events, board, articles, seoRows] = await Promise.all([
    getPublicSiteConfig(),
    getPublicArtists(),
    getPublicPaintings(),
    getPublicEvents(),
    getPublicBoardMembers(),
    getPublicArticles(),
    getAllSeoMetadata(),
  ]);

  const baseUrl = siteConfig.siteUrl.replace(/\/+$/, "");
  const lastModified = new Date();
  const noIndexSet = new Set(
    seoRows.filter((r) => r.robotsIndex === false).map((r) => `${r.entityType}:${r.entityKey}`)
  );

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      entityKey: "home",
      url: `${baseUrl}/`,
      changeFrequency: "weekly" as const,
      priority: 1.0,
      images: uniqueImages(baseUrl, [
        "/images/artworks/heritage-reverberations-of-kathmandu-valley.jpg",
        "/images/artworks/timeless-brick-and-smile.jpg",
        ...paintings.filter((a) => a.featured).map((a) => a.image),
      ]),
    },
    {
      entityKey: "about",
      url: `${baseUrl}/about`,
      changeFrequency: "monthly" as const,
      priority: 0.9,
      images: uniqueImages(baseUrl, ["/images/about/spectrum-association-gathering.jpg"]),
    },
    {
      entityKey: "committee",
      url: `${baseUrl}/committee`,
      changeFrequency: "monthly" as const,
      priority: 0.8,
      images: uniqueImages(baseUrl, [
        ...board.executive.map((m) => m.image),
        ...board.advisors.map((a) => a.image),
      ]),
    },
    {
      entityKey: "gallery",
      url: `${baseUrl}/gallery`,
      changeFrequency: "weekly" as const,
      priority: 0.95,
      images: uniqueImages(baseUrl, paintings.map((a) => a.image)),
    },
    {
      entityKey: "events",
      url: `${baseUrl}/activities`,
      changeFrequency: "weekly" as const,
      priority: 0.85,
      images: uniqueImages(
        baseUrl,
        events.flatMap((act) => [act.featuredImage, ...(act.additionalPhotos ?? [])])
      ),
    },
    {
      entityKey: "artists",
      url: `${baseUrl}/artists`,
      changeFrequency: "weekly" as const,
      priority: 0.85,
      images: uniqueImages(baseUrl, artists.map((a) => a.image)),
    },
    {
      entityKey: "news",
      url: `${baseUrl}/news`,
      changeFrequency: "weekly" as const,
      priority: 0.8,
      images: uniqueImages(baseUrl, [
        ...events.map((act) => act.featuredImage),
        ...articles.map((article) => article.featuredImage),
      ]),
    },
    {
      entityKey: "contact",
      url: `${baseUrl}/contact`,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    },
  ]
    .filter((r) => !noIndexSet.has(`page:${r.entityKey}`))
    .map(({ entityKey: _key, ...rest }) => ({ ...rest, lastModified }));

  const artistRoutes: MetadataRoute.Sitemap = artists
    .filter((artist) => !noIndexSet.has(`artist:${artist.slug}`))
    .map((artist) => {
      const artistArtworks = paintings
        .filter((art) => art.artistName.toLowerCase() === artist.name.toLowerCase())
        .map((art) => art.image);
      return {
        url: `${baseUrl}/artists/${artist.slug}`,
        lastModified,
        changeFrequency: "monthly",
        priority: 0.75,
        images: uniqueImages(baseUrl, [artist.image, ...artistArtworks]),
      };
    });

  const paintingRoutes: MetadataRoute.Sitemap = paintings
    .filter((p) => p.slug && !noIndexSet.has(`painting:${p.slug}`))
    .map((p) => ({
      url: `${baseUrl}/gallery/${p.slug}`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.75,
      images: uniqueImages(baseUrl, [p.image]),
    }));

  const newsRoutes: MetadataRoute.Sitemap = articles
    .filter((article) => !noIndexSet.has(`article:${article.slug}`))
    .map((article) => ({
      url: `${baseUrl}/news/${article.slug}`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.75,
      images: uniqueImages(baseUrl, [article.featuredImage]),
    }));

  return [...staticRoutes, ...artistRoutes, ...paintingRoutes, ...newsRoutes];
}
