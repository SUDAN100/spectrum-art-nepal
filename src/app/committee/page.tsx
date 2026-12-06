import React from "react";
import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/PageHeader";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { CommitteeProfileCard } from "@/components/committee/CommitteeProfileCard";
import { executiveCommittee, advisors } from "@/data/committee";
import { organizationInfo } from "@/data/organization";

export const metadata: Metadata = {
  title: "Executive Committee & Advisors | Spectrum Art Association",
  description:
    "Meet the Executive Committee and Advisory Council guiding Spectrum Art Association in Kathmandu, Nepal.",
  alternates: {
    canonical: "/committee",
  },
};

export default function CommitteePage() {
  return (
    <div className="bg-white">
      <PageHeader
        breadcrumbs={[
          { label: "About", href: "/about" },
          { label: "Committee" },
        ]}
        eyebrow="Leadership & Governance"
        title="Executive Committee & Advisors"
        description="The dedicated office bearers, board members, and advisors guiding Spectrum Art Association since 2060 B.S."
      />

      {/* Executive Committee */}
      <section className="py-16 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <SectionHeader
            eyebrow="Executive Body"
            title="Executive Committee"
            description="Office bearers and board members leading our exhibitions, workshops, and community outreach."
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 sm:gap-8">
            {executiveCommittee.map((member) => (
              <CommitteeProfileCard key={member.id} member={member} />
            ))}
          </div>
        </div>
      </section>

      {/* Advisory Council */}
      <section className="py-16 sm:py-20 bg-secondary border-t border-accent">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <SectionHeader
            eyebrow="Honorary Guidance"
            title="Advisory Council"
            description="Founding artistic wisdom and legal counsel supporting Spectrum Art Association."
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

      {/* Official Registration Note */}
      <section className="py-10 border-t border-accent bg-white">
        <div className="max-w-4xl mx-auto px-4 text-center space-y-1.5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-primary">
            Official Record
          </p>
          <p className="text-sm text-charcoal-muted font-sans">
            {organizationInfo.registration}. Established in {organizationInfo.establishedBS} ({organizationInfo.establishedAD}).
          </p>
        </div>
      </section>
    </div>
  );
}
