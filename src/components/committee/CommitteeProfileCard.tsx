"use client";

import React, { useState } from "react";
import Image from "next/image";
import { Award, MapPin, Palette, Scale, ShieldCheck } from "lucide-react";
import { InitialsAvatar } from "@/components/ui/InitialsAvatar";
import { CommitteeMember } from "@/types";

interface CommitteeProfileCardProps {
  member: CommitteeMember;
}

export function CommitteeProfileCard({ member }: CommitteeProfileCardProps) {
  const [imgError, setImgError] = useState(false);
  const validImage = member.image?.trim();
  const isAdvisor = member.category === "advisor";

  const renderPositionIcon = () => {
    if (member.position === "Legal Advisor") {
      return <Scale className="w-3.5 h-3.5 shrink-0" />;
    }
    if (member.position === "President" || member.position === "Founding Advisor") {
      return <Award className="w-3.5 h-3.5 shrink-0" />;
    }
    return <ShieldCheck className="w-3.5 h-3.5 shrink-0" />;
  };

  return (
    <article className="group flex flex-col bg-[#FAF8F5] rounded-2xl overflow-hidden border border-charcoal-border/30 shadow-card hover:shadow-art transition-all duration-300 hover:-translate-y-1">
      {/* Large Portrait Photograph (matching Artists/Members card layout) */}
      <div className="relative aspect-[4/5] bg-secondary overflow-hidden">
        {validImage && !imgError ? (
          <Image
            src={validImage}
            alt={member.name}
            fill
            loading="lazy"
            onError={() => setImgError(true)}
            className="object-cover object-[center_20%] transition-transform duration-700 group-hover:scale-105"
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-secondary">
            <InitialsAvatar
              name={member.name}
              size="xl"
              className="group-hover:scale-105 transition-transform duration-300"
            />
          </div>
        )}

        {/* Gradient vignette matching Artists/Members cards */}
        <div className="absolute inset-0 bg-gradient-to-t from-charcoal/80 via-transparent to-transparent opacity-60 group-hover:opacity-85 transition-opacity" />

        {/* Location overlay at bottom of photograph (if available) */}
        {member.location?.trim() && (
          <div className="absolute bottom-3 left-4 right-4 text-white">
            <div className="flex items-center gap-1.5 text-xs text-accent">
              <MapPin className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{member.location}</span>
            </div>
          </div>
        )}
      </div>

      {/* Member Details */}
      <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
        <div>
          <h3 className="text-2xl font-serif font-bold text-charcoal group-hover:text-primary transition-colors leading-tight">
            {member.name}
          </h3>

          <div className="flex items-center gap-1.5 text-xs font-semibold text-primary mt-1.5">
            {renderPositionIcon()}
            <span className="line-clamp-1">{member.position}</span>
          </div>

          {member.subRole && (
            <div className="mt-3 flex items-center gap-1.5 text-xs text-charcoal-muted">
              <Palette className="w-3.5 h-3.5 text-primary/70 shrink-0" />
              <span>{member.subRole}</span>
            </div>
          )}

          {member.bio && (
            <p className="text-xs text-charcoal-muted leading-relaxed font-sans mt-3 line-clamp-3">
              {member.bio}
            </p>
          )}
        </div>

        <div className="pt-4 border-t border-charcoal-border/20 flex items-center justify-between text-[11px] uppercase tracking-widest text-charcoal-subtle font-medium">
          <span>{isAdvisor ? "Advisory Council" : "Executive Body"}</span>
          <span className="text-primary/70 font-semibold">Spectrum</span>
        </div>
      </div>
    </article>
  );
}
