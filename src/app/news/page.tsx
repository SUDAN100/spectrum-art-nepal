"use client";

import React, { useState, useMemo } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Calendar, Filter, MapPin } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { EventCard } from "@/components/cards/EventCard";
import { EventJsonLd } from "@/components/seo/JsonLd";
import {
  activitiesData,
  getUpcomingActivities,
  getPastActivities,
} from "@/data/activities";
import { newsArticles } from "@/data/news";
import { siteMetadata } from "@/data/siteMetadata";

const STORY_CATEGORIES = [
  "All",
  "Association Update",
  "Exhibition Announcement",
  "Event Report",
  "Art & Culture",
];

export default function EventsPage() {
  const [selectedCategory, setSelectedCategory] = useState<string>("All");

  const upcomingEvents = getUpcomingActivities();
  const pastEvents = getPastActivities();
  const featuredEvent = upcomingEvents[0] ?? activitiesData[0];

  const eventGalleryPhotos = useMemo(
    () =>
      activitiesData.flatMap((act) =>
        (act.additionalPhotos || []).map((src, idx) => ({
          src,
          title: act.title,
          location: act.location,
          key: `${act.id}-photo-${idx}`,
        }))
      ),
    []
  );

  const filteredArticles = useMemo(() => {
    if (selectedCategory === "All") return newsArticles;
    return newsArticles.filter((n) => n.category === selectedCategory);
  }, [selectedCategory]);

  return (
    <div className="bg-white min-h-screen">
      {upcomingEvents.map((ev) => (
        <EventJsonLd
          key={ev.id}
          name={ev.title}
          description={ev.description}
          location={ev.location}
          image={ev.featuredImage}
          url={`${siteMetadata.siteUrl}/activities`}
          eventStatus={ev.status}
        />
      ))}

      <PageHeader
        breadcrumbs={[{ label: "Events" }]}
        eyebrow="Exhibitions & Programs"
        title="Events & Activities"
        description="Exhibitions, plein-air workshops, cultural gatherings, and stories from Spectrum Art Association."
      />

      {/* Featured Event */}
      {featuredEvent && (
        <section className="py-12 sm:py-16 border-b border-accent">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="bg-secondary rounded-2xl overflow-hidden border border-accent">
              <div className="grid grid-cols-1 lg:grid-cols-12 items-center">
                <div className="lg:col-span-7 relative aspect-[16/10] bg-charcoal">
                  <Image
                    src={featuredEvent.featuredImage}
                    alt={featuredEvent.title}
                    fill
                    className="object-cover"
                    priority
                    sizes="(max-width: 1024px) 100vw, 58vw"
                  />
                </div>

                <div className="lg:col-span-5 p-7 sm:p-10 space-y-4">
                  <span className="inline-block px-3 py-1 rounded-full bg-primary text-white text-[11px] font-semibold uppercase tracking-wider">
                    Featured Event
                  </span>

                  <h2 className="text-2xl sm:text-3xl font-heading font-semibold text-charcoal leading-snug">
                    {featuredEvent.title}
                  </h2>

                  <div className="space-y-1.5 text-xs text-charcoal-muted">
                    <div className="flex items-center gap-2">
                      <Calendar className="w-3.5 h-3.5 text-primary shrink-0" />
                      <span>{featuredEvent.date}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <MapPin className="w-3.5 h-3.5 text-primary shrink-0" />
                      <span>{featuredEvent.location}</span>
                    </div>
                  </div>

                  <p className="text-sm sm:text-base text-charcoal-muted leading-relaxed font-sans">
                    {featuredEvent.description}
                  </p>

                  <div className="pt-2">
                    <Link
                      href="/activities"
                      className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-primary text-white text-sm font-medium hover:bg-primary-hover transition-colors"
                    >
                      <span>View Details</span>
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Upcoming Events */}
      <section className="py-14 sm:py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <SectionHeader
            eyebrow="Calendar"
            title="Upcoming Events"
            description="Scheduled exhibitions, workshops, and artist residencies."
            align="left"
          />

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
            {upcomingEvents.map((event) => (
              <EventCard
                key={event.id}
                title={event.title}
                date={event.date}
                location={event.location}
                statusLabel="Upcoming"
                image={event.featuredImage}
                description={event.description}
                href="/activities"
              />
            ))}
          </div>
        </div>
      </section>

      {/* Past Events */}
      <section className="py-14 sm:py-20 bg-secondary border-y border-accent">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <SectionHeader
            eyebrow="Archive"
            title="Past Events"
            description="Community workshops, interdisciplinary gatherings, and heritage sketch walks."
            align="left"
          />

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
            {pastEvents.map((event) => (
              <EventCard
                key={event.id}
                title={event.title}
                date={event.date}
                location={event.location}
                statusLabel="Past Event"
                image={event.featuredImage}
                description={event.description}
                href="/activities"
              />
            ))}
          </div>
        </div>
      </section>

      {/* Event Gallery */}
      {eventGalleryPhotos.length > 0 && (
        <section className="py-14 sm:py-20 bg-white border-b border-accent">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <SectionHeader
              eyebrow="Visual Moments"
              title="Event Gallery"
              description="Highlights from Spectrum exhibitions, workshops, and cultural programs."
              align="left"
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {eventGalleryPhotos.map((photo) => (
                <div
                  key={photo.key}
                  className="group rounded-2xl overflow-hidden border border-accent bg-secondary"
                >
                  <div className="relative aspect-[4/3] overflow-hidden">
                    <Image
                      src={photo.src}
                      alt={`${photo.title} — ${photo.location}`}
                      fill
                      loading="lazy"
                      className="object-cover group-hover:scale-105 transition-transform duration-500"
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    />
                  </div>
                  <div className="p-4 bg-white border-t border-accent/70">
                    <p className="font-heading font-semibold text-sm text-charcoal line-clamp-1">
                      {photo.title}
                    </p>
                    <p className="text-xs text-charcoal-muted mt-0.5 line-clamp-1">
                      {photo.location}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Editorial Stories & Announcements */}
      <section className="py-14 sm:py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <SectionHeader
            eyebrow="Journal & Updates"
            title="Announcements & Articles"
            description="Field reports, exhibition calls, and essays on Nepali visual art."
            align="left"
          />

          <div className="flex items-center gap-2 mb-8 overflow-x-auto pb-2 scrollbar-none">
            <div className="flex items-center gap-1.5 shrink-0 pr-2 text-xs uppercase tracking-widest text-charcoal-muted font-semibold">
              <Filter className="w-3.5 h-3.5 text-primary" />
            </div>
            {STORY_CATEGORIES.map((cat) => {
              const isSelected = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-4 py-2 rounded-full text-xs sm:text-sm font-medium whitespace-nowrap transition-colors ${
                    isSelected
                      ? "bg-primary text-white"
                      : "bg-secondary text-charcoal border border-accent hover:border-primary/40"
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
            {filteredArticles.map((article) => (
              <EventCard
                key={article.id}
                title={article.title}
                date={`${article.date} • ${article.readTime}`}
                category={article.category}
                image={article.featuredImage}
                description={article.excerpt}
                href={`/news/${article.slug}`}
                linkLabel="Read Article"
              />
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
