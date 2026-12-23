"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import { Filter } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { ArtworkCard } from "@/components/cards/ArtworkCard";
import { Lightbox } from "@/components/ui/Lightbox";
import type { ExtendedArtwork } from "@/lib/cms-data";
import type { Artwork, CategoryType } from "@/types";

const BASE_CATEGORIES: CategoryType[] = [
  "All",
  "Paintings",
  "Drawings",
  "Sculptures",
  "Contemporary Art",
  "Cultural Art",
  "Exhibition Photographs",
  "Workshop Photographs",
];

export function GalleryClient({ artworks }: { artworks: ExtendedArtwork[] }) {
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [activeArtwork, setActiveArtwork] = useState<Artwork | null>(null);

  const visibleCategories = useMemo(() => {
    const present = new Set<string>(artworks.map((a) => a.category));
    const ordered = BASE_CATEGORIES.filter((cat) => cat === "All" || present.has(cat));
    const extra = Array.from(present).filter((c) => !BASE_CATEGORIES.includes(c as CategoryType));
    return [...ordered, ...extra];
  }, [artworks]);

  const filteredArtworks = useMemo(() => {
    if (selectedCategory === "All") return artworks;
    return artworks.filter((art) => art.category === selectedCategory);
  }, [artworks, selectedCategory]);

  const currentIndex = activeArtwork
    ? filteredArtworks.findIndex((a) => a.id === activeArtwork.id)
    : -1;

  return (
    <div className="bg-white min-h-screen">
      <PageHeader
        breadcrumbs={[{ label: "Gallery" }]}
        eyebrow="Visual Collection"
        title="Visual Art Gallery"
        description="Explore paintings, sculptures, drawings, contemporary works, and exhibition archives by Spectrum artists."
      />

      <section className="py-12 sm:py-16 lg:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 mb-10 overflow-x-auto pb-3 scrollbar-none">
            <div className="flex items-center gap-1.5 shrink-0 pr-3 border-r border-accent text-xs uppercase tracking-widest text-charcoal-muted font-semibold">
              <Filter className="w-3.5 h-3.5 text-primary" />
              <span className="hidden sm:inline">Filter:</span>
            </div>

            {visibleCategories.map((cat) => {
              const isSelected = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-4 py-2 rounded-full text-xs sm:text-sm font-medium whitespace-nowrap transition-colors ${
                    isSelected
                      ? "bg-primary text-white"
                      : "bg-secondary text-charcoal border border-accent hover:border-primary/40"
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          {filteredArtworks.length === 0 ? (
            <div className="rounded-2xl border border-accent bg-secondary py-16 px-6 text-center">
              <p className="font-heading text-xl font-semibold text-charcoal">
                No artworks found in this category
              </p>
              <button
                type="button"
                onClick={() => setSelectedCategory("All")}
                className="mt-3 text-sm font-semibold text-primary hover:underline"
              >
                Show all artworks
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 sm:gap-8">
              {filteredArtworks.map((artwork) => (
                <div key={artwork.id} className="flex flex-col">
                  <ArtworkCard
                    artwork={artwork}
                    showDescription
                    onSelect={() => setActiveArtwork(artwork)}
                  />
                  {artwork.slug && (
                    <Link
                      href={`/gallery/${artwork.slug}`}
                      className="mt-2 px-1 text-xs font-medium text-primary hover:underline w-fit"
                    >
                      View artwork details →
                    </Link>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      <Lightbox
        artwork={activeArtwork}
        onClose={() => setActiveArtwork(null)}
        onNext={() => {
          if (currentIndex < filteredArtworks.length - 1) {
            setActiveArtwork(filteredArtworks[currentIndex + 1]);
          }
        }}
        onPrev={() => {
          if (currentIndex > 0) {
            setActiveArtwork(filteredArtworks[currentIndex - 1]);
          }
        }}
        hasNext={currentIndex < filteredArtworks.length - 1}
        hasPrev={currentIndex > 0}
      />
    </div>
  );
}
