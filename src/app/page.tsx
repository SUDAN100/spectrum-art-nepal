import React from "react";
import { HeroSection } from "@/components/home/HeroSection";
import { AboutPreview } from "@/components/home/AboutPreview";
import { VisionSection } from "@/components/home/VisionSection";
import { FeaturedGallery } from "@/components/home/FeaturedGallery";
import { ArtistPreview } from "@/components/home/ArtistPreview";
import { EventsPreview } from "@/components/home/EventsPreview";
import { CommunityCta } from "@/components/home/CommunityCta";

export default function HomePage() {
  return (
    <>
      <HeroSection />
      <AboutPreview />
      <VisionSection />
      <FeaturedGallery />
      <ArtistPreview />
      <EventsPreview />
      <CommunityCta />
    </>
  );
}
