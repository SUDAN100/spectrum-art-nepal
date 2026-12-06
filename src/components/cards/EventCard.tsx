import React from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Calendar, MapPin } from "lucide-react";

interface EventCardProps {
  title: string;
  date: string;
  location?: string;
  category?: string;
  statusLabel?: string;
  image: string;
  description: string;
  href: string;
  linkLabel?: string;
}

export function EventCard({
  title,
  date,
  location,
  category,
  statusLabel,
  image,
  description,
  href,
  linkLabel = "View Details",
}: EventCardProps) {
  return (
    <article className="group flex flex-col bg-white rounded-2xl overflow-hidden border border-accent shadow-card hover:shadow-art transition-all duration-300 hover:-translate-y-1">
      <div className="relative aspect-[16/10] bg-secondary overflow-hidden">
        <Image
          src={image}
          alt={title}
          fill
          loading="lazy"
          className="object-cover transition-transform duration-700 group-hover:scale-105"
          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
        />
        {(statusLabel || category) && (
          <div className="absolute top-3.5 left-3.5">
            <span className="px-3 py-1 rounded-full text-[11px] font-semibold uppercase tracking-wider bg-white/95 text-primary border border-accent shadow-sm">
              {statusLabel || category}
            </span>
          </div>
        )}
      </div>

      <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-charcoal-muted">
            {date && (
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-primary" />
                <span>{date}</span>
              </span>
            )}
            {location && (
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-primary" />
                <span className="line-clamp-1">{location}</span>
              </span>
            )}
          </div>

          <h3 className="text-xl font-heading font-semibold text-charcoal group-hover:text-primary transition-colors leading-snug line-clamp-2">
            <Link href={href}>{title}</Link>
          </h3>

          <p className="text-sm text-charcoal-muted leading-relaxed font-sans line-clamp-3">
            {description}
          </p>
        </div>

        <div className="pt-3 border-t border-accent/70">
          <Link
            href={href}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:text-primary-hover group/link"
          >
            <span>{linkLabel}</span>
            <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover/link:translate-x-0.5" />
          </Link>
        </div>
      </div>
    </article>
  );
}
