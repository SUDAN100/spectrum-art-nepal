"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Palette,
  Pause,
  Play,
} from "lucide-react";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { PortraitProfileCard } from "@/components/cards/PortraitProfileCard";
import { artistsData } from "@/data/artists";
import { useInfiniteCarousel } from "@/hooks/useInfiniteCarousel";
import { Artist } from "@/types";

export function ArtistPreview({ artists = artistsData }: { artists?: Artist[] }) {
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
    items: artists,
    intervalMs: 3500,
    swipeThresholdPx: 45,
    maxVisibleDesktop: 4,
  });

  const handleCardLinkClick = (e: React.MouseEvent) => {
    if (hasDraggedRef.current) {
      e.preventDefault();
    }
  };

  return (
    <section className="py-16 sm:py-20 lg:py-24 bg-secondary border-y border-accent overflow-x-clip">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-10 sm:mb-12 gap-4">
          <SectionHeader
            eyebrow="Creative Community"
            title="Artists & Members"
            description="Meet the visual artists shaping Nepali art through Spectrum Art Association."
            align="left"
            className="mb-0"
          />

          <Link
            href="/artists"
            className="inline-flex items-center gap-2 text-sm font-semibold text-primary hover:text-primary-hover border-b border-primary/40 pb-1 transition-colors w-fit shrink-0"
          >
            <span>View All Members</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {total === 0 ? (
          <div className="rounded-2xl border border-accent bg-white py-14 px-6 text-center max-w-xl mx-auto">
            <p className="font-heading text-xl font-semibold text-charcoal">
              Member Profiles Coming Soon
            </p>
          </div>
        ) : !shouldSlide ? (
          <div className="max-w-sm mx-auto">
            <PortraitProfileCard
              name={artists[0].name}
              role={artists[0].discipline}
              roleIcon={<Palette className="w-3.5 h-3.5 shrink-0" />}
              bio={artists[0].bio}
              location={artists[0].location}
              image={artists[0].image}
              href={`/artists/${artists[0].slug}`}
              surface="white"
              onLinkClick={handleCardLinkClick}
            />
          </div>
        ) : (
          <div
            role="region"
            aria-roledescription="carousel"
            aria-label="Artists Member Profiles Carousel"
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
              aria-label="Previous artist profile"
              className="hidden md:flex absolute left-0 lg:-left-3 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-white border border-accent text-charcoal shadow-sm hover:bg-primary hover:text-white hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-colors items-center justify-center"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={goToNext}
              aria-label="Next artist profile"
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
                {extendedItems.map((artist, idx) => (
                  <div
                    key={`${artist.id}-${idx}`}
                    className="shrink-0 px-2.5 sm:px-3 flex"
                    style={{ width: "calc(100% / var(--per-view))" }}
                  >
                    <PortraitProfileCard
                      name={artist.name}
                      role={artist.discipline || "Visual Artists"}
                      roleIcon={<Palette className="w-3.5 h-3.5 shrink-0" />}
                      bio={artist.bio}
                      location={artist.location}
                      image={artist.image}
                      href={`/artists/${artist.slug}`}
                      surface="white"
                      onLinkClick={handleCardLinkClick}
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={goToPrev}
                aria-label="Previous artist profile"
                className="flex md:hidden w-9 h-9 rounded-full bg-white border border-accent text-charcoal hover:bg-primary hover:text-white items-center justify-center transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <div
                className="flex items-center justify-center gap-1"
                role="tablist"
                aria-label="Artist profile slides"
              >
                {artists.map((artist, idx) => {
                  const isActive = idx === activeRealIndex;
                  return (
                    <button
                      key={artist.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      aria-label={`View ${artist.name}`}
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
                aria-label="Next artist profile"
                className="flex md:hidden w-9 h-9 rounded-full bg-white border border-accent text-charcoal hover:bg-primary hover:text-white items-center justify-center transition-colors"
              >
                <ChevronRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => setIsUserPaused((prev) => !prev)}
                aria-label={
                  isUserPaused
                    ? "Resume automatic artist slider"
                    : "Pause automatic artist slider"
                }
                aria-pressed={isUserPaused}
                className="w-8 h-8 rounded-full bg-white border border-accent text-charcoal-muted hover:text-primary flex items-center justify-center transition-colors"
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
    </section>
  );
}
