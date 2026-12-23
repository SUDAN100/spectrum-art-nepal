import React from "react";
import type { Metadata } from "next";
import { NewsClient } from "@/components/news/NewsClient";
import {
  getPublicArticles,
  getPublicEvents,
  getPublicSiteConfig,
  getSeoForEntity,
} from "@/lib/cms-data";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const seo = await getSeoForEntity("page", "news");
  return {
    title: seo?.seoTitle || "News & Events | Spectrum Art Association",
    description:
      seo?.metaDescription ||
      "Read exhibitions, announcements, workshop reports, and art articles from Spectrum Art Association.",
    alternates: { canonical: seo?.canonicalUrl || "/news" },
    robots: seo ? { index: seo.robotsIndex, follow: seo.robotsFollow } : undefined,
  };
}

export default async function NewsPage() {
  const [activities, articles, siteConfig] = await Promise.all([
    getPublicEvents(),
    getPublicArticles(),
    getPublicSiteConfig(),
  ]);
  return <NewsClient activities={activities} articles={articles} siteUrl={siteConfig.siteUrl} />;
}
