'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { ExternalLink, Frame, Globe, Image as ImageIcon, Pencil, Plus, Star, Trash2 } from 'lucide-react';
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

interface PaintingItem {
  id: number;
  slug: string;
  title: string;
  artistName: string;
  artistId: number | null;
  category: string;
  medium: string;
  materials: string;
  dimensions: string;
  year: string;
  location: string;
  image: string;
  alt: string;
  description: string;
  featured: boolean;
  displayOrder: number;
  status: string;
}

interface ArtistOption {
  id: number;
  name: string;
}

const PAINTING_CATEGORIES = ['Paintings', 'Traditional', 'Contemporary', 'Mixed Media', 'Mithila Art', 'Sculpture'];

export function PaintingsSection() {
  const [items, setItems] = useState<PaintingItem[]>([]);
  const [artists, setArtists] = useState<ArtistOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<PaintingItem | null>(null);
  const [creating, setCreating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [mediaOpen, setMediaOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<PaintingItem | null>(null);
  const [seoTarget, setSeoTarget] = useState<PaintingItem | null>(null);

  const [form, setForm] = useState({
    title: '',
    slug: '',
    artistId: '' as string,
    artistName: 'Spectrum Art Association Collection',
    category: 'Paintings',
    medium: '',
    materials: '',
    dimensions: '',
    year: '',
    location: 'Kathmandu, Nepal',
    image: '',
    alt: '',
    description: '',
    featured: false,
    displayOrder: 0,
    status: 'published',
  });

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [pRes, aRes] = await Promise.all([
        authFetch('/api/cms/paintings'),
        authFetch('/api/cms/artists'),
      ]);
      if (pRes.ok) {
        const pd = await pRes.json();
        setItems(pd.items ?? []);
      }
      if (aRes.ok) {
        const ad = await aRes.json();
        setArtists((ad.items ?? []).map((a: ArtistOption) => ({ id: a.id, name: a.name })));
      }
    } catch {
      toast.error('Failed to load paintings.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const openCreate = () => {
    setEditing(null);
    setCreating(true);
    setForm({
      title: '',
      slug: '',
      artistId: '',
      artistName: 'Spectrum Art Association Collection',
      category: 'Paintings',
      medium: '',
      materials: '',
      dimensions: '',
      year: '',
      location: 'Kathmandu, Nepal',
      image: '',
      alt: '',
      description: '',
      featured: false,
      displayOrder: items.length,
      status: 'published',
    });
  };

  const openEdit = (p: PaintingItem) => {
    setCreating(false);
    setEditing(p);
    setForm({
      title: p.title,
      slug: p.slug,
      artistId: p.artistId ? String(p.artistId) : '',
      artistName: p.artistName || '',
      category: p.category || 'Paintings',
      medium: p.medium || '',
      materials: p.materials || '',
      dimensions: p.dimensions || '',
      year: p.year || '',
      location: p.location || 'Kathmandu, Nepal',
      image: p.image || '',
      alt: p.alt || '',
      description: p.description || '',
      featured: Boolean(p.featured),
      displayOrder: p.displayOrder ?? 0,
      status: p.status,
    });
  };

  const handleSave = async () => {
    if (!form.title.trim()) {
      toast.error('Painting title is required.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        ...form,
        slug: form.slug || undefined,
        artistId: form.artistId ? Number(form.artistId) : null,
        displayOrder: Number(form.displayOrder) || 0,
      };
      const res = creating
        ? await authFetch('/api/cms/paintings', { method: 'POST', body: JSON.stringify(payload) })
        : await authFetch(`/api/cms/paintings/${editing!.id}`, {
            method: 'PATCH',
            body: JSON.stringify(payload),
          });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save painting.');
      toast.success(creating ? 'Painting added.' : 'Painting updated.');
      setCreating(false);
      setEditing(null);
      await loadAll();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Save failed.');
    } finally {
      setSaving(false);
    }
  };

  const toggleFeatured = async (p: PaintingItem) => {
    try {
      const res = await authFetch(`/api/cms/paintings/${p.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ featured: !p.featured }),
      });
      if (!res.ok) throw new Error('Update failed.');
      await loadAll();
    } catch {
      toast.error('Failed to update featured flag.');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      const res = await authFetch(`/api/cms/paintings/${deleteTarget.id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Delete failed.');
      toast.success('Painting deleted.');
      setDeleteTarget(null);
      await loadAll();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Delete failed.');
    }
  };

  return (
    <div>
      <SectionHeader
        title="Paintings"
        description="Manage individual artworks, artist links, dimensions, materials, SEO alt text, and detail pages."
        actions={
          <Button onClick={openCreate}>
            <Plus className="w-4 h-4" />
            Add Painting
          </Button>
        }
      />

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-64 bg-stone-100 rounded-xl animate-pulse" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={Frame}
          title="No paintings yet"
          description="Add high-resolution paintings linked to your artists."
          action={<Button onClick={openCreate}>Add Painting</Button>}
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {items.map((p) => (
            <Card key={p.id} className="overflow-hidden flex flex-col">
              <div className="relative aspect-[4/3] bg-[#F8F6F2] border-b border-stone-200 p-3 flex items-center justify-center">
                {p.image ? (
                  <img
                    src={p.image}
                    alt={p.alt || p.title}
                    className="max-w-full max-h-full object-contain"
                    loading="lazy"
                  />
                ) : (
                  <Frame className="w-8 h-8 text-stone-300" />
                )}
                <div className="absolute top-2 right-2">
                  <StatusBadge status={p.status} />
                </div>
              </div>
              <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                <div>
                  <h4 className="font-semibold text-[#292929] truncate">{p.title}</h4>
                  <p className="text-xs text-[#7B302F] mt-0.5 truncate">{p.artistName}</p>
                  <p className="text-xs text-stone-500 mt-1">
                    {p.category} {p.medium ? `• ${p.medium}` : ''} {p.year ? `• ${p.year}` : ''}
                  </p>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-stone-100">
                  <button
                    type="button"
                    onClick={() => toggleFeatured(p)}
                    className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-1 rounded-md transition ${
                      p.featured
                        ? 'bg-amber-50 text-amber-700 border border-amber-200'
                        : 'text-stone-500 hover:bg-stone-100'
                    }`}
                  >
                    <Star className={`w-3.5 h-3.5 ${p.featured ? 'fill-amber-500' : ''}`} />
                    {p.featured ? 'Featured' : 'Feature'}
                  </button>
                  <div className="flex gap-1">
                    <Button size="sm" variant="outline" onClick={() => openEdit(p)}>
                      <Pencil className="w-3.5 h-3.5" />
                      Edit
                    </Button>
                    <Button size="icon" variant="ghost" title="SEO" onClick={() => setSeoTarget(p)}>
                      <Globe className="w-3.5 h-3.5" />
                    </Button>
                    <a
                      href={`/gallery/${p.slug}`}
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
                      onClick={() => setDeleteTarget(p)}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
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
        title={creating ? 'Add Painting' : `Edit Painting: ${editing?.title}`}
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
              Save Painting
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Painting Title" required>
              <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            </Field>
            <Field label="URL Slug">
              <Input value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} />
            </Field>
            <Field label="Linked Artist Profile">
              <Select
                value={form.artistId}
                onChange={(e) => {
                  const idVal = e.target.value;
                  const match = artists.find((a) => String(a.id) === idVal);
                  setForm({
                    ...form,
                    artistId: idVal,
                    artistName: match ? match.name : form.artistName,
                  });
                }}
              >
                <option value="">— No linked artist profile —</option>
                {artists.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Displayed Artist Name">
              <Input value={form.artistName} onChange={(e) => setForm({ ...form, artistName: e.target.value })} />
            </Field>
            <Field label="Art Category">
              <Select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                {PAINTING_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Medium">
              <Input
                value={form.medium}
                onChange={(e) => setForm({ ...form, medium: e.target.value })}
                placeholder="Acrylic on canvas"
              />
            </Field>
            <Field label="Materials">
              <Input value={form.materials} onChange={(e) => setForm({ ...form, materials: e.target.value })} />
            </Field>
            <Field label="Dimensions">
              <Input
                value={form.dimensions}
                onChange={(e) => setForm({ ...form, dimensions: e.target.value })}
                placeholder="24 x 36 in"
              />
            </Field>
            <Field label="Year Created">
              <Input value={form.year} onChange={(e) => setForm({ ...form, year: e.target.value })} placeholder="2025" />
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
          </div>

          <Field label="Artwork Image">
            <div className="flex gap-2">
              <Input
                value={form.image}
                onChange={(e) => setForm({ ...form, image: e.target.value })}
                placeholder="/images/artworks/..."
              />
              <Button variant="outline" size="icon" onClick={() => setMediaOpen(true)}>
                <ImageIcon className="w-4 h-4" />
              </Button>
            </div>
            {form.image && (
              <div className="mt-2 w-40 h-28 rounded-lg bg-[#F8F6F2] border border-stone-200 p-2 flex items-center justify-center">
                <img src={form.image} alt={form.alt} className="max-w-full max-h-full object-contain" />
              </div>
            )}
          </Field>

          <Field label="Image Alt Text (SEO & Accessibility)">
            <Input value={form.alt} onChange={(e) => setForm({ ...form, alt: e.target.value })} />
          </Field>

          <Field label="Artwork Description">
            <Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </Field>

          <Switch
            checked={form.featured}
            onChange={(v) => setForm({ ...form, featured: v })}
            label="Featured artwork on homepage"
          />
        </div>
      </Modal>

      <MediaPicker
        open={mediaOpen}
        onClose={() => setMediaOpen(false)}
        onSelect={(item) => {
          setForm((prev) => ({
            ...prev,
            image: item.url,
            alt: prev.alt || item.altText || prev.title,
          }));
          setMediaOpen(false);
        }}
      />

      {seoTarget && (
        <SeoEditorModal
          open={true}
          onClose={() => setSeoTarget(null)}
          entityType="painting"
          entityKey={seoTarget.slug}
          label={seoTarget.title}
        />
      )}

      <ConfirmDialog
        open={deleteTarget !== null}
        title="Delete Painting"
        description={`Delete "${deleteTarget?.title}" permanently?`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
