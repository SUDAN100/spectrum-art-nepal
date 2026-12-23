import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight, Calendar, Layers, MapPin, Ruler } from "lucide-react";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { BreadcrumbJsonLd } from "@/components/seo/JsonLd";
import {
  getPublicArtists,
  getPublicPaintingBySlug,
  getPublicSiteConfig,
  getSeoForEntity,
} from "@/lib/cms-data";

export const dynamic = "force-dynamic";

interface PaintingPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PaintingPageProps): Promise<Metadata> {
  const { slug } = await params;
  const [painting, seo] = await Promise.all([
    getPublicPaintingBySlug(slug),
    getSeoForEntity("painting", slug),
  ]);
  if (!painting) return { title: "Artwork Not Found" };

  return {
    title: seo?.seoTitle || `${painting.title} by ${painting.artistName} | Spectrum Art Association`,
    description: seo?.metaDescription || painting.description.slice(0, 160),
    alternates: { canonical: seo?.canonicalUrl || `/gallery/${painting.slug}` },
    robots: seo ? { index: seo.robotsIndex, follow: seo.robotsFollow } : undefined,
    openGraph: {
      title: seo?.ogTitle || `${painting.title} — ${painting.artistName}`,
      description: seo?.ogDescription || painting.description,
      images: [{ url: seo?.ogImage || painting.image }],
    },
  };
}

export default async function PaintingDetailPage({ params }: PaintingPageProps) {
  const { slug } = await params;
  const [painting, siteConfig, artists] = await Promise.all([
    getPublicPaintingBySlug(slug),
    getPublicSiteConfig(),
    getPublicArtists(),
  ]);

  if (!painting) {
    notFound();
  }

  const matchedArtist = artists.find(
    (a) =>
      (painting.artistId && String(a.id) === String(painting.artistId)) ||
      a.name.toLowerCase() === painting.artistName.toLowerCase()
  );

  const absImage = painting.image.startsWith("http")
    ? painting.image
    : `${siteConfig.siteUrl}${painting.image.startsWith("/") ? "" : "/"}${painting.image}`;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "VisualArtwork",
    name: painting.title,
    creator: {
      "@type": "Person",
      name: painting.artistName,
    },
    artMedium: painting.medium || undefined,
    artform: painting.category || "Painting",
    dateCreated: painting.year || undefined,
    description: painting.description || undefined,
    image: {
      "@type": "ImageObject",
      contentUrl: absImage,
      caption: painting.alt || painting.title,
    },
    url: `${siteConfig.siteUrl}/gallery/${painting.slug}`,
  };

  return (
    <div className="bg-white min-h-screen">
      <BreadcrumbJsonLd
        items={[
          { name: "Home", url: "/" },
          { name: "Gallery", url: "/gallery" },
          { name: painting.title, url: `/gallery/${painting.slug}` },
        ]}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <section className="bg-secondary border-b border-accent py-8 sm:py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
          <Breadcrumbs
            items={[
              { label: "Gallery", href: "/gallery" },
              { label: painting.title },
            ]}
          />
          <Link
            href="/gallery"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:text-primary-hover"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Gallery</span>
          </Link>
        </div>
      </section>

      <section className="py-12 sm:py-16 lg:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
            <div className="lg:col-span-7">
              <div className="relative aspect-[4/3] w-full rounded-2xl overflow-hidden bg-secondary border border-accent">
                <Image
                  src={painting.image}
                  alt={painting.alt || painting.title}
                  fill
                  priority
                  className="object-contain p-4 sm:p-6"
                  sizes="(max-width: 1024px) 100vw, 58vw"
                />
              </div>
            </div>

            <div className="lg:col-span-5 space-y-6">
              <div>
                <span className="inline-block px-3 py-1 rounded-full bg-secondary border border-accent text-[11px] font-semibold uppercase tracking-wider text-primary">
                  {painting.category}
                </span>
                <h1 className="text-3xl sm:text-4xl font-heading font-semibold text-charcoal mt-3 leading-tight">
                  {painting.title}
                </h1>
                <p className="text-base font-medium text-primary mt-2">
                  {matchedArtist ? (
                    <Link href={`/artists/${matchedArtist.slug}`} className="hover:underline">
                      {painting.artistName}
                    </Link>
                  ) : (
                    painting.artistName
                  )}
                </p>
              </div>

              {painting.description && (
                <p className="text-sm sm:text-base text-charcoal-muted leading-relaxed">
                  {painting.description}
                </p>
              )}

              <div className="p-5 rounded-2xl bg-secondary border border-accent space-y-3 text-sm text-charcoal">
                {painting.medium && (
                  <div className="flex items-center gap-2.5">
                    <Layers className="w-4 h-4 text-primary shrink-0" />
                    <span>
                      <strong>Medium:</strong> {painting.medium}
                    </span>
                  </div>
                )}
                {painting.materials && (
                  <div className="flex items-center gap-2.5">
                    <Layers className="w-4 h-4 text-primary shrink-0" />
                    <span>
                      <strong>Materials:</strong> {painting.materials}
                    </span>
                  </div>
                )}
                {painting.dimensions && (
                  <div className="flex items-center gap-2.5">
                    <Ruler className="w-4 h-4 text-primary shrink-0" />
                    <span>
                      <strong>Dimensions:</strong> {painting.dimensions}
                    </span>
                  </div>
                )}
                {painting.year && (
                  <div className="flex items-center gap-2.5">
                    <Calendar className="w-4 h-4 text-primary shrink-0" />
                    <span>
                      <strong>Year:</strong> {painting.year}
                    </span>
                  </div>
                )}
                {painting.location && (
                  <div className="flex items-center gap-2.5">
                    <MapPin className="w-4 h-4 text-primary shrink-0" />
                    <span>
                      <strong>Location:</strong> {painting.location}
                    </span>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap gap-3">
                <Link
                  href={`/contact?intent=artist_inquiry&artist=${encodeURIComponent(painting.artistName)}`}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-primary text-white text-sm font-medium hover:bg-primary-hover transition-colors"
                >
                  <span>Inquire About This Artwork</span>
                  <ArrowUpRight className="w-4 h-4" />
                </Link>
                {matchedArtist && (
                  <Link
                    href={`/artists/${matchedArtist.slug}`}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-full border border-primary text-primary text-sm font-medium hover:bg-primary/5 transition-colors"
                  >
                    Artist Profile
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
