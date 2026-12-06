import React from "react";
import { Compass, Layers, Music, Palette, Users } from "lucide-react";
import { SectionHeader } from "@/components/ui/SectionHeader";

const VISION_ITEMS = [
  {
    icon: Palette,
    title: "Promote Nepali Art",
    description:
      "Preserve traditional heritage while advancing contemporary Nepali visual art.",
  },
  {
    icon: Users,
    title: "Support Artists",
    description:
      "Create exhibition, workshop, and mentorship spaces for emerging and senior artists.",
  },
  {
    icon: Layers,
    title: "Encourage Collaboration",
    description:
      "Connect painters, sculptors, and creators across diverse artistic disciplines.",
  },
  {
    icon: Compass,
    title: "Explore New Mediums",
    description:
      "Expand creative practice beyond canvas into sculpture, printmaking, and installation.",
  },
  {
    icon: Music,
    title: "Bridge Art & Culture",
    description:
      "Unite visual art with music, poetry, and cultural tourism across Nepal.",
  },
];

export function VisionSection() {
  return (
    <section
      className="py-16 sm:py-20 lg:py-24 bg-secondary border-y border-accent"
      id="vision"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <SectionHeader
          eyebrow="Our Vision"
          title="Guided by Creativity and Heritage"
          description="Building an inclusive community where Nepali art thrives across generations and regions."
        />

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {VISION_ITEMS.map((item, index) => {
            const Icon = item.icon;
            return (
              <div
                key={index}
                className="bg-white p-7 rounded-2xl border border-accent space-y-4 transition-colors hover:border-primary/40"
              >
                <div className="w-11 h-11 rounded-xl bg-secondary border border-accent flex items-center justify-center text-primary">
                  <Icon className="w-5 h-5" />
                </div>

                <h3 className="text-xl font-heading font-semibold text-charcoal leading-snug">
                  {item.title}
                </h3>

                <p className="text-sm text-charcoal-muted leading-relaxed font-sans">
                  {item.description}
                </p>
              </div>
            );
          })}

          <div className="bg-primary text-white p-7 rounded-2xl flex flex-col justify-between space-y-4">
            <div className="space-y-3">
              <span className="text-[11px] font-semibold tracking-[0.2em] uppercase text-accent">
                Our Philosophy
              </span>
              <h3 className="text-xl font-heading font-semibold text-white leading-snug">
                &ldquo;Art is not limited to a canvas or a particular medium. It connects people, cultures, emotions, and ideas.&rdquo;
              </h3>
            </div>
            <p className="text-xs text-accent pt-4 border-t border-white/20">
              Spectrum Art Association • Estd. 2060 B.S.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
