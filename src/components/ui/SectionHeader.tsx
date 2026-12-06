import React from "react";

interface SectionHeaderProps {
  eyebrow?: string;
  title: string;
  description?: string;
  align?: "left" | "center";
  className?: string;
}

export function SectionHeader({
  eyebrow,
  title,
  description,
  align = "center",
  className = "",
}: SectionHeaderProps) {
  const isCenter = align === "center";

  return (
    <div
      className={`space-y-3 mb-10 sm:mb-12 ${
        isCenter ? "text-center mx-auto max-w-2xl" : "max-w-2xl"
      } ${className}`}
    >
      {eyebrow && (
        <div
          className={`flex items-center gap-2.5 ${
            isCenter ? "justify-center" : ""
          }`}
        >
          <span className="w-5 h-[1.5px] bg-primary inline-block" />
          <span className="text-[11px] uppercase font-semibold tracking-[0.22em] text-primary">
            {eyebrow}
          </span>
        </div>
      )}

      <h2 className="text-3xl sm:text-4xl font-heading font-semibold text-charcoal tracking-tight leading-tight">
        {title}
      </h2>

      {description && (
        <p
          className={`text-base sm:text-[17px] text-charcoal-muted leading-relaxed font-sans ${
            isCenter ? "mx-auto" : ""
          }`}
        >
          {description}
        </p>
      )}
    </div>
  );
}
