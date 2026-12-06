"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
} from "lucide-react";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { Lightbox } from "@/components/ui/Lightbox";
import { ArtworkCard } from "@/components/cards/ArtworkCard";
import { getFeaturedArtworks } from "@/data/artworks";
import { useInfiniteCarousel } from "@/hooks/useInfiniteCarousel";
import { Artwork } from "@/types";

export function FeaturedGallery({ artworks }: { artworks?: Artwork[] }) {
  const featuredWorks = artworks ?? getFeaturedArtworks();
  const [activeArtwork, setActiveArtwork] = useState<Artwork | null>(null);

  const {
    total,
    shouldSlide,
    extendedItems,
    trackIndex,
    activeRealIndex,
    isTransitioning,
    isUserPaused,
    dragOffset,
    perViewClasses,
    trackRef,
    hasDraggedRef,
    setIsHovered,
    setIsFocusWithin,
    setIsUserPaused,
    goToNext,
    goToPrev,
    goToSlide,
    handleTransitionEnd,
    handleTouchStart,
    handleTouchMove,
    handleTouchEnd,
  } = useInfiniteCarousel({
    items: featuredWorks,
    intervalMs: 3500,
    swipeThresholdPx: 45,
    maxVisibleDesktop: 4,
    pauseExternal: activeArtwork !== null,
  });

  const lightboxIndex = activeArtwork
    ? featuredWorks.findIndex((a) => a.id === activeArtwork.id)
    : -1;

  const handleSelectArtwork = (artwork: Artwork) => {
    if (hasDraggedRef.current) return;
    setActiveArtwork(artwork);
  };

  return (
    <section className="py-16 sm:py-20 lg:py-24 bg-white overflow-x-clip">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-10 sm:mb-12 gap-4">
          <SectionHeader
            eyebrow="Curated Collection"
            title="Featured Art Gallery"
            description="Selected paintings, sculptures, drawings, and cultural works by Spectrum artists."
            align="left"
            className="mb-0"
          />

          <Link
            href="/gallery"
            className="inline-flex items-center gap-2 text-sm font-semibold text-primary hover:text-primary-hover border-b border-primary/40 pb-1 transition-colors w-fit shrink-0"
          >
            <span>Explore Full Gallery</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {total === 0 ? (
          <div className="rounded-2xl border border-accent bg-secondary py-14 px-6 text-center max-w-xl mx-auto">
            <p className="font-heading text-xl font-semibold text-charcoal">
              Featured Artworks Coming Soon
            </p>
            <p className="text-sm text-charcoal-muted mt-2">
              Browse our full collection in the visual gallery.
            </p>
          </div>
        ) : !shouldSlide ? (
          <div className="max-w-sm mx-auto">
            <ArtworkCard
              artwork={featuredWorks[0]}
              onSelect={() => handleSelectArtwork(featuredWorks[0])}
            />
          </div>
        ) : (
          <div
            role="region"
            aria-roledescription="carousel"
            aria-label="Featured Art Gallery Carousel"
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
            onFocusCapture={() => setIsFocusWithin(true)}
            onBlurCapture={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                setIsFocusWithin(false);
              }
            }}
            onKeyDown={(e) => {
              if (e.key === "ArrowLeft") {
                e.preventDefault();
                goToPrev();
              } else if (e.key === "ArrowRight") {
                e.preventDefault();
                goToNext();
              }
            }}
            className="relative"
          >
            <button
              type="button"
              onClick={goToPrev}
              aria-label="Previous featured artwork"
              className="hidden md:flex absolute left-0 lg:-left-3 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-white border border-accent text-charcoal shadow-sm hover:bg-primary hover:text-white hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-colors items-center justify-center"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={goToNext}
              aria-label="Next featured artwork"
              className="hidden md:flex absolute right-0 lg:-right-3 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-white border border-accent text-charcoal shadow-sm hover:bg-primary hover:text-white hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-colors items-center justify-center"
            >
              <ChevronRight className="w-5 h-5" />
            </button>

            <div
              className={`overflow-hidden py-2 -mx-2.5 sm:-mx-3 touch-pan-y select-none ${perViewClasses}`}
              onTouchStart={handleTouchStart}
              onTouchMove={handleTouchMove}
              onTouchEnd={handleTouchEnd}
              onTouchCancel={handleTouchEnd}
              aria-live={isUserPaused ? "polite" : "off"}
            >
              <div
                ref={trackRef}
                onTransitionEnd={handleTransitionEnd}
                className={`flex items-stretch will-change-transform ${
                  isTransitioning
                    ? "transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
                    : "transition-none"
                }`}
                style={{
                  transform: `translate3d(calc(-${trackIndex} * (100% / var(--per-view)) + ${dragOffset}px), 0, 0)`,
                }}
              >
                {extendedItems.map((artwork, idx) => (
                  <div
                    key={`${artwork.id}-${idx}`}
                    className="shrink-0 px-2.5 sm:px-3 flex"
                    style={{ width: "calc(100% / var(--per-view))" }}
                  >
                    <ArtworkCard
                      artwork={artwork}
                      onSelect={() => handleSelectArtwork(artwork)}
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={goToPrev}
                aria-label="Previous featured artwork"
                className="flex md:hidden w-9 h-9 rounded-full bg-secondary border border-accent text-charcoal hover:bg-primary hover:text-white items-center justify-center transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <div
                className="flex items-center justify-center gap-1"
                role="tablist"
                aria-label="Featured artwork slides"
              >
                {featuredWorks.map((artwork, idx) => {
                  const isActive = idx === activeRealIndex;
                  return (
                    <button
                      key={artwork.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      aria-label={`View ${artwork.title}`}
                      onClick={() => goToSlide(idx)}
                      className="p-1.5 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    >
                      <span
                        className={`block h-1.5 rounded-full transition-all duration-300 ${
                          isActive ? "w-6 bg-primary" : "w-1.5 bg-accent-dark"
                        }`}
                      />
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={goToNext}
                aria-label="Next featured artwork"
                className="flex md:hidden w-9 h-9 rounded-full bg-secondary border border-accent text-charcoal hover:bg-primary hover:text-white items-center justify-center transition-colors"
              >
                <ChevronRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => setIsUserPaused((prev) => !prev)}
                aria-label={
                  isUserPaused
                    ? "Resume automatic gallery slider"
                    : "Pause automatic gallery slider"
                }
                aria-pressed={isUserPaused}
                className="w-8 h-8 rounded-full bg-secondary border border-accent text-charcoal-muted hover:text-primary flex items-center justify-center transition-colors"
              >
                {isUserPaused ? (
                  <Play className="w-3.5 h-3.5 ml-0.5" />
                ) : (
                  <Pause className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
          </div>
        )}
      </div>

      <Lightbox
        artwork={activeArtwork}
        onClose={() => setActiveArtwork(null)}
        onNext={() => {
          if (lightboxIndex < featuredWorks.length - 1) {
            setActiveArtwork(featuredWorks[lightboxIndex + 1]);
          }
        }}
        onPrev={() => {
          if (lightboxIndex > 0) {
            setActiveArtwork(featuredWorks[lightboxIndex - 1]);
          }
        }}
        hasNext={lightboxIndex < featuredWorks.length - 1}
        hasPrev={lightboxIndex > 0}
      />
    </section>
  );
}
