"use client";

import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Palette,
  Pause,
  Play,
} from "lucide-react";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { InitialsAvatar } from "@/components/ui/InitialsAvatar";
import { artistsData } from "@/data/artists";
import { Artist } from "@/types";

const AUTO_SLIDE_INTERVAL_MS = 3500;
const SWIPE_THRESHOLD_PX = 45;

function ArtistPortrait({ name, image }: { name: string; image?: string }) {
  const [hasError, setHasError] = useState(false);
  const validImage = image?.trim();

  return (
    <div className="relative w-28 h-28 sm:w-32 sm:h-32 mx-auto rounded-full p-1.5 bg-white ring-1 ring-accent/80 group-hover:ring-primary/60 shadow-sm transition-all duration-300 shrink-0">
      <div className="relative w-full h-full rounded-full overflow-hidden bg-secondary">
        {validImage && !hasError ? (
          <Image
            src={validImage}
            alt={name ? `Portrait of ${name}` : "Artist member portrait"}
            fill
            loading="lazy"
            onError={() => setHasError(true)}
            className="object-cover object-[center_20%] transition-transform duration-700 ease-out group-hover:scale-105"
            sizes="128px"
          />
        ) : (
          <InitialsAvatar
            name={name || "Artist Member"}
            size="xl"
            className="!w-full !h-full !border-0"
          />
        )}
      </div>
    </div>
  );
}

function ArtistProfileCard({
  artist,
  onLinkClick,
}: {
  artist: Artist;
  onLinkClick: (e: React.MouseEvent) => void;
}) {
  const displayName = artist.name?.trim() || "Spectrum Member Artist";
  const displayDiscipline = artist.discipline?.trim() || "Visual Art";
  const displayBio =
    artist.bio?.trim() || "Member artist of Spectrum Art Association.";
  const displayLocation = artist.location?.trim();

  return (
    <article className="w-full h-full flex flex-col bg-[#FAF8F5] rounded-2xl border border-charcoal-border/40 p-6 sm:p-7 shadow-card hover:shadow-art-hover hover:-translate-y-1.5 hover:border-primary/35 transition-all duration-300 group relative overflow-hidden">
      {/* Subtle gallery top highlight bar on hover */}
      <div
        aria-hidden="true"
        className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-primary/20 via-primary to-primary/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300"
      />

      {/* Circular Artist Portrait */}
      <div className="mb-5">
        <ArtistPortrait name={displayName} image={artist.image} />
      </div>

      {/* Artist Details */}
      <div className="flex-1 flex flex-col text-center">
        <h3 className="text-xl sm:text-[22px] font-serif font-bold text-charcoal group-hover:text-primary transition-colors duration-200 leading-snug">
          {displayName}
        </h3>

        <div className="mt-2 inline-flex items-center justify-center gap-1.5 px-3 py-1 rounded-full bg-white border border-accent/60 text-[11px] font-semibold uppercase tracking-wider text-primary mx-auto max-w-full">
          <Palette className="w-3 h-3 shrink-0" />
          <span className="truncate">{displayDiscipline}</span>
        </div>

        {displayLocation && (
          <div className="mt-2 flex items-center justify-center gap-1 text-[11px] text-charcoal-subtle">
            <MapPin className="w-3 h-3 shrink-0 text-primary/60" />
            <span className="truncate">{displayLocation}</span>
          </div>
        )}

        <p className="mt-3.5 text-xs sm:text-[13px] text-charcoal-muted leading-relaxed font-sans line-clamp-3">
          {displayBio}
        </p>

        {/* Action Button pinned to bottom for equal card heights */}
        <div className="mt-auto pt-5">
          <Link
            href={`/artists/${artist.slug}`}
            onClick={onLinkClick}
            draggable={false}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-primary text-white text-xs sm:text-sm font-semibold tracking-wide shadow-sm hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 transition-all duration-200 group/btn"
          >
            <span>View Profile</span>
            <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover/btn:translate-x-0.5" />
          </Link>
        </div>
      </div>
    </article>
  );
}

export function ArtistPreview({ artists = artistsData }: { artists?: Artist[] }) {
  const total = artists.length;
  const shouldSlide = total > 1;
  const cloneCount = useMemo(() => (shouldSlide ? Math.min(4, total) : 0), [shouldSlide, total]);

  const extendedArtists = useMemo(() => {
    if (!shouldSlide) return artists;
    return [
      ...artists.slice(-cloneCount),
      ...artists,
      ...artists.slice(0, cloneCount),
    ];
  }, [artists, cloneCount, shouldSlide]);

  const [trackIndex, setTrackIndex] = useState<number>(cloneCount);
  const [isTransitioning, setIsTransitioning] = useState<boolean>(true);
  const [isHovered, setIsHovered] = useState<boolean>(false);
  const [isFocusWithin, setIsFocusWithin] = useState<boolean>(false);
  const [isUserPaused, setIsUserPaused] = useState<boolean>(false);
  const [isTabHidden, setIsTabHidden] = useState<boolean>(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState<boolean>(false);
  const [isTouching, setIsTouching] = useState<boolean>(false);
  const [dragOffset, setDragOffset] = useState<number>(0);

  const trackRef = useRef<HTMLDivElement | null>(null);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const swipeDirectionRef = useRef<"horizontal" | "vertical" | null>(null);
  const hasDraggedRef = useRef<boolean>(false);

  // Reset trackIndex cleanly if artist list length changes
  useEffect(() => {
    setIsTransitioning(false);
    setTrackIndex(cloneCount);
  }, [cloneCount, total]);

  // Re-enable CSS transition after a silent loop-reset snap
  useEffect(() => {
    if (!isTransitioning && !isTouching) {
      let frame2: number;
      const frame1 = requestAnimationFrame(() => {
        frame2 = requestAnimationFrame(() => {
          setIsTransitioning(true);
        });
      });
      return () => {
        cancelAnimationFrame(frame1);
        if (frame2) cancelAnimationFrame(frame2);
      };
    }
  }, [isTransitioning, isTouching]);

  // Respect prefers-reduced-motion
  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    setPrefersReducedMotion(mediaQuery.matches);
    const onChange = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    mediaQuery.addEventListener("change", onChange);
    return () => mediaQuery.removeEventListener("change", onChange);
  }, []);

  // Pause autoplay when browser tab is hidden
  useEffect(() => {
    const handleVisibility = () => {
      setIsTabHidden(document.visibilityState === "hidden");
    };
    document.addEventListener("visibilitychange", handleVisibility);
    return () => document.removeEventListener("visibilitychange", handleVisibility);
  }, []);

  const activeRealIndex = useMemo(() => {
    if (total === 0) return 0;
    return (((trackIndex - cloneCount) % total) + total) % total;
  }, [trackIndex, cloneCount, total]);

  const goToNext = useCallback(() => {
    if (!shouldSlide) return;

    if (trackIndex >= cloneCount + total) {
      const normalized = trackIndex - total;
      setIsTransitioning(false);
      setTrackIndex(normalized);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setIsTransitioning(true);
          setTrackIndex(normalized + 1);
        });
      });
      return;
    }

    setIsTransitioning(true);
    setTrackIndex((prev) => prev + 1);
  }, [shouldSlide, trackIndex, cloneCount, total]);

  const goToPrev = useCallback(() => {
    if (!shouldSlide) return;

    if (trackIndex <= 0) {
      const normalized = trackIndex + total;
      setIsTransitioning(false);
      setTrackIndex(normalized);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setIsTransitioning(true);
          setTrackIndex(normalized - 1);
        });
      });
      return;
    }

    setIsTransitioning(true);
    setTrackIndex((prev) => prev - 1);
  }, [shouldSlide, trackIndex, total]);

  const goToSlide = useCallback(
    (targetRealIndex: number) => {
      if (!shouldSlide) return;

      const targetIndex = cloneCount + targetRealIndex;
      if (trackIndex >= cloneCount + total || trackIndex < cloneCount) {
        const normalized = cloneCount + activeRealIndex;
        setIsTransitioning(false);
        setTrackIndex(normalized);
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            setIsTransitioning(true);
            setTrackIndex(targetIndex);
          });
        });
        return;
      }

      setIsTransitioning(true);
      setTrackIndex(targetIndex);
    },
    [shouldSlide, cloneCount, trackIndex, total, activeRealIndex]
  );

  // Seamless infinite wrap-around when transition reaches cloned edges
  const handleTransitionEnd = (e: React.TransitionEvent<HTMLDivElement>) => {
    if (e.target !== trackRef.current || e.propertyName !== "transform" || !shouldSlide) {
      return;
    }

    if (trackIndex >= cloneCount + total) {
      setIsTransitioning(false);
      setTrackIndex((prev) => prev - total);
    } else if (trackIndex < cloneCount) {
      setIsTransitioning(false);
      setTrackIndex((prev) => prev + total);
    }
  };

  // Fallback normalization if transitionend is skipped (e.g. tab switch mid-slide)
  useEffect(() => {
    if (!shouldSlide || !isTransitioning) return;
    if (trackIndex >= cloneCount + total || trackIndex < cloneCount) {
      const fallback = window.setTimeout(() => {
        setIsTransitioning(false);
        setTrackIndex((prev) =>
          prev >= cloneCount + total
            ? prev - total
            : prev < cloneCount
            ? prev + total
            : prev
        );
      }, 800);
      return () => window.clearTimeout(fallback);
    }
  }, [shouldSlide, isTransitioning, trackIndex, cloneCount, total]);

  // Automatic 3.5-second slider interval
  const isPaused =
    !shouldSlide ||
    isHovered ||
    isFocusWithin ||
    isUserPaused ||
    isTouching ||
    isTabHidden ||
    prefersReducedMotion;

  useEffect(() => {
    if (isPaused) return;
    const timer = window.setInterval(() => {
      goToNext();
    }, AUTO_SLIDE_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [isPaused, goToNext]);

  // Touch / swipe gesture handlers
  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (!shouldSlide || e.touches.length !== 1) return;
    touchStartRef.current = {
      x: e.touches[0].clientX,
      y: e.touches[0].clientY,
    };
    swipeDirectionRef.current = null;
    hasDraggedRef.current = false;
    setIsTouching(true);
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (!shouldSlide || !touchStartRef.current || e.touches.length !== 1) return;

    const dx = e.touches[0].clientX - touchStartRef.current.x;
    const dy = e.touches[0].clientY - touchStartRef.current.y;

    if (!swipeDirectionRef.current) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      swipeDirectionRef.current = Math.abs(dx) > Math.abs(dy) ? "horizontal" : "vertical";
    }

    if (swipeDirectionRef.current === "vertical") return;

    hasDraggedRef.current = true;
    setIsTransitioning(false);
    setDragOffset(dx);
  };

  const handleTouchEnd = () => {
    if (!shouldSlide) return;

    setIsTouching(false);
    if (swipeDirectionRef.current === "horizontal") {
      const finalOffset = dragOffset;
      setDragOffset(0);
      setIsTransitioning(true);

      if (finalOffset < -SWIPE_THRESHOLD_PX) {
        goToNext();
      } else if (finalOffset > SWIPE_THRESHOLD_PX) {
        goToPrev();
      }

      window.setTimeout(() => {
        hasDraggedRef.current = false;
      }, 60);
    } else {
      setDragOffset(0);
    }

    touchStartRef.current = null;
    swipeDirectionRef.current = null;
  };

  const handleCardLinkClick = (e: React.MouseEvent) => {
    if (hasDraggedRef.current) {
      e.preventDefault();
    }
  };

  // Responsive --per-view variable capped by total artist count
  const perViewClasses =
    total <= 1
      ? "[--per-view:1]"
      : total === 2
      ? "[--per-view:1] sm:[--per-view:2]"
      : total === 3
      ? "[--per-view:1] sm:[--per-view:2] lg:[--per-view:3]"
      : "[--per-view:1] sm:[--per-view:2] lg:[--per-view:3] xl:[--per-view:4]";

  return (
    <section className="py-20 lg:py-28 bg-white relative overflow-x-clip">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-10 sm:mb-14">
          <SectionHeader
            eyebrow="Creative Minds"
            title="Artists Member"
            description="Get to know the passionate creators and visual artists driving Nepal's artistic evolution."
            align="left"
            className="mb-0"
          />

          <div className="mt-6 md:mt-0">
            <Link
              href="/artists"
              className="inline-flex items-center gap-2 text-sm font-semibold text-primary hover:text-primary-hover border-b-2 border-primary/40 pb-1 transition-colors"
            >
              <span>View All Artists Member</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>

        {/* Empty State */}
        {total === 0 ? (
          <div className="rounded-2xl border border-charcoal-border/30 bg-[#FAF8F5] py-14 px-6 text-center">
            <p className="font-serif text-xl text-charcoal font-semibold">
              Artist Member Profiles Coming Soon
            </p>
            <p className="text-sm text-charcoal-muted mt-2">
              Member profiles are currently being curated by Spectrum Art Association.
            </p>
          </div>
        ) : !shouldSlide ? (
          <div className="max-w-sm mx-auto">
            <ArtistProfileCard artist={artists[0]} onLinkClick={handleCardLinkClick} />
          </div>
        ) : (
          /* Carousel Region */
          <div
            role="region"
            aria-roledescription="carousel"
            aria-label="Spectrum Art Association Artist Member Profiles"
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
            {/* Floating Side Navigation Arrows (Tablet & Desktop) */}
            <button
              type="button"
              onClick={goToPrev}
              aria-label="Previous artist profile"
              className="hidden md:flex absolute left-0 lg:-left-3 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full bg-white/95 backdrop-blur-sm border border-charcoal-border/60 text-charcoal shadow-md hover:bg-primary hover:text-white hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-all duration-200 items-center justify-center"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={goToNext}
              aria-label="Next artist profile"
              className="hidden md:flex absolute right-0 lg:-right-3 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full bg-white/95 backdrop-blur-sm border border-charcoal-border/60 text-charcoal shadow-md hover:bg-primary hover:text-white hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-all duration-200 items-center justify-center"
            >
              <ChevronRight className="w-5 h-5" />
            </button>

            {/* Slider Viewport */}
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
                {extendedArtists.map((artist, idx) => (
                  <div
                    key={`${artist.id}-${idx}`}
                    className="shrink-0 px-2.5 sm:px-3 flex"
                    style={{ width: "calc(100% / var(--per-view))" }}
                  >
                    <ArtistProfileCard
                      artist={artist}
                      onLinkClick={handleCardLinkClick}
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Bottom Controls: Mobile Arrows + Pagination Dots + Play/Pause */}
            <div className="mt-7 sm:mt-9 flex flex-wrap items-center justify-center gap-3 sm:gap-4">
              {/* Mobile Prev Arrow */}
              <button
                type="button"
                onClick={goToPrev}
                aria-label="Previous artist profile"
                className="flex md:hidden w-9 h-9 rounded-full bg-[#FAF8F5] border border-charcoal-border/60 text-charcoal hover:bg-primary hover:text-white hover:border-primary items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              {/* Pagination Indicators */}
              <div
                className="flex items-center justify-center gap-0.5 sm:gap-1"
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
                      aria-label={`View ${artist.name} (${idx + 1} of ${total})`}
                      onClick={() => goToSlide(idx)}
                      className="p-1.5 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary group/dot"
                    >
                      <span
                        className={`block h-2 rounded-full transition-all duration-300 ${
                          isActive
                            ? "w-6 sm:w-7 bg-primary"
                            : "w-2 bg-charcoal-border group-hover/dot:bg-primary/50"
                        }`}
                      />
                    </button>
                  );
                })}
              </div>

              {/* Mobile Next Arrow */}
              <button
                type="button"
                onClick={goToNext}
                aria-label="Next artist profile"
                className="flex md:hidden w-9 h-9 rounded-full bg-[#FAF8F5] border border-charcoal-border/60 text-charcoal hover:bg-primary hover:text-white hover:border-primary items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <ChevronRight className="w-4 h-4" />
              </button>

              {/* Accessible Pause / Resume Toggle */}
              <button
                type="button"
                onClick={() => setIsUserPaused((prev) => !prev)}
                aria-label={
                  isUserPaused
                    ? "Resume automatic artist slider"
                    : "Pause automatic artist slider"
                }
                aria-pressed={isUserPaused}
                title={isUserPaused ? "Resume auto-slide" : "Pause auto-slide"}
                className="w-8 h-8 rounded-full bg-[#FAF8F5] border border-charcoal-border/50 text-charcoal-muted hover:text-primary hover:border-primary/40 flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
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
