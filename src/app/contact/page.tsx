import React from "react";
import type { Metadata } from "next";
import { ContactClient } from "@/components/contact/ContactClient";
import { getPublicSiteConfig, getSeoForEntity } from "@/lib/cms-data";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const seo = await getSeoForEntity("page", "contact");
  return {
    title: seo?.seoTitle || "Contact Us | Spectrum Art Association",
    description:
      seo?.metaDescription ||
      "Contact Spectrum Art Association in Kathmandu, Nepal for membership, exhibitions, workshops, and artwork inquiries.",
    alternates: { canonical: seo?.canonicalUrl || "/contact" },
    robots: seo ? { index: seo.robotsIndex, follow: seo.robotsFollow } : undefined,
  };
}

export default async function ContactPage() {
  const siteConfig = await getPublicSiteConfig();
  return <ContactClient siteConfig={siteConfig} />;
}
