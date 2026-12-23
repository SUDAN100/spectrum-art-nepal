'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Calendar, Globe, Image as ImageIcon, Pencil, Plus, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';
import { authFetch } from '@/lib/firebase';
import { MediaPicker } from '../MediaPicker';
import { SeoEditorModal } from '../SeoEditorModal';
import {
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  Field,
  Input,
  Modal,
  SectionHeader,
  Select,
  StatusBadge,
  Textarea,
} from '../ui';

interface EventItem {
  id: number;
  slug: string;
  title: string;
  eventType: string;
  eventStatus: string;
  status: string;
  featuredImage: string;
  shortDescription: string;
  description: string;
  fullDetails: string[];
  eventReport: string;
  dateLabel: string;
  startDate: string;
  endDate: string;
  eventTime: string;
  location: string;
  organizer: string;
  registrationInfo: string;
  galleryImages: string[];
  scheduledAt: string | null;
}

const EVENT_CATEGORIES = [
  'Art Exhibition',
  'Art Workshop',
  'Cultural Program',
  'Artist Meetup',
  'Art Competition',
  'Creative Collaboration',
  'Other Activities',
];

export function EventsSection({ userRole }: { userRole: string }) {
  const [items, setItems] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<EventItem | null>(null);
  const [creating, setCreating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [mediaTarget, setMediaTarget] = useState<'featured' | 'gallery' | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<EventItem | null>(null);
  const [seoTarget, setSeoTarget] = useState<EventItem | null>(null);
  const [filterStatus, setFilterStatus] = useState('all');

  const isEditorPlus = userRole === 'editor' || userRole === 'super_admin';

  const [form, setForm] = useState({
    title: '',
    slug: '',
    eventType: 'Art Exhibition',
    eventStatus: 'upcoming',
    status: 'published',
    featuredImage: '',
    shortDescription: '',
    description: '',
    eventReport: '',
    dateLabel: '',
    startDate: '',
    endDate: '',
    eventTime: '',
    location: 'Kathmandu, Nepal',
    organizer: 'Spectrum Art Association',
    registrationInfo: '',
    galleryImages: [] as string[],
    scheduledAt: '',
  });

  const loadEvents = useCallback(async () => {
    setLoading(true);
    try {
      const res = await authFetch('/api/cms/events');
      if (!res.ok) throw new Error('Failed to load events.');
      const data = await res.json();
      setItems(data.items ?? []);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to load events.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  const openCreate = () => {
    setEditing(null);
    setCreating(true);
    setForm({
      title: '',
      slug: '',
      eventType: 'Art Exhibition',
      eventStatus: 'upcoming',
      status: isEditorPlus ? 'published' : 'draft',
      featuredImage: '',
      shortDescription: '',
      description: '',
      eventReport: '',
      dateLabel: '',
      startDate: '',
      endDate: '',
      eventTime: '',
      location: 'Kathmandu, Nepal',
      organizer: 'Spectrum Art Association',
      registrationInfo: '',
      galleryImages: [],
      scheduledAt: '',
    });
  };

  const openEdit = (ev: EventItem) => {
    setCreating(false);
    setEditing(ev);
    setForm({
      title: ev.title,
      slug: ev.slug,
      eventType: ev.eventType || 'Art Exhibition',
      eventStatus: ev.eventStatus || 'upcoming',
      status: ev.status || 'published',
      featuredImage: ev.featuredImage || '',
      shortDescription: ev.shortDescription || '',
      description: ev.description || '',
      eventReport: ev.eventReport || '',
      dateLabel: ev.dateLabel || '',
      startDate: ev.startDate || '',
      endDate: ev.endDate || '',
      eventTime: ev.eventTime || '',
      location: ev.location || 'Kathmandu, Nepal',
      organizer: ev.organizer || 'Spectrum Art Association',
      registrationInfo: ev.registrationInfo || '',
      galleryImages: ev.galleryImages ?? [],
      scheduledAt: ev.scheduledAt ? ev.scheduledAt.slice(0, 16) : '',
    });
  };

  const handleSave = async () => {
    if (!form.title.trim()) {
      toast.error('Event title is required.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        ...form,
        slug: form.slug || undefined,
        scheduledAt:
          form.status === 'scheduled' && form.scheduledAt
            ? new Date(form.scheduledAt).toISOString()
            : null,
      };
      const res = creating
        ? await authFetch('/api/cms/events', { method: 'POST', body: JSON.stringify(payload) })
        : await authFetch(`/api/cms/events/${editing!.id}`, {
            method: 'PATCH',
            body: JSON.stringify(payload),
          });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save event.');
      toast.success(creating ? 'Event created.' : 'Event updated.');
      setCreating(false);
      setEditing(null);
      await loadEvents();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Save failed.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      const res = await authFetch(`/api/cms/events/${deleteTarget.id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Delete failed.');
      toast.success('Event deleted.');
      setDeleteTarget(null);
      await loadEvents();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Delete failed.');
    }
  };

  const filtered = items.filter((e) => (filterStatus === 'all' ? true : e.eventStatus === filterStatus));

  return (
    <div>
      <SectionHeader
        title="Events & Activities"
        description="Manage upcoming exhibitions, workshops, completed event reports, and multi-image event galleries."
        actions={
          isEditorPlus && (
            <Button onClick={openCreate}>
              <Plus className="w-4 h-4" />
              Add Event
            </Button>
          )
        }
      />

      <div className="flex flex-wrap gap-2 mb-4">
        {['all', 'upcoming', 'ongoing', 'completed', 'cancelled'].map((st) => (
          <Button
            key={st}
            size="sm"
            variant={filterStatus === st ? 'primary' : 'outline'}
            onClick={() => setFilterStatus(st)}
            className="capitalize"
          >
            {st}
          </Button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-20 bg-stone-100 rounded-xl animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Calendar}
          title="No events found"
          description="Schedule exhibitions, workshops, and cultural programs."
          action={isEditorPlus ? <Button onClick={openCreate}>Add Event</Button> : undefined}
        />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[#F8F6F2] text-left text-xs uppercase tracking-wide text-stone-500 border-b border-stone-200">
                <tr>
                  <th className="px-5 py-3">Event</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Timeline</th>
                  <th className="px-4 py-3">Publishing</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {filtered.map((ev) => (
                  <tr key={ev.id} className="hover:bg-[#F8F6F2]/50">
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-[#292929]">{ev.title}</p>
                      <p className="text-xs text-stone-500">
                        {ev.dateLabel || ev.startDate || 'Date TBA'} • {ev.location}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 text-stone-600">{ev.eventType}</td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status={ev.eventStatus} />
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status={ev.status} />
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-end gap-1">
                        {isEditorPlus && (
                          <Button size="sm" variant="outline" onClick={() => openEdit(ev)}>
                            <Pencil className="w-3.5 h-3.5" />
                            Edit
                          </Button>
                        )}
                        <Button size="sm" variant="ghost" title="Event SEO" onClick={() => setSeoTarget(ev)}>
                          <Globe className="w-3.5 h-3.5" />
                        </Button>
                        {isEditorPlus && (
                          <Button
                            size="icon"
                            variant="ghost"
                            className="text-red-600 hover:bg-red-50"
                            onClick={() => setDeleteTarget(ev)}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <Modal
        open={creating || editing !== null}
        onClose={() => {
          setCreating(false);
          setEditing(null);
        }}
        title={creating ? 'Add Event' : `Edit Event: ${editing?.title}`}
        maxWidth="max-w-3xl"
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => {
                setCreating(false);
                setEditing(null);
              }}
            >
              Cancel
            </Button>
            <Button onClick={handleSave} loading={saving}>
              Save Event
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Event Title" required>
              <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            </Field>
            <Field label="URL Slug">
              <Input value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} />
            </Field>
            <Field label="Category">
              <Select value={form.eventType} onChange={(e) => setForm({ ...form, eventType: e.target.value })}>
                {EVENT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Event Status">
              <Select value={form.eventStatus} onChange={(e) => setForm({ ...form, eventStatus: e.target.value })}>
                <option value="upcoming">Upcoming</option>
                <option value="ongoing">Ongoing</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
              </Select>
            </Field>
            <Field label="Publishing Status">
              <Select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                <option value="published">Published</option>
                <option value="draft">Draft</option>
                <option value="scheduled">Scheduled</option>
                <option value="archived">Archived</option>
              </Select>
            </Field>
            <Field label="Display Date Label">
              <Input
                value={form.dateLabel}
                onChange={(e) => setForm({ ...form, dateLabel: e.target.value })}
                placeholder="e.g. April 12–18, 2026"
              />
            </Field>
            <Field label="Start Date">
              <Input type="date" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} />
            </Field>
            <Field label="End Date">
              <Input type="date" value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} />
            </Field>
            <Field label="Time">
              <Input
                value={form.eventTime}
                onChange={(e) => setForm({ ...form, eventTime: e.target.value })}
                placeholder="10:00 AM – 5:00 PM"
              />
            </Field>
            <Field label="Location">
              <Input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
            </Field>
          </div>

          <Field label="Organizer">
            <Input value={form.organizer} onChange={(e) => setForm({ ...form, organizer: e.target.value })} />
          </Field>

          <Field label="Featured Image">
            <div className="flex gap-2">
              <Input
                value={form.featuredImage}
                onChange={(e) => setForm({ ...form, featuredImage: e.target.value })}
                placeholder="/images/..."
              />
              <Button variant="outline" size="icon" onClick={() => setMediaTarget('featured')}>
                <ImageIcon className="w-4 h-4" />
              </Button>
            </div>
          </Field>

          <Field label="Short Description">
            <Textarea value={form.shortDescription} onChange={(e) => setForm({ ...form, shortDescription: e.target.value })} />
          </Field>

          <Field label="Full Description">
            <Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </Field>

          <Field label="Registration Information">
            <Input
              value={form.registrationInfo}
              onChange={(e) => setForm({ ...form, registrationInfo: e.target.value })}
              placeholder="Free entry / contact email / registration URL"
            />
          </Field>

          <Field label="Post-Event Report (for completed events)">
            <Textarea
              value={form.eventReport}
              onChange={(e) => setForm({ ...form, eventReport: e.target.value })}
              placeholder="Summary of outcomes, attendance, and highlights..."
            />
          </Field>

          <Field label={`Event Gallery Images (${form.galleryImages.length})`}>
            <div className="space-y-2">
              <div className="flex flex-wrap gap-2">
                {form.galleryImages.map((url, idx) => (
                  <div key={idx} className="relative w-20 h-20 rounded-lg overflow-hidden border border-stone-200">
                    <img src={url} alt="" className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() =>
                        setForm((prev) => ({
                          ...prev,
                          galleryImages: prev.galleryImages.filter((_, i) => i !== idx),
                        }))
                      }
                      className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/70 text-white flex items-center justify-center"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
              <Button size="sm" variant="secondary" onClick={() => setMediaTarget('gallery')}>
                <Plus className="w-3.5 h-3.5" />
                Add Gallery Image
              </Button>
            </div>
          </Field>
        </div>
      </Modal>

      <MediaPicker
        open={mediaTarget !== null}
        onClose={() => setMediaTarget(null)}
        onSelect={(item) => {
          if (mediaTarget === 'featured') {
            setForm((prev) => ({ ...prev, featuredImage: item.url }));
          } else if (mediaTarget === 'gallery') {
            setForm((prev) => ({ ...prev, galleryImages: [...prev.galleryImages, item.url] }));
          }
          setMediaTarget(null);
        }}
      />

      {seoTarget && (
        <SeoEditorModal
          open={true}
          onClose={() => setSeoTarget(null)}
          entityType="event"
          entityKey={seoTarget.slug}
          label={seoTarget.title}
        />
      )}

      <ConfirmDialog
        open={deleteTarget !== null}
        title="Delete Event"
        description={`Delete "${deleteTarget?.title}" permanently?`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
