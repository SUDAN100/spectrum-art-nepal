"use client";

import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import type React from "react";

interface UseInfiniteCarouselOptions<T> {
  items: T[];
  intervalMs?: number;
  swipeThresholdPx?: number;
  maxVisibleDesktop?: number;
  pauseExternal?: boolean;
}

export function useInfiniteCarousel<T>({
  items,
  intervalMs = 3500,
  swipeThresholdPx = 45,
  maxVisibleDesktop = 4,
  pauseExternal = false,
}: UseInfiniteCarouselOptions<T>) {
  const total = items.length;
  const shouldSlide = total > 1;
  const cloneCount = useMemo(
    () => (shouldSlide ? Math.min(maxVisibleDesktop, total) : 0),
    [shouldSlide, maxVisibleDesktop, total]
  );

  const extendedItems = useMemo(() => {
    if (!shouldSlide) return items;
    return [
      ...items.slice(-cloneCount),
      ...items,
      ...items.slice(0, cloneCount),
    ];
  }, [items, cloneCount, shouldSlide]);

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

  // Reset cleanly if item count changes
  useEffect(() => {
    setIsTransitioning(false);
    setTrackIndex(cloneCount);
  }, [cloneCount, total]);

  // Restore CSS transitions after a silent loop-reset snap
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

  // Respect user reduced-motion OS setting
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

  // Fallback normalization if transitionend is skipped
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

  const isAutoplayPaused =
    !shouldSlide ||
    isHovered ||
    isFocusWithin ||
    isUserPaused ||
    isTouching ||
    isTabHidden ||
    prefersReducedMotion ||
    pauseExternal;

  useEffect(() => {
    if (isAutoplayPaused) return;
    const timer = window.setInterval(() => {
      goToNext();
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [isAutoplayPaused, intervalMs, goToNext]);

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

      if (finalOffset < -swipeThresholdPx) {
        goToNext();
      } else if (finalOffset > swipeThresholdPx) {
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

  const perViewClasses =
    total <= 1
      ? "[--per-view:1]"
      : total === 2
      ? "[--per-view:1] sm:[--per-view:2]"
      : total === 3
      ? "[--per-view:1] sm:[--per-view:2] lg:[--per-view:3]"
      : "[--per-view:1] sm:[--per-view:2] lg:[--per-view:3] xl:[--per-view:4]";

  return {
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
  };
}
