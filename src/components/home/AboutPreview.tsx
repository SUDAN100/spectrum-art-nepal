import React from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight } from "lucide-react";

export function AboutPreview() {
  return (
    <section className="py-16 sm:py-20 lg:py-24 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-center">
          {/* Gallery Photograph */}
          <div className="lg:col-span-5 order-2 lg:order-1">
            <div className="relative aspect-[4/5] rounded-2xl overflow-hidden border border-accent bg-secondary">
              <Image
                src="/assets/aistudio/WhatsApp_Image_2026-12-22_at_6.21.44_PM__5__83e89ee7.jpeg"
                alt="Timeless Brick & Smile — original Nepali painting from Spectrum Art Association"
                fill
                loading="lazy"
                className="object-cover object-top"
                sizes="(max-width: 1024px) 100vw, 42vw"
              />
            </div>
          </div>

          {/* Concise Editorial Introduction */}
          <div className="lg:col-span-7 order-1 lg:order-2 space-y-5">
            <div className="flex items-center gap-2.5">
              <span className="w-5 h-[1.5px] bg-primary inline-block" />
              <span className="text-[11px] uppercase font-semibold tracking-[0.22em] text-primary">
                About Spectrum
              </span>
            </div>

            <h2 className="text-3xl sm:text-4xl font-heading font-semibold text-charcoal tracking-tight leading-tight">
              Supporting Nepali Artists Since 2060 B.S.
            </h2>

            <p className="text-base sm:text-lg text-charcoal leading-relaxed font-sans">
              Registered with the District Administration Office, Kathmandu, Spectrum Art Association promotes Nepali art and supports creative voices across the country.
            </p>

            <p className="text-base text-charcoal-muted leading-relaxed font-sans">
              Art is not limited to a canvas or a particular medium. It connects people, cultures, emotions, and ideas.
            </p>

            <div className="pt-2">
              <Link
                href="/about"
                className="inline-flex items-center gap-2 text-sm font-semibold text-primary hover:text-primary-hover border-b border-primary/40 pb-1 transition-colors"
              >
                <span>Read Our Story</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
