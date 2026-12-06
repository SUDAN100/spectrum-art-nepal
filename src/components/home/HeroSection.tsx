import React from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { organizationInfo } from "@/data/organization";

export function HeroSection() {
  return (
    <section className="bg-secondary border-b border-accent py-14 sm:py-20 lg:py-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
          {/* Editorial Text Column */}
          <div className="lg:col-span-6 space-y-6 text-center lg:text-left">
            <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-white border border-accent text-xs font-medium text-charcoal">
              <span className="w-2 h-2 rounded-full bg-primary" />
              <span className="text-primary font-semibold uppercase tracking-wider text-[11px]">
                Estd. {organizationInfo.establishedBS}
              </span>
              <span className="text-charcoal-muted">•</span>
              <span className="text-charcoal-muted">Kathmandu, Nepal</span>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-heading font-semibold text-charcoal tracking-tight leading-[1.08]">
              Where Art Meets{" "}
              <span className="text-primary">Expression.</span>
            </h1>

            <p className="text-base sm:text-lg text-charcoal-muted leading-relaxed font-sans max-w-xl mx-auto lg:mx-0">
              Celebrating Nepali art, connecting creative minds, and exploring the power of artistic expression.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3.5 pt-2">
              <Link
                href="/about"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-full bg-primary text-white text-sm font-medium tracking-wide hover:bg-primary-hover transition-colors"
              >
                <span>Explore Our Journey</span>
                <ArrowRight className="w-4 h-4" />
              </Link>

              <Link
                href="/gallery"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-full bg-white text-charcoal border border-accent hover:border-primary hover:text-primary text-sm font-medium tracking-wide transition-colors"
              >
                <span>Explore Gallery</span>
              </Link>
            </div>

            <div className="pt-6 border-t border-accent grid grid-cols-3 gap-4 text-center lg:text-left max-w-lg mx-auto lg:mx-0">
              <div>
                <p className="text-xl sm:text-2xl font-heading font-semibold text-charcoal">
                  2060 B.S.
                </p>
                <p className="text-xs text-charcoal-muted mt-0.5">
                  Founded in Nepal
                </p>
              </div>
              <div>
                <p className="text-xl sm:text-2xl font-heading font-semibold text-charcoal">
                  Nationwide
                </p>
                <p className="text-xs text-charcoal-muted mt-0.5">
                  District Programs
                </p>
              </div>
              <div>
                <p className="text-xl sm:text-2xl font-heading font-semibold text-charcoal">
                  DAO Regd.
                </p>
                <p className="text-xs text-charcoal-muted mt-0.5">
                  Kathmandu
                </p>
              </div>
            </div>
          </div>

          {/* Artwork Visual Column */}
          <div className="lg:col-span-6">
            <div className="relative aspect-[4/3] sm:aspect-[5/4] w-full rounded-2xl overflow-hidden border border-accent bg-white shadow-card">
              <Image
                src="https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?auto=format&fit=crop&w=1200&q=85"
                alt="Featured painting from Spectrum Art Association"
                fill
                className="object-cover"
                priority
                sizes="(max-width: 1024px) 100vw, 50vw"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
