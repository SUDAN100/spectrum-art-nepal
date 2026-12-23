"use client";

import React, { useState, useMemo } from "react";
import { Filter } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { ArtworkCard } from "@/components/cards/ArtworkCard";
import { Lightbox } from "@/components/ui/Lightbox";
import { artworksData } from "@/data/artworks";
import { Artwork, CategoryType } from "@/types";

const CATEGORIES: CategoryType[] = [
  "All",
  "Paintings",
  "Drawings",
  "Sculptures",
  "Contemporary Art",
  "Cultural Art",
  "Exhibition Photographs",
  "Workshop Photographs",
];

export default function GalleryPage() {
  const [selectedCategory, setSelectedCategory] = useState<CategoryType>("All");
  const [activeArtwork, setActiveArtwork] = useState<Artwork | null>(null);

  const publishedArtworks = useMemo(
    () => artworksData.filter((a) => a.published !== false),
    []
  );

  const visibleCategories = useMemo(
    () =>
      CATEGORIES.filter(
        (cat) => cat === "All" || publishedArtworks.some((art) => art.category === cat)
      ),
    [publishedArtworks]
  );

  const filteredArtworks = useMemo(() => {
    if (selectedCategory === "All") return publishedArtworks;
    return publishedArtworks.filter((art) => art.category === selectedCategory);
  }, [publishedArtworks, selectedCategory]);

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
          {/* Category Filter Pills */}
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

          {/* Artwork Grid */}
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
                <ArtworkCard
                  key={artwork.id}
                  artwork={artwork}
                  showDescription
                  onSelect={() => setActiveArtwork(artwork)}
                />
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
