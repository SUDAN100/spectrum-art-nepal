"use client";

import React, { useState, useMemo } from "react";
import { Filter, Palette, Search } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { PortraitProfileCard } from "@/components/cards/PortraitProfileCard";
import { artistsData } from "@/data/artists";

export default function ArtistsPage() {
  const [selectedDiscipline, setSelectedDiscipline] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState<string>("");

  const disciplines = useMemo(() => {
    const set = new Set<string>();
    artistsData.forEach((a) => {
      if (a.discipline) set.add(a.discipline);
    });
    return ["All", ...Array.from(set)];
  }, []);

  const filteredArtists = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return artistsData.filter((artist) => {
      const matchesDiscipline =
        selectedDiscipline === "All" ||
        artist.discipline.toLowerCase().includes(selectedDiscipline.toLowerCase());
      const matchesSearch =
        !q ||
        artist.name.toLowerCase().includes(q) ||
        artist.discipline.toLowerCase().includes(q) ||
        artist.location.toLowerCase().includes(q) ||
        artist.bio.toLowerCase().includes(q);
      return matchesDiscipline && matchesSearch;
    });
  }, [selectedDiscipline, searchQuery]);

  return (
    <div className="bg-white min-h-screen">
      <PageHeader
        breadcrumbs={[{ label: "Member" }]}
        eyebrow="Artist Directory"
        title="Artists & Members"
        description="Meet the visual artists and creative members of Spectrum Art Association."
      />

      <section className="py-12 sm:py-16 lg:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Search & Category Controls */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-10">
            <div className="relative w-full md:max-w-sm">
              <Search className="w-4 h-4 text-charcoal-muted absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search artists by name or location..."
                aria-label="Search artists and members"
                className="w-full pl-11 pr-4 py-2.5 rounded-full bg-secondary border border-accent text-sm text-charcoal placeholder:text-charcoal-muted focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-colors"
              />
            </div>

            {disciplines.length > 2 ? (
              <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
                <div className="flex items-center gap-1.5 shrink-0 pr-2 text-xs uppercase tracking-widest text-charcoal-muted font-semibold">
                  <Filter className="w-3.5 h-3.5 text-primary" />
                </div>
                {disciplines.map((disc) => {
                  const isSelected = selectedDiscipline === disc;
                  return (
                    <button
                      key={disc}
                      type="button"
                      onClick={() => setSelectedDiscipline(disc)}
                      className={`px-4 py-2 rounded-full text-xs sm:text-sm font-medium whitespace-nowrap transition-colors ${
                        isSelected
                          ? "bg-primary text-white"
                          : "bg-secondary text-charcoal border border-accent hover:border-primary/40"
                      }`}
                    >
                      {disc}
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-secondary border border-accent text-xs font-semibold text-primary w-fit">
                <Palette className="w-3.5 h-3.5" />
                <span>{filteredArtists.length} Member Artists</span>
              </div>
            )}
          </div>

          {/* Member Cards Grid (shared card system with Committee page) */}
          {filteredArtists.length === 0 ? (
            <div className="rounded-2xl border border-accent bg-secondary py-14 px-6 text-center">
              <p className="font-heading text-xl font-semibold text-charcoal">
                No matching members found
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setSelectedDiscipline("All");
                }}
                className="mt-3 text-sm font-semibold text-primary hover:underline"
              >
                Reset search
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 sm:gap-8">
              {filteredArtists.map((artist) => (
                <PortraitProfileCard
                  key={artist.id}
                  name={artist.name}
                  role={artist.discipline || "Visual Artists"}
                  roleIcon={<Palette className="w-3.5 h-3.5 shrink-0" />}
                  bio={artist.bio}
                  location={artist.location}
                  image={artist.image}
                  href={`/artists/${artist.slug}`}
                  linkLabel="View Profile"
                  surface="cream"
                />
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
