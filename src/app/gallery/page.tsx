import React from "react";
import type { Metadata } from "next";
import { GalleryClient } from "@/components/gallery/GalleryClient";
import { getPublicPaintings, getSeoForEntity } from "@/lib/cms-data";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const seo = await getSeoForEntity("page", "gallery");
  return {
    title: seo?.seoTitle || "Visual Art Gallery | Spectrum Art Association",
    description:
      seo?.metaDescription ||
      "Explore Nepali paintings, sculptures, drawings, and contemporary artworks by Spectrum Art Association.",
    alternates: { canonical: seo?.canonicalUrl || "/gallery" },
    robots: seo ? { index: seo.robotsIndex, follow: seo.robotsFollow } : undefined,
  };
}

export default async function GalleryPage() {
  const artworks = await getPublicPaintings();
  return <GalleryClient artworks={artworks} />;
}
