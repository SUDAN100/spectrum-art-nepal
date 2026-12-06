"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, MapPin } from "lucide-react";
import { InitialsAvatar } from "@/components/ui/InitialsAvatar";

export interface PortraitProfileCardProps {
  name: string;
  role: string;
  roleIcon?: React.ReactNode;
  subtitle?: string;
  bio?: string;
  location?: string;
  image?: string;
  href?: string;
  linkLabel?: string;
  footerLabel?: string;
  surface?: "white" | "cream";
  onLinkClick?: (e: React.MouseEvent) => void;
}

export function PortraitProfileCard({
  name,
  role,
  roleIcon,
  subtitle,
  bio,
  location,
  image,
  href,
  linkLabel = "View Profile",
  footerLabel,
  surface = "cream",
  onLinkClick,
}: PortraitProfileCardProps) {
  const [imgError, setImgError] = useState(false);
  const validImage = image?.trim();
  const bgClass = surface === "white" ? "bg-white" : "bg-secondary";

  return (
    <article
      className={`w-full h-full group flex flex-col ${bgClass} rounded-2xl overflow-hidden border border-accent shadow-card hover:shadow-art transition-all duration-300 hover:-translate-y-1`}
    >
      {/* Consistent 4:5 Portrait Frame */}
      <div className="relative aspect-[4/5] bg-secondary overflow-hidden">
        {validImage && !imgError ? (
          <Image
            src={validImage}
            alt={name ? `Portrait of ${name}` : "Member portrait"}
            fill
            loading="lazy"
            onError={() => setImgError(true)}
            className="object-cover object-[center_20%] transition-transform duration-700 ease-out group-hover:scale-105"
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-secondary">
            <InitialsAvatar
              name={name || "Member"}
              size="xl"
              className="group-hover:scale-105 transition-transform duration-300"
            />
          </div>
        )}

        <div className="absolute inset-0 bg-gradient-to-t from-charcoal/70 via-transparent to-transparent opacity-55 group-hover:opacity-75 transition-opacity" />

        {location?.trim() && (
          <div className="absolute bottom-3 left-4 right-4 text-white">
            <div className="flex items-center gap-1.5 text-xs text-secondary">
              <MapPin className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{location}</span>
            </div>
          </div>
        )}
      </div>

      {/* Card Body */}
      <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between space-y-4">
        <div>
          <h3 className="text-xl sm:text-2xl font-heading font-semibold text-charcoal group-hover:text-primary transition-colors leading-snug">
            {name}
          </h3>

          {role && (
            <div className="flex items-center gap-1.5 text-xs font-semibold text-primary mt-1.5">
              {roleIcon}
              <span className="line-clamp-1">{role}</span>
            </div>
          )}

          {subtitle && (
            <p className="text-xs text-charcoal-muted mt-1">{subtitle}</p>
          )}

          {bio?.trim() && (
            <p className="text-xs sm:text-[13px] text-charcoal-muted leading-relaxed font-sans mt-3 line-clamp-3">
              {bio}
            </p>
          )}
        </div>

        {(href || footerLabel) && (
          <div className="pt-3.5 border-t border-accent/80 flex items-center justify-between">
            {href ? (
              <Link
                href={href}
                onClick={onLinkClick}
                draggable={false}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:text-primary-hover group/link"
              >
                <span>{linkLabel}</span>
                <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover/link:translate-x-0.5" />
              </Link>
            ) : (
              <span className="text-[11px] uppercase tracking-widest text-charcoal-muted font-medium">
                {footerLabel}
              </span>
            )}
          </div>
        )}
      </div>
    </article>
  );
}
