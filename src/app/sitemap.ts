import { MetadataRoute } from "next";
import { siteMetadata } from "@/data/siteMetadata";
import { artistsData } from "@/data/artists";
import { artworksData } from "@/data/artworks";
import { activitiesData } from "@/data/activities";
import { executiveCommittee, advisors } from "@/data/committee";
import { newsArticles } from "@/data/news";

const baseUrl = siteMetadata.siteUrl.replace(/\/+$/, "");

function toAbsoluteUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) return path;
  return `${baseUrl}${path.startsWith("/") ? "" : "/"}${path}`;
}

function uniqueImages(paths: (string | undefined)[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const raw of paths) {
    const trimmed = raw?.trim();
    if (!trimmed) continue;
    const abs = toAbsoluteUrl(trimmed);
    if (!seen.has(abs)) {
      seen.add(abs);
      result.push(abs);
    }
  }
  return result;
}

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();

  const publishedArtworks = artworksData.filter((a) => a.published !== false);

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: `${baseUrl}/`,
      lastModified,
      changeFrequency: "weekly",
      priority: 1.0,
      images: uniqueImages([
        "/assets/aistudio/WhatsApp_Image_2026-12-22_at_6.21.44_PM__4__aefeceaf.jpeg",
        "/assets/aistudio/WhatsApp_Image_2026-12-22_at_6.21.44_PM__5__83e89ee7.jpeg",
        ...publishedArtworks.filter((a) => a.featured).map((a) => a.image),
      ]),
    },
    {
      url: `${baseUrl}/about`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.9,
      images: uniqueImages(["/images/about/spectrum-association-gathering.jpg"]),
    },
    {
      url: `${baseUrl}/committee`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.8,
      images: uniqueImages([
        ...executiveCommittee.map((m) => m.image),
        ...advisors.map((a) => a.image),
      ]),
    },
    {
      url: `${baseUrl}/gallery`,
      lastModified,
      changeFrequency: "weekly",
      priority: 0.95,
      images: uniqueImages(publishedArtworks.map((a) => a.image)),
    },
    {
      url: `${baseUrl}/activities`,
      lastModified,
      changeFrequency: "weekly",
      priority: 0.85,
      images: uniqueImages(
        activitiesData.flatMap((act) => [
          act.featuredImage,
          ...(act.additionalPhotos ?? []),
        ])
      ),
    },
    {
      url: `${baseUrl}/artists`,
      lastModified,
      changeFrequency: "weekly",
      priority: 0.85,
      images: uniqueImages(artistsData.map((a) => a.image)),
    },
    {
      url: `${baseUrl}/news`,
      lastModified,
      changeFrequency: "weekly",
      priority: 0.8,
      images: uniqueImages([
        ...activitiesData.map((act) => act.featuredImage),
        ...newsArticles.map((article) => article.featuredImage),
      ]),
    },
    {
      url: `${baseUrl}/contact`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.7,
    },
  ];

  const artistRoutes: MetadataRoute.Sitemap = artistsData.map((artist) => {
    const artistArtworks = publishedArtworks
      .filter((art) => art.artistName.toLowerCase() === artist.name.toLowerCase())
      .map((art) => art.image);

    return {
      url: `${baseUrl}/artists/${artist.slug}`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.75,
      images: uniqueImages([artist.image, ...artistArtworks]),
    };
  });

  const newsRoutes: MetadataRoute.Sitemap = newsArticles.map((article) => ({
    url: `${baseUrl}/news/${article.slug}`,
    lastModified,
    changeFrequency: "monthly",
    priority: 0.75,
    images: uniqueImages([article.featuredImage]),
  }));

  return [...staticRoutes, ...artistRoutes, ...newsRoutes];
}
