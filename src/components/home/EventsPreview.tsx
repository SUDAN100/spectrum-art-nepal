import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { EventCard } from "@/components/cards/EventCard";
import { activitiesData } from "@/data/activities";
import type { Activity } from "@/types";

export function EventsPreview({ events }: { events?: Activity[] }) {
  const featuredEvents = (events && events.length > 0 ? events : activitiesData).slice(0, 3);

  return (
    <section className="py-16 sm:py-20 lg:py-24 bg-secondary border-t border-accent">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-10 sm:mb-12 gap-4">
          <SectionHeader
            eyebrow="Programs & Gatherings"
            title="Featured Activities & Events"
            description="Exhibitions, workshops, and cultural programs organized across Kathmandu and Nepal."
            align="left"
            className="mb-0"
          />

          <Link
            href="/news"
            className="inline-flex items-center gap-2 text-sm font-semibold text-primary hover:text-primary-hover border-b border-primary/40 pb-1 transition-colors w-fit shrink-0"
          >
            <span>View All Events</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
          {featuredEvents.map((event) => (
            <EventCard
              key={event.id}
              title={event.title}
              date={event.date}
              location={event.location}
              category={event.type}
              statusLabel={event.status === "upcoming" ? "Upcoming" : "Past Event"}
              image={event.featuredImage}
              description={event.description}
              href="/news"
            />
          ))}
        </div>
      </div>
    </section>
  );
}
