import React from "react";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";

interface BreadcrumbItem {
  label: string;
  href?: string;
}

interface PageHeaderProps {
  breadcrumbs: BreadcrumbItem[];
  eyebrow?: string;
  title: string;
  description?: string;
}

export function PageHeader({
  breadcrumbs,
  eyebrow,
  title,
  description,
}: PageHeaderProps) {
  return (
    <section className="bg-secondary border-b border-accent py-12 sm:py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <Breadcrumbs items={breadcrumbs} />

        <div className="mt-5 max-w-3xl space-y-3">
          {eyebrow && (
            <div className="flex items-center gap-2.5">
              <span className="w-5 h-[1.5px] bg-primary inline-block" />
              <span className="text-[11px] uppercase font-semibold tracking-[0.22em] text-primary">
                {eyebrow}
              </span>
            </div>
          )}

          <h1 className="text-3xl sm:text-5xl font-heading font-semibold text-charcoal tracking-tight leading-[1.12]">
            {title}
          </h1>

          {description && (
            <p className="text-base sm:text-lg text-charcoal-muted font-sans leading-relaxed pt-1">
              {description}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
