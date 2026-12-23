import React from "react";
import type { Metadata } from "next";
import { ArtistsClient } from "@/components/artists/ArtistsClient";
import { getPublicArtists, getSeoForEntity } from "@/lib/cms-data";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const seo = await getSeoForEntity("page", "artists");
  return {
    title: seo?.seoTitle || "Artists & Members | Spectrum Art Association",
    description:
      seo?.metaDescription ||
      "Meet the visual artists, painters, and sculptors who form Spectrum Art Association in Nepal.",
    alternates: { canonical: seo?.canonicalUrl || "/artists" },
    robots: seo ? { index: seo.robotsIndex, follow: seo.robotsFollow } : undefined,
  };
}

export default async function ArtistsPage() {
  const artists = await getPublicArtists();
  return <ArtistsClient artists={artists} />;
}
