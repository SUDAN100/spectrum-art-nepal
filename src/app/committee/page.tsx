import React from "react";
import type { Metadata } from "next";
import { ShieldCheck } from "lucide-react";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { CommitteeProfileCard } from "@/components/committee/CommitteeProfileCard";
import { executiveCommittee, advisors } from "@/data/committee";
import { organizationInfo } from "@/data/organization";

export const metadata: Metadata = {
  title: "Executive Committee & Leadership | Spectrum Art Association",
  description:
    "Meet the official leadership, Executive Committee, and Advisors of Spectrum Art Association, registered with District Administration Office, Kathmandu.",
  alternates: {
    canonical: "/committee",
  },
};

export default function CommitteePage() {
  return (
    <div className="bg-white">
      {/* Header Banner */}
      <section className="bg-secondary/60 border-b border-charcoal-border/20 py-12 lg:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Breadcrumbs
            items={[{ label: "About Us", href: "/about" }, { label: "Executive Committee" }]}
          />

          <div className="mt-4 max-w-3xl">
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-white border border-accent/80 text-xs text-primary font-medium mb-4">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Official Leadership • DAO Kathmandu Registered</span>
            </div>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-serif font-bold text-charcoal tracking-tight leading-tight">
              Executive Committee &amp; Advisors
            </h1>
            <p className="text-lg text-charcoal-muted font-sans mt-4 leading-relaxed">
              Guiding the governance, artistic programs, and community stewardship of Spectrum Art Association since 2060 B.S.
            </p>
          </div>
        </div>
      </section>

      {/* Executive Committee Section */}
      <section className="py-16 lg:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <SectionHeader
            eyebrow="Organizational Governance"
            title="Executive Committee"
            description="The dedicated office bearers and board members leading our artistic missions, exhibitions, and district outreach."
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 sm:gap-8">
            {executiveCommittee.map((member) => (
              <CommitteeProfileCard key={member.id} member={member} />
            ))}
          </div>
        </div>
      </section>

      {/* Advisors Section */}
      <section className="py-16 lg:py-20 bg-secondary/50 border-t border-charcoal-border/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <SectionHeader
            eyebrow="Honorary Guidance"
            title="Advisory Council"
            description="Providing foundational artistic wisdom, cultural perspective, and legal governance to the association."
          />

          <div
            className={
              advisors.length <= 2
                ? "grid grid-cols-1 sm:grid-cols-2 gap-6 sm:gap-8 max-w-[610px] mx-auto"
                : "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 sm:gap-8"
            }
          >
            {advisors.map((advisor) => (
              <CommitteeProfileCard key={advisor.id} member={advisor} />
            ))}
          </div>
        </div>
      </section>

      {/* Official Registration Notice */}
      <section className="py-12 border-t border-charcoal-border/20 bg-white">
        <div className="max-w-4xl mx-auto px-4 text-center space-y-2">
          <p className="text-xs font-semibold uppercase tracking-widest text-primary">
            Official Non-Governmental Organization Record
          </p>
          <p className="text-sm text-charcoal-muted font-sans">
            {organizationInfo.registration}. Established in {organizationInfo.establishedBS} ({organizationInfo.establishedAD}).
          </p>
        </div>
      </section>
    </div>
  );
}
