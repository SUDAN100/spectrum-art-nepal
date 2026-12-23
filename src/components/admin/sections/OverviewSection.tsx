'use client';

import React, { useEffect, useState } from 'react';
import {
  Calendar,
  FileCheck2,
  FileEdit,
  Frame,
  Image as ImageIcon,
  Newspaper,
  Palette,
  Plus,
  Users,
} from 'lucide-react';
import { authFetch } from '@/lib/firebase';
import { Button, Card, SectionHeader, StatusBadge } from '../ui';

interface OverviewStats {
  publishedPages: number;
  draftPages: number;
  totalArticles: number;
  totalBoardMembers: number;
  totalArtists: number;
  totalEvents: number;
  totalPaintings: number;
  totalGalleryImages: number;
  unreadMessages: number;
}

interface OverviewPayload {
  stats: OverviewStats;
  recentLogs: { id: number; action: string; entityType: string; entityLabel: string; userEmail: string; createdAt: string }[];
  recentArticles: { id: number; title: string; slug: string; status: string; categoryName: string; dateLabel: string }[];
  upcomingEvents: { id: number; title: string; slug: string; eventStatus: string; dateLabel: string; location: string }[];
}

export function OverviewSection({
  onNavigate,
  userRole,
}: {
  onNavigate: (tab: string) => void;
  userRole: string;
}) {
  const [data, setData] = useState<OverviewPayload | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    authFetch('/api/cms/overview')
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (active && json) setData(json);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const stats = data?.stats;
  const kpis = [
    { label: 'Published Pages', value: stats?.publishedPages ?? 0, icon: FileCheck2, tab: 'pages' },
    { label: 'Draft Pages', value: stats?.draftPages ?? 0, icon: FileEdit, tab: 'pages' },
    { label: 'Total Articles', value: stats?.totalArticles ?? 0, icon: Newspaper, tab: 'articles' },
    { label: 'Board Members', value: stats?.totalBoardMembers ?? 0, icon: Users, tab: 'board' },
    { label: 'Artists & Members', value: stats?.totalArtists ?? 0, icon: Palette, tab: 'artists' },
    { label: 'Events & Activities', value: stats?.totalEvents ?? 0, icon: Calendar, tab: 'events' },
    { label: 'Paintings', value: stats?.totalPaintings ?? 0, icon: Frame, tab: 'paintings' },
    { label: 'Gallery Images', value: stats?.totalGalleryImages ?? 0, icon: ImageIcon, tab: 'galleries' },
  ];

  const isEditorPlus = userRole === 'editor' || userRole === 'super_admin';

  return (
    <div>
      <SectionHeader
        title="Dashboard Overview"
        description="Manage pages, articles, artists, paintings, events, media, and SEO from one place."
        actions={
          <>
            <Button size="sm" onClick={() => onNavigate('articles')}>
              <Plus className="w-3.5 h-3.5" />
              New Article
            </Button>
            {isEditorPlus && (
              <>
                <Button size="sm" variant="secondary" onClick={() => onNavigate('paintings')}>
                  <Plus className="w-3.5 h-3.5" />
                  Add Painting
                </Button>
                <Button size="sm" variant="outline" onClick={() => onNavigate('events')}>
                  <Plus className="w-3.5 h-3.5" />
                  Add Event
                </Button>
                <Button size="sm" variant="outline" onClick={() => onNavigate('media')}>
                  <Plus className="w-3.5 h-3.5" />
                  Upload Media
                </Button>
              </>
            )}
          </>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {kpis.map((kpi) => (
          <button
            key={kpi.label}
            type="button"
            onClick={() => onNavigate(kpi.tab)}
            className="text-left group"
          >
            <Card className="p-4 hover:border-[#7B302F]/40 transition">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-stone-500">{kpi.label}</span>
                <div className="w-8 h-8 rounded-lg bg-[#F8F6F2] text-[#7B302F] flex items-center justify-center group-hover:bg-[#7B302F] group-hover:text-white transition">
                  <kpi.icon className="w-4 h-4" />
                </div>
              </div>
              <p className="text-2xl font-bold text-[#292929] font-heading">
                {loading ? '—' : kpi.value}
              </p>
            </Card>
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-[#292929]">Recent Articles</h3>
            <button
              type="button"
              onClick={() => onNavigate('articles')}
              className="text-xs text-[#7B302F] hover:underline"
            >
              View all
            </button>
          </div>
          <div className="space-y-3">
            {(data?.recentArticles ?? []).length === 0 ? (
              <p className="text-xs text-stone-500 py-4 text-center">No articles yet.</p>
            ) : (
              data!.recentArticles.map((art) => (
                <div
                  key={art.id}
                  className="flex items-start justify-between gap-3 pb-3 border-b border-stone-100 last:border-0 last:pb-0"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#292929] truncate">{art.title}</p>
                    <p className="text-xs text-stone-500 mt-0.5">
                      {art.categoryName} {art.dateLabel ? `• ${art.dateLabel}` : ''}
                    </p>
                  </div>
                  <StatusBadge status={art.status} />
                </div>
              ))
            )}
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-[#292929]">Upcoming Events</h3>
            <button
              type="button"
              onClick={() => onNavigate('events')}
              className="text-xs text-[#7B302F] hover:underline"
            >
              View all
            </button>
          </div>
          <div className="space-y-3">
            {(data?.upcomingEvents ?? []).length === 0 ? (
              <p className="text-xs text-stone-500 py-4 text-center">No upcoming events scheduled.</p>
            ) : (
              data!.upcomingEvents.map((ev) => (
                <div
                  key={ev.id}
                  className="flex items-start justify-between gap-3 pb-3 border-b border-stone-100 last:border-0 last:pb-0"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#292929] truncate">{ev.title}</p>
                    <p className="text-xs text-stone-500 mt-0.5">
                      {ev.dateLabel || 'Date TBA'} • {ev.location}
                    </p>
                  </div>
                  <StatusBadge status={ev.eventStatus} />
                </div>
              ))
            )}
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-[#292929]">Recent Updates</h3>
            {stats && stats.unreadMessages > 0 && (
              <button
                type="button"
                onClick={() => onNavigate('settings')}
                className="text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200 px-2 py-0.5 rounded-full"
              >
                {stats.unreadMessages} unread
              </button>
            )}
          </div>
          <div className="space-y-3">
            {(data?.recentLogs ?? []).length === 0 ? (
              <p className="text-xs text-stone-500 py-4 text-center">No activity logged yet.</p>
            ) : (
              data!.recentLogs.slice(0, 6).map((log) => (
                <div
                  key={log.id}
                  className="text-xs pb-2.5 border-b border-stone-100 last:border-0 last:pb-0"
                >
                  <p className="text-[#292929]">
                    <span className="font-semibold capitalize">{log.action}</span>{' '}
                    <span className="text-stone-600">{log.entityType}</span>:{' '}
                    <span className="font-medium">{log.entityLabel}</span>
                  </p>
                  <p className="text-stone-400 mt-0.5">
                    {log.userEmail} • {new Date(log.createdAt).toLocaleDateString()}
                  </p>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
