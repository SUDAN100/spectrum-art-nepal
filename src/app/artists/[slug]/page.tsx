import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import {
  MapPin,
  Palette,
  Instagram,
  Facebook,
  Globe,
  ArrowLeft,
  ArrowUpRight,
  CheckCircle2,
} from "lucide-react";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { BreadcrumbJsonLd, PersonJsonLd } from "@/components/seo/JsonLd";
import {
  getPublicArtistBySlug,
  getPublicPaintings,
  getPublicSiteConfig,
  getSeoForEntity,
} from "@/lib/cms-data";

export const dynamic = "force-dynamic";

interface ArtistPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: ArtistPageProps): Promise<Metadata> {
  const { slug } = await params;
  const [artist, seo] = await Promise.all([
    getPublicArtistBySlug(slug),
    getSeoForEntity("artist", slug),
  ]);

  if (!artist) {
    return { title: "Artist Not Found" };
  }

  return {
    title: seo?.seoTitle || `${artist.name} (${artist.discipline}) | Spectrum Art Association`,
    description: seo?.metaDescription || artist.bio.slice(0, 160),
    alternates: { canonical: seo?.canonicalUrl || `/artists/${artist.slug}` },
    robots: seo ? { index: seo.robotsIndex, follow: seo.robotsFollow } : undefined,
    openGraph: {
      title: seo?.ogTitle || `${artist.name} — Nepali Artist | Spectrum Art Association`,
      description: seo?.ogDescription || artist.bio,
      images: [{ url: seo?.ogImage || artist.image }],
    },
  };
}

export default async function ArtistDetailPage({ params }: ArtistPageProps) {
  const { slug } = await params;
  const [artist, allPaintings, siteConfig] = await Promise.all([
    getPublicArtistBySlug(slug),
    getPublicPaintings(),
    getPublicSiteConfig(),
  ]);

  if (!artist) {
    notFound();
  }

  const relatedArtworks = allPaintings.filter(
    (a) =>
      (a.artistId && String(a.artistId) === String(artist.id)) ||
      a.artistName.toLowerCase() === artist.name.toLowerCase()
  );

  return (
    <div className="bg-white min-h-screen">
      <BreadcrumbJsonLd
        items={[
          { name: "Home", url: "/" },
          { name: "Member", url: "/artists" },
          { name: artist.name, url: `/artists/${artist.slug}` },
        ]}
      />
      <PersonJsonLd
        name={artist.name}
        jobTitle={artist.discipline}
        description={artist.bio}
        image={artist.image}
        url={`${siteConfig.siteUrl}/artists/${artist.slug}`}
      />

      <section className="bg-secondary border-b border-accent py-8 sm:py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
          <Breadcrumbs
            items={[
              { label: "Member", href: "/artists" },
              { label: artist.name },
            ]}
          />

          <Link
            href="/artists"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:text-primary-hover"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Members</span>
          </Link>
        </div>
      </section>

      <section className="py-12 sm:py-16 lg:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
            <div className="lg:col-span-4 space-y-5">
              <div className="relative aspect-[4/5] rounded-2xl overflow-hidden border border-accent bg-secondary">
                <Image
                  src={artist.image}
                  alt={`Portrait of ${artist.name}`}
                  fill
                  className="object-cover object-[center_20%]"
                  priority
                  sizes="(max-width: 1024px) 100vw, 33vw"
                />
              </div>

              <div className="p-6 rounded-2xl bg-secondary border border-accent space-y-4">
                <div className="flex items-center gap-2 text-xs text-charcoal">
                  <MapPin className="w-4 h-4 text-primary shrink-0" />
                  <span>{artist.location}</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-charcoal">
                  <Palette className="w-4 h-4 text-primary shrink-0" />
                  <span>{artist.discipline}</span>
                </div>

                {artist.socials && (
                  <div className="pt-3 border-t border-accent flex items-center gap-2.5">
                    {artist.socials.instagram && (
                      <a
                        href={artist.socials.instagram}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-9 h-9 rounded-full bg-white border border-accent flex items-center justify-center text-charcoal-muted hover:text-primary hover:border-primary transition-colors"
                        aria-label={`${artist.name} on Instagram`}
                      >
                        <Instagram className="w-4 h-4" />
                      </a>
                    )}
                    {artist.socials.facebook && (
                      <a
                        href={artist.socials.facebook}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-9 h-9 rounded-full bg-white border border-accent flex items-center justify-center text-charcoal-muted hover:text-primary hover:border-primary transition-colors"
                        aria-label={`${artist.name} on Facebook`}
                      >
                        <Facebook className="w-4 h-4" />
                      </a>
                    )}
                    {artist.socials.website && (
                      <a
                        href={artist.socials.website}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-9 h-9 rounded-full bg-white border border-accent flex items-center justify-center text-charcoal-muted hover:text-primary hover:border-primary transition-colors"
                        aria-label={`${artist.name} website`}
                      >
                        <Globe className="w-4 h-4" />
                      </a>
                    )}
                  </div>
                )}

                <Link
                  href={`/contact?intent=artist_inquiry&artist=${encodeURIComponent(artist.name)}`}
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-primary text-white text-xs font-semibold hover:bg-primary-hover transition-colors"
                >
                  <span>Inquire About Artwork</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-8 space-y-10">
              <div className="space-y-3 border-b border-accent pb-6">
                <h1 className="text-3xl sm:text-5xl font-heading font-semibold text-charcoal tracking-tight">
                  {artist.name}
                </h1>
                <p className="text-base font-medium text-primary">{artist.discipline}</p>
              </div>

              <div className="space-y-3">
                <h2 className="text-2xl font-heading font-semibold text-charcoal">
                  Artist Biography
                </h2>
                <p className="text-base text-charcoal-muted leading-relaxed font-sans">
                  {artist.bio}
                </p>
              </div>

              {artist.selectedArtworks && artist.selectedArtworks.length > 0 && (
                <div className="space-y-4">
                  <h2 className="text-2xl font-heading font-semibold text-charcoal">
                    Selected Works
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    {artist.selectedArtworks.map((work, idx) => (
                      <div
                        key={idx}
                        className="p-4 rounded-xl bg-secondary border border-accent flex items-center gap-3"
                      >
                        <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
                        <span className="text-sm font-medium text-charcoal">{work}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {relatedArtworks.length > 0 && (
                <div className="space-y-4">
                  <h2 className="text-2xl font-heading font-semibold text-charcoal">
                    Works in Spectrum Gallery
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    {relatedArtworks.map((art) => (
                      <Link
                        key={art.id}
                        href={art.slug ? `/gallery/${art.slug}` : "/gallery"}
                        className="group rounded-2xl overflow-hidden border border-accent bg-secondary hover:border-primary/40 transition-colors"
                      >
                        <div className="relative aspect-[4/3] overflow-hidden bg-white">
                          <Image
                            src={art.image}
                            alt={art.alt || art.title}
                            fill
                            className="object-contain p-2 group-hover:scale-[1.03] transition-transform duration-500"
                            sizes="(max-width: 768px) 100vw, 40vw"
                          />
                        </div>
                        <div className="p-4">
                          <h3 className="font-heading font-semibold text-charcoal text-base group-hover:text-primary transition-colors">
                            {art.title}
                          </h3>
                          <p className="text-xs text-charcoal-muted mt-1">
                            {art.medium} • {art.year}
                          </p>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
