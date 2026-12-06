import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { organizationInfo } from "@/data/organization";

export const metadata: Metadata = {
  title: "About Us | Spectrum Art Association",
  description:
    "Learn about Spectrum Art Association, established in 2060 B.S. and registered with the District Administration Office, Kathmandu.",
  alternates: {
    canonical: "/about",
  },
};

export default function AboutPage() {
  return (
    <div className="bg-white">
      <PageHeader
        breadcrumbs={[{ label: "About" }]}
        eyebrow={`Estd. ${organizationInfo.establishedBS} • DAO Kathmandu`}
        title="About Spectrum Art Association"
        description="Promoting Nepali art, supporting visual artists, and connecting communities through creative expression."
      />

      {/* About & Our History */}
      <section className="py-16 sm:py-20 lg:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-center">
            <div className="lg:col-span-6 space-y-6">
              <SectionHeader
                eyebrow="Our History"
                title="Over Two Decades of Nepali Art"
                align="left"
                className="mb-4"
              />

              <div className="space-y-4 text-base text-charcoal-muted leading-relaxed font-sans">
                <p className="text-charcoal font-medium">
                  {organizationInfo.detailedBackground[0]}
                </p>
                <p>{organizationInfo.detailedBackground[1]}</p>
                <p>{organizationInfo.detailedBackground[2]}</p>
                <p>{organizationInfo.detailedBackground[3]}</p>
              </div>

              <div className="pt-3 flex flex-wrap gap-3.5">
                <Link
                  href="/committee"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-primary text-white text-sm font-medium hover:bg-primary-hover transition-colors"
                >
                  <span>Meet the Committee</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  href="/gallery"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-secondary text-charcoal border border-accent hover:border-primary text-sm font-medium transition-colors"
                >
                  <span>View Gallery</span>
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6 space-y-5">
              <div className="relative aspect-[4/3] rounded-2xl overflow-hidden border border-accent bg-secondary">
                <Image
                  src="https://images.unsplash.com/photo-1531243269054-5ebf6f34081e?auto=format&fit=crop&w=1200&q=80"
                  alt="Spectrum Art Association exhibition in Kathmandu"
                  fill
                  className="object-cover"
                  priority
                  sizes="(max-width: 1024px) 100vw, 50vw"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="p-5 rounded-2xl bg-secondary border border-accent">
                  <p className="text-[11px] uppercase tracking-wider text-primary font-semibold">
                    Established
                  </p>
                  <p className="text-2xl font-heading font-semibold text-charcoal mt-1">
                    {organizationInfo.establishedBS}
                  </p>
                  <p className="text-xs text-charcoal-muted mt-0.5">
                    {organizationInfo.establishedAD}
                  </p>
                </div>

                <div className="p-5 rounded-2xl bg-secondary border border-accent">
                  <p className="text-[11px] uppercase tracking-wider text-primary font-semibold">
                    Registration
                  </p>
                  <p className="text-2xl font-heading font-semibold text-charcoal mt-1">
                    DAO Kathmandu
                  </p>
                  <p className="text-xs text-charcoal-muted mt-0.5">
                    District Administration Office
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Vision, Mission & Core Objectives */}
      <section
        className="py-16 sm:py-20 lg:py-24 bg-secondary border-y border-accent"
        id="vision"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <SectionHeader
            eyebrow="Purpose & Direction"
            title="Vision, Mission & Objectives"
            description="Guiding principles behind our exhibitions, workshops, and community programs."
          />

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Vision */}
            <div className="bg-white p-8 rounded-2xl border border-accent space-y-6">
              <div>
                <span className="text-[11px] uppercase tracking-[0.2em] text-primary font-semibold">
                  Vision
                </span>
                <h3 className="text-2xl font-heading font-semibold text-charcoal mt-2">
                  Cultivating a Thriving Art Ecosystem
                </h3>
              </div>

              <ul className="space-y-4">
                {organizationInfo.visionPoints.map((point, index) => (
                  <li key={index} className="flex items-start gap-3.5">
                    <span className="w-6 h-6 rounded-full bg-secondary border border-accent flex items-center justify-center text-xs font-semibold text-primary shrink-0 mt-0.5">
                      {index + 1}
                    </span>
                    <div>
                      <h4 className="text-sm font-heading font-semibold text-charcoal">
                        {point.title}
                      </h4>
                      <p className="text-sm text-charcoal-muted mt-0.5 leading-relaxed">
                        {point.description}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            {/* Mission & Core Objectives */}
            <div className="bg-white p-8 rounded-2xl border border-accent space-y-6 flex flex-col justify-between">
              <div className="space-y-4">
                <span className="text-[11px] uppercase tracking-[0.2em] text-primary font-semibold">
                  Our Mission
                </span>
                <h3 className="text-2xl font-heading font-semibold text-charcoal">
                  Empowering Artists &amp; Inspiring Society
                </h3>
                <p className="text-base text-charcoal leading-relaxed font-sans">
                  {organizationInfo.mission}
                </p>

                <div className="pt-4 border-t border-accent">
                  <h4 className="text-xs uppercase tracking-[0.18em] text-primary font-semibold mb-3.5">
                    Core Objectives
                  </h4>
                  <ul className="space-y-3">
                    {organizationInfo.objectives.map((obj, i) => (
                      <li
                        key={i}
                        className="flex items-start gap-2.5 text-sm text-charcoal-muted leading-relaxed"
                      >
                        <CheckCircle2 className="w-4 h-4 text-primary shrink-0 mt-1" />
                        <span>{obj}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Our Artistic Philosophy */}
      <section className="py-16 sm:py-20 lg:py-24 bg-white" id="philosophy">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-5">
          <span className="text-[11px] uppercase tracking-[0.22em] text-primary font-semibold">
            Our Artistic Philosophy
          </span>

          <blockquote className="text-2xl sm:text-3xl lg:text-4xl font-heading font-semibold text-charcoal leading-snug">
            &ldquo;Art is not limited to a canvas or a particular medium. It connects people, cultures, emotions, and ideas.&rdquo;
          </blockquote>

          <p className="text-base text-charcoal-muted max-w-2xl mx-auto leading-relaxed">
            {organizationInfo.artisticPhilosophy}
          </p>

          <div className="pt-4">
            <Link
              href="/contact"
              className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-primary text-white text-sm font-medium hover:bg-primary-hover transition-colors"
            >
              <span>Get in Touch</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
