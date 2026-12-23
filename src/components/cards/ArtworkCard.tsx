"use client";

import React, { useState } from "react";
import Image from "next/image";
import { ArrowRight, Eye, ImageOff } from "lucide-react";
import { Artwork } from "@/types";

interface ArtworkCardProps {
  artwork: Artwork;
  onSelect: () => void;
  showDescription?: boolean;
}

export function ArtworkCard({
  artwork,
  onSelect,
  showDescription = false,
}: ArtworkCardProps) {
  const [imgError, setImgError] = useState(false);
  const validImage = artwork.image?.trim();
  const altText =
    artwork.alt?.trim() ||
    `${artwork.title}${artwork.artistName ? ` by ${artwork.artistName}` : ""}${
      artwork.category ? ` — ${artwork.category}` : ""
    }`;

  return (
    <article className="w-full h-full flex flex-col bg-white rounded-2xl overflow-hidden border border-accent shadow-card hover:shadow-art transition-all duration-300 hover:-translate-y-1 group">
      <button
        type="button"
        onClick={onSelect}
        aria-label={`View artwork ${artwork.title}`}
        className="relative aspect-[4/3] w-full bg-secondary overflow-hidden p-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary"
      >
        {validImage && !imgError ? (
          <div className="relative w-full h-full">
            <Image
              src={validImage}
              alt={altText}
              fill
              loading="lazy"
              onError={() => setImgError(true)}
              className="object-contain drop-shadow-sm transition-transform duration-700 ease-out group-hover:scale-[1.03]"
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, (max-width: 1280px) 33vw, 25vw"
            />
          </div>
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-secondary text-charcoal-muted">
            <ImageOff className="w-8 h-8 mb-2 text-primary/40" />
            <span className="font-heading text-sm font-medium text-charcoal">
              {artwork.title}
            </span>
          </div>
        )}

        <div className="absolute inset-0 bg-gradient-to-t from-charcoal/70 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

        <span
          aria-hidden="true"
          className="absolute top-3.5 right-3.5 w-9 h-9 rounded-full bg-white/95 text-primary flex items-center justify-center shadow-sm opacity-0 group-hover:opacity-100 transition-opacity duration-300"
        >
          <Eye className="w-4 h-4" />
        </span>
      </button>

      <div className="p-5 flex-1 flex flex-col justify-between border-t border-accent/70">
        <div>
          {artwork.category && (
            <span className="inline-block text-[10px] font-semibold uppercase tracking-wider text-primary bg-primary-50 px-2.5 py-0.5 rounded-full">
              {artwork.category}
            </span>
          )}

          <h3 className="font-heading font-semibold text-charcoal text-lg leading-snug mt-2 group-hover:text-primary transition-colors line-clamp-1">
            {artwork.title}
          </h3>

          {artwork.artistName && (
            <p className="text-xs sm:text-sm text-charcoal-muted font-sans mt-1 line-clamp-1">
              {artwork.artistName}
            </p>
          )}

          {artwork.medium && (
            <p className="text-[11px] text-charcoal-muted font-sans mt-1 line-clamp-1">
              {artwork.medium}
            </p>
          )}

          {showDescription && artwork.description && (
            <p className="text-xs text-charcoal-muted leading-relaxed font-sans mt-2.5 line-clamp-2">
              {artwork.description}
            </p>
          )}
        </div>

        <div className="mt-4 pt-3 border-t border-accent/70">
          <button
            type="button"
            onClick={onSelect}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:text-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded group/btn"
          >
            <span>View Artwork</span>
            <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover/btn:translate-x-0.5" />
          </button>
        </div>
      </div>
    </article>
  );
}
