import React from "react";
import type { Metadata } from "next";
import { HeroSection } from "@/components/home/HeroSection";
import { AboutPreview } from "@/components/home/AboutPreview";
import { VisionSection } from "@/components/home/VisionSection";
import { FeaturedGallery } from "@/components/home/FeaturedGallery";
import { EventsPreview } from "@/components/home/EventsPreview";
import { CommunityCta } from "@/components/home/CommunityCta";
import { getPublicEvents, getPublicPaintings, getSeoForEntity } from "@/lib/cms-data";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const seo = await getSeoForEntity("page", "home");
  if (!seo) return {};
  return {
    title: seo.seoTitle || undefined,
    description: seo.metaDescription || undefined,
    alternates: seo.canonicalUrl ? { canonical: seo.canonicalUrl } : undefined,
    robots: { index: seo.robotsIndex, follow: seo.robotsFollow },
  };
}

export default async function HomePage() {
  const [paintings, events] = await Promise.all([
    getPublicPaintings(),
    getPublicEvents(),
  ]);
  const featuredArtworks = paintings.filter((p) => p.featured);

  return (
    <>
      <HeroSection />
      <AboutPreview />
      <VisionSection />
      <FeaturedGallery artworks={featuredArtworks.length > 0 ? featuredArtworks : paintings.slice(0, 8)} />
      <EventsPreview events={events} />
      <CommunityCta />
    </>
  );
}
