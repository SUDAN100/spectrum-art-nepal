import React from "react";
import type { Metadata } from "next";
import { ActivitiesClient } from "@/components/activities/ActivitiesClient";
import { getPublicEvents, getSeoForEntity } from "@/lib/cms-data";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const seo = await getSeoForEntity("page", "events");
  return {
    title: seo?.seoTitle || "Activities & Programs | Spectrum Art Association",
    description:
      seo?.metaDescription ||
      "Exhibitions, plein-air workshops, and cultural programs hosted by Spectrum Art Association across Nepal.",
    alternates: { canonical: seo?.canonicalUrl || "/activities" },
    robots: seo ? { index: seo.robotsIndex, follow: seo.robotsFollow } : undefined,
  };
}

export default async function ActivitiesPage() {
  const activities = await getPublicEvents();
  return <ActivitiesClient activities={activities} />;
}
