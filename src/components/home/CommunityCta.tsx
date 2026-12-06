import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

export function CommunityCta() {
  return (
    <section className="py-16 sm:py-20 lg:py-24 bg-charcoal text-white">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-6">
        <span className="inline-block text-[11px] font-semibold tracking-[0.22em] uppercase text-accent">
          Creative Community
        </span>

        <h2 className="text-3xl sm:text-4xl lg:text-5xl font-heading font-semibold text-white tracking-tight leading-tight">
          Connect With Spectrum Art Association
        </h2>

        <p className="text-base sm:text-lg text-accent/90 max-w-2xl mx-auto leading-relaxed font-sans">
          Join artists, curators, and art lovers across Nepal in building exhibitions, workshops, and shared cultural programs.
        </p>

        <div className="pt-3 flex flex-col sm:flex-row items-center justify-center gap-3.5">
          <Link
            href="/contact"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-full bg-primary text-white text-sm font-medium tracking-wide hover:bg-primary-hover transition-colors"
          >
            <span>Contact Us</span>
            <ArrowRight className="w-4 h-4" />
          </Link>

          <Link
            href="/artists"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-full bg-white/10 text-white hover:bg-white/15 border border-white/20 text-sm font-medium tracking-wide transition-colors"
          >
            <span>Meet Our Members</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
