import React from "react";
import Link from "next/link";
import Image from "next/image";

interface LogoProps {
  variant?: "light" | "dark" | "mark-only";
  className?: string;
  size?: "sm" | "md" | "lg";
}

export function Logo({ variant = "light", className = "", size = "md" }: LogoProps) {
  // Sizing preserving 1024:271 aspect ratio (~3.78:1)
  const sizeConfig = {
    sm: { width: 144, height: 38, className: "h-9 w-auto" },
    md: { width: 174, height: 46, className: "h-11 sm:h-12 w-auto" },
    lg: { width: 219, height: 58, className: "h-14 w-auto" },
  }[size];

  const isDark = variant === "dark";

  if (variant === "mark-only") {
    return (
      <Link
        href="/"
        className={`inline-block transition-transform duration-300 hover:scale-105 ${className}`}
        aria-label="Spectrum Art Association Home"
      >
        <Image
          src="/images/spectrum-icon.png"
          alt="Spectrum Art Association Emblem"
          width={48}
          height={48}
          className="h-10 w-10 object-contain"
          priority
        />
      </Link>
    );
  }

  return (
    <Link
      href="/"
      className={`group inline-flex items-center transition-all duration-300 hover:opacity-95 ${className}`}
      aria-label="Spectrum Art Association - Celebrating Art, Culture & Creative Expression"
    >
      {isDark ? (
        <div className="bg-white/95 hover:bg-white px-3.5 py-1.5 rounded-xl border border-accent/40 shadow-sm transition-all duration-300 group-hover:shadow-md">
          <Image
            src="/images/spectrum-logo.jpg"
            alt="Spectrum Art Association Logo"
            width={sizeConfig.width}
            height={sizeConfig.height}
            className={`${sizeConfig.className} object-contain mix-blend-multiply transition-transform duration-300 group-hover:scale-[1.02]`}
            priority
          />
        </div>
      ) : (
        <div className="relative py-0.5">
          <Image
            src="/images/spectrum-logo.jpg"
            alt="Spectrum Art Association Logo"
            width={sizeConfig.width}
            height={sizeConfig.height}
            className={`${sizeConfig.className} object-contain mix-blend-multiply transition-transform duration-300 group-hover:scale-[1.02]`}
            priority
          />
        </div>
      )}
    </Link>
  );
}
