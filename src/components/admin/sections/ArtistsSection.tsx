'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { ExternalLink, Globe, Image as ImageIcon, Palette, Pencil, Plus, Star, Trash2 } from 'lucide-react';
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
  Switch,
  Textarea,
} from '../ui';

interface ArtistItem {
  id: number;
  slug: string;
  name: string;
  artistCategory: string;
  discipline: string;
  location: string;
  shortBio: string;
  bio: string;
  education: string;
  experience: string;
  awards: string;
  image: string;
  portfolioUrl: string;
  socials: { instagram?: string; facebook?: string; website?: string };
  featured: boolean;
  displayOrder: number;
  status: string;
}

const ARTIST_CATEGORIES = [
  'Painter',
  'Sculptor',
  'Contemporary Artist',
  'Traditional Artist',
  'Visual Artist',
  'Mixed Media Artist',
  'Other',
];

export function ArtistsSection() {
  const [items, setItems] = useState<ArtistItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<ArtistItem | null>(null);
  const [creating, setCreating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [mediaOpen, setMediaOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ArtistItem | null>(null);
  const [seoTarget, setSeoTarget] = useState<ArtistItem | null>(null);

  const [form, setForm] = useState({
    name: '',
    slug: '',
    artistCategory: 'Visual Artist',
    discipline: 'Visual Artists',
    location: 'Kathmandu, Nepal',
    shortBio: '',
    bio: '',
    education: '',
    experience: '',
    awards: '',
    image: '',
    portfolioUrl: '',
    instagram: '',
    facebook: '',
    website: '',
    featured: false,
    displayOrder: 0,
    status: 'published',
  });

  const loadArtists = useCallback(async () => {
    setLoading(true);
    try {
      const res = await authFetch('/api/cms/artists');
      if (!res.ok) throw new Error('Failed to load artists.');
      const data = await res.json();
      setItems(data.items ?? []);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to load artists.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadArtists();
  }, [loadArtists]);

  const openCreate = () => {
    setEditing(null);
    setCreating(true);
    setForm({
      name: '',
      slug: '',
      artistCategory: 'Visual Artist',
      discipline: 'Visual Artists',
      location: 'Kathmandu, Nepal',
      shortBio: '',
      bio: '',
      education: '',
      experience: '',
      awards: '',
      image: '',
      portfolioUrl: '',
      instagram: '',
      facebook: '',
      website: '',
      featured: false,
      displayOrder: items.length,
      status: 'published',
    });
  };

  const openEdit = (a: ArtistItem) => {
    setCreating(false);
    setEditing(a);
    setForm({
      name: a.name,
      slug: a.slug,
      artistCategory: a.artistCategory || 'Visual Artist',
      discipline: a.discipline || 'Visual Artists',
      location: a.location || 'Kathmandu, Nepal',
      shortBio: a.shortBio || '',
      bio: a.bio || '',
      education: a.education || '',
      experience: a.experience || '',
      awards: a.awards || '',
      image: a.image || '',
      portfolioUrl: a.portfolioUrl || '',
      instagram: a.socials?.instagram || '',
      facebook: a.socials?.facebook || '',
      website: a.socials?.website || '',
      featured: Boolean(a.featured),
      displayOrder: a.displayOrder ?? 0,
      status: a.status,
    });
  };

  const handleSave = async () => {
    if (!form.name.trim()) {
      toast.error('Artist name is required.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        name: form.name,
        slug: form.slug || undefined,
        artistCategory: form.artistCategory,
        discipline: form.discipline,
        location: form.location,
        shortBio: form.shortBio,
        bio: form.bio,
        education: form.education,
        experience: form.experience,
        awards: form.awards,
        image: form.image,
        portfolioUrl: form.portfolioUrl,
        socials: {
          instagram: form.instagram || undefined,
          facebook: form.facebook || undefined,
          website: form.website || undefined,
        },
        featured: form.featured,
        displayOrder: Number(form.displayOrder) || 0,
        status: form.status,
      };
      const res = creating
        ? await authFetch('/api/cms/artists', { method: 'POST', body: JSON.stringify(payload) })
        : await authFetch(`/api/cms/artists/${editing!.id}`, {
            method: 'PATCH',
            body: JSON.stringify(payload),
          });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Save failed.');
      toast.success(creating ? 'Artist added.' : 'Artist updated.');
      setCreating(false);
      setEditing(null);
      await loadArtists();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Save failed.');
    } finally {
      setSaving(false);
    }
  };

  const toggleFeatured = async (a: ArtistItem) => {
    try {
      const res = await authFetch(`/api/cms/artists/${a.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ featured: !a.featured }),
      });
      if (!res.ok) throw new Error('Update failed.');
      await loadArtists();
    } catch {
      toast.error('Failed to update featured status.');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      const res = await authFetch(`/api/cms/artists/${deleteTarget.id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Delete failed.');
      toast.success('Artist deleted.');
      setDeleteTarget(null);
      await loadArtists();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Delete failed.');
    }
  };

  return (
    <div>
      <SectionHeader
        title="Artists & Members"
        description="Manage artist profiles, featured homepage order, bios, awards, and individual artist pages."
        actions={
          <Button onClick={openCreate}>
            <Plus className="w-4 h-4" />
            Add Artist
          </Button>
        }
      />

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-32 bg-stone-100 rounded-xl animate-pulse" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={Palette}
          title="No artists yet"
          description="Add authentic member profiles to display on the Artists page."
          action={<Button onClick={openCreate}>Add Artist</Button>}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {items.map((artist) => (
            <Card key={artist.id} className="p-4 flex flex-col justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="w-14 h-14 rounded-full overflow-hidden bg-stone-100 border border-stone-200 shrink-0">
                  {artist.image ? (
                    <img src={artist.image} alt={artist.name} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-stone-400">
                      <Palette className="w-5 h-5" />
                    </div>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="font-semibold text-[#292929] truncate">{artist.name}</h4>
                    <StatusBadge status={artist.status} />
                  </div>
                  <p className="text-xs font-medium text-[#7B302F] mt-0.5">{artist.artistCategory}</p>
                  <p className="text-xs text-stone-500 truncate mt-0.5">
                    {artist.location} • Order {artist.displayOrder}
                  </p>
                </div>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-stone-100">
                <button
                  type="button"
                  onClick={() => toggleFeatured(artist)}
                  className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-1 rounded-md transition ${
                    artist.featured
                      ? 'bg-amber-50 text-amber-700 border border-amber-200'
                      : 'text-stone-500 hover:bg-stone-100'
                  }`}
                >
                  <Star className={`w-3.5 h-3.5 ${artist.featured ? 'fill-amber-500' : ''}`} />
                  {artist.featured ? 'Featured' : 'Feature'}
                </button>
                <div className="flex gap-1">
                  <Button size="sm" variant="outline" onClick={() => openEdit(artist)}>
                    <Pencil className="w-3.5 h-3.5" />
                    Edit
                  </Button>
                  <Button size="icon" variant="ghost" title="SEO" onClick={() => setSeoTarget(artist)}>
                    <Globe className="w-3.5 h-3.5" />
                  </Button>
                  <a
                    href={`/artists/${artist.slug}`}
                    target="_blank"
                    rel="noreferrer"
                    className="p-2 rounded-lg text-stone-600 hover:bg-stone-100"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="text-red-600 hover:bg-red-50"
                    onClick={() => setDeleteTarget(artist)}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={creating || editing !== null}
        onClose={() => {
          setCreating(false);
          setEditing(null);
        }}
        title={creating ? 'Add Artist Profile' : `Edit ${editing?.name}`}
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
              Save Artist
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Full Name" required>
              <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </Field>
            <Field label="URL Slug">
              <Input value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} />
            </Field>
            <Field label="Artist Category">
              <Select
                value={form.artistCategory}
                onChange={(e) => setForm({ ...form, artistCategory: e.target.value })}
              >
                {ARTIST_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Artistic Specialization / Discipline">
              <Input value={form.discipline} onChange={(e) => setForm({ ...form, discipline: e.target.value })} />
            </Field>
            <Field label="Location">
              <Input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
            </Field>
            <Field label="Display Order">
              <Input
                type="number"
                value={form.displayOrder}
                onChange={(e) => setForm({ ...form, displayOrder: Number(e.target.value) })}
              />
            </Field>
            <Field label="Status">
              <Select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                <option value="published">Published</option>
                <option value="draft">Draft</option>
                <option value="archived">Archived</option>
              </Select>
            </Field>
            <Field label="Portfolio URL">
              <Input value={form.portfolioUrl} onChange={(e) => setForm({ ...form, portfolioUrl: e.target.value })} />
            </Field>
          </div>

          <Field label="Profile Photograph">
            <div className="flex gap-2">
              <Input
                value={form.image}
                onChange={(e) => setForm({ ...form, image: e.target.value })}
                placeholder="/images/..."
              />
              <Button variant="outline" size="icon" onClick={() => setMediaOpen(true)}>
                <ImageIcon className="w-4 h-4" />
              </Button>
            </div>
          </Field>

          <Field label="Short Biography">
            <Textarea value={form.shortBio} onChange={(e) => setForm({ ...form, shortBio: e.target.value })} />
          </Field>
          <Field label="Full Biography">
            <Textarea value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} />
          </Field>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Education">
              <Textarea value={form.education} onChange={(e) => setForm({ ...form, education: e.target.value })} />
            </Field>
            <Field label="Experience">
              <Textarea value={form.experience} onChange={(e) => setForm({ ...form, experience: e.target.value })} />
            </Field>
          </div>
          <Field label="Awards & Recognition">
            <Textarea value={form.awards} onChange={(e) => setForm({ ...form, awards: e.target.value })} />
          </Field>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Field label="Instagram URL">
              <Input value={form.instagram} onChange={(e) => setForm({ ...form, instagram: e.target.value })} />
            </Field>
            <Field label="Facebook URL">
              <Input value={form.facebook} onChange={(e) => setForm({ ...form, facebook: e.target.value })} />
            </Field>
            <Field label="Website URL">
              <Input value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} />
            </Field>
          </div>

          <Switch
            checked={form.featured}
            onChange={(v) => setForm({ ...form, featured: v })}
            label="Feature on homepage carousel"
          />
        </div>
      </Modal>

      <MediaPicker
        open={mediaOpen}
        onClose={() => setMediaOpen(false)}
        onSelect={(item) => {
          setForm((prev) => ({ ...prev, image: item.url }));
          setMediaOpen(false);
        }}
      />

      {seoTarget && (
        <SeoEditorModal
          open={true}
          onClose={() => setSeoTarget(null)}
          entityType="artist"
          entityKey={seoTarget.slug}
          label={seoTarget.name}
        />
      )}

      <ConfirmDialog
        open={deleteTarget !== null}
        title="Delete Artist"
        description={`Delete "${deleteTarget?.name}" permanently?`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
