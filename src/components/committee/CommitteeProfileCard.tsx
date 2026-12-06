"use client";

import React from "react";
import { Award, Scale, ShieldCheck } from "lucide-react";
import { PortraitProfileCard } from "@/components/cards/PortraitProfileCard";
import { CommitteeMember } from "@/types";

interface CommitteeProfileCardProps {
  member: CommitteeMember;
}

export function CommitteeProfileCard({ member }: CommitteeProfileCardProps) {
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
    <PortraitProfileCard
      name={member.name}
      role={member.position}
      roleIcon={renderPositionIcon()}
      subtitle={member.subRole}
      bio={member.bio}
      location={member.location}
      image={member.image}
      footerLabel={isAdvisor ? "Advisory Council" : "Executive Body"}
      surface="cream"
    />
  );
}
