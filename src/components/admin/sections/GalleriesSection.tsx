'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  GripVertical,
  Image as ImageIcon,
  Layers,
  Link2,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { authFetch } from '@/lib/firebase';
import { MediaPicker } from '../MediaPicker';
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

interface GalleryImageRow {
  id?: number;
  paintingId: number | null;
  imageUrl: string;
  title: string;
  caption: string;
  altText: string;
  category: string;
  sortOrder: number;
}

interface GalleryCollection {
  id: number;
  title: string;
  slug: string;
  coverImage: string;
  description: string;
  category: string;
  featured: boolean;
  displayOrder: number;
  status: string;
  images: GalleryImageRow[];
}

interface PaintingRef {
  id: number;
  title: string;
  image: string;
  alt: string;
  category: string;
}

export function GalleriesSection() {
  const [items, setItems] = useState<GalleryCollection[]>([]);
  const [paintings, setPaintings] = useState<PaintingRef[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<GalleryCollection | null>(null);
  const [creating, setCreating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [mediaTarget, setMediaTarget] = useState<'cover' | 'add' | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<GalleryCollection | null>(null);
  const [selectedPaintingId, setSelectedPaintingId] = useState('');
  const [dragIdx, setDragIdx] = useState<number | null>(null);

  const [form, setForm] = useState({
    title: '',
    slug: '',
    coverImage: '',
    description: '',
    category: 'Paintings',
    featured: false,
    displayOrder: 0,
    status: 'published',
    images: [] as GalleryImageRow[],
  });

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [gRes, pRes] = await Promise.all([
        authFetch('/api/cms/galleries'),
        authFetch('/api/cms/paintings'),
      ]);
      if (gRes.ok) {
        const gd = await gRes.json();
        setItems(gd.items ?? []);
      }
      if (pRes.ok) {
        const pd = await pRes.json();
        setPaintings(pd.items ?? []);
      }
    } catch {
      toast.error('Failed to load gallery collections.');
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
      coverImage: '',
      description: '',
      category: 'Paintings',
      featured: false,
      displayOrder: items.length,
      status: 'published',
      images: [],
    });
  };

  const openEdit = (g: GalleryCollection) => {
    setCreating(false);
    setEditing(g);
    setForm({
      title: g.title,
      slug: g.slug,
      coverImage: g.coverImage || '',
      description: g.description || '',
      category: g.category || 'Paintings',
      featured: Boolean(g.featured),
      displayOrder: g.displayOrder ?? 0,
      status: g.status,
      images: (g.images ?? []).map((img, i) => ({ ...img, sortOrder: i })),
    });
  };

  const handleSave = async () => {
    if (!form.title.trim()) {
      toast.error('Collection title is required.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        ...form,
        slug: form.slug || undefined,
        displayOrder: Number(form.displayOrder) || 0,
        images: form.images.map((img, idx) => ({ ...img, sortOrder: idx })),
      };
      const res = creating
        ? await authFetch('/api/cms/galleries', { method: 'POST', body: JSON.stringify(payload) })
        : await authFetch(`/api/cms/galleries/${editing!.id}`, {
            method: 'PATCH',
            body: JSON.stringify(payload),
          });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save gallery.');
      toast.success(creating ? 'Gallery collection created.' : 'Gallery collection updated.');
      setCreating(false);
      setEditing(null);
      await loadAll();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Save failed.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      const res = await authFetch(`/api/cms/galleries/${deleteTarget.id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Delete failed.');
      toast.success('Gallery deleted.');
      setDeleteTarget(null);
      await loadAll();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Delete failed.');
    }
  };

  const addLinkedPainting = () => {
    const found = paintings.find((p) => String(p.id) === selectedPaintingId);
    if (!found) return;
    setForm((prev) => ({
      ...prev,
      images: [
        ...prev.images,
        {
          paintingId: found.id,
          imageUrl: found.image,
          title: found.title,
          caption: '',
          altText: found.alt || found.title,
          category: found.category || prev.category,
          sortOrder: prev.images.length,
        },
      ],
    }));
    setSelectedPaintingId('');
  };

  const moveImage = (from: number, to: number) => {
    if (to < 0 || to >= form.images.length || from === to) return;
    setForm((prev) => {
      const next = [...prev.images];
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      return { ...prev, images: next.map((img, i) => ({ ...img, sortOrder: i })) };
    });
  };

  return (
    <div>
      <SectionHeader
        title="Visual Art Gallery"
        description="Organize curated collections by linking existing paintings or uploading images with drag-and-drop ordering."
        actions={
          <Button onClick={openCreate}>
            <Plus className="w-4 h-4" />
            Create Collection
          </Button>
        }
      />

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-44 bg-stone-100 rounded-xl animate-pulse" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={Layers}
          title="No gallery collections yet"
          description="Create themed collections linking existing paintings without duplicating records."
          action={<Button onClick={openCreate}>Create Collection</Button>}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {items.map((g) => (
            <Card key={g.id} className="overflow-hidden flex flex-col">
              <div className="aspect-[16/9] bg-[#F8F6F2] border-b border-stone-200 overflow-hidden">
                {g.coverImage ? (
                  <img src={g.coverImage} alt={g.title} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-stone-300">
                    <Layers className="w-8 h-8" />
                  </div>
                )}
              </div>
              <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="font-semibold text-[#292929] truncate">{g.title}</h4>
                    <StatusBadge status={g.status} />
                  </div>
                  <p className="text-xs text-stone-500 mt-1">
                    {g.category} • {g.images?.length ?? 0} images
                  </p>
                </div>
                <div className="flex items-center justify-end gap-1 pt-2 border-t border-stone-100">
                  <Button size="sm" variant="outline" onClick={() => openEdit(g)}>
                    <Pencil className="w-3.5 h-3.5" />
                    Manage
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="text-red-600 hover:bg-red-50"
                    onClick={() => setDeleteTarget(g)}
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
        title={creating ? 'Create Gallery Collection' : `Edit Collection: ${editing?.title}`}
        subtitle="Drag rows or use arrows to reorder images inside this collection."
        maxWidth="max-w-4xl"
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
              Save Collection
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Gallery Title" required>
              <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            </Field>
            <Field label="URL Slug">
              <Input value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} />
            </Field>
            <Field label="Category">
              <Input value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} />
            </Field>
            <Field label="Status">
              <Select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                <option value="published">Published</option>
                <option value="draft">Draft</option>
                <option value="archived">Archived</option>
              </Select>
            </Field>
          </div>

          <Field label="Cover Image">
            <div className="flex gap-2">
              <Input
                value={form.coverImage}
                onChange={(e) => setForm({ ...form, coverImage: e.target.value })}
              />
              <Button variant="outline" size="icon" onClick={() => setMediaTarget('cover')}>
                <ImageIcon className="w-4 h-4" />
              </Button>
            </div>
          </Field>

          <Field label="Description">
            <Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </Field>

          <Switch
            checked={form.featured}
            onChange={(v) => setForm({ ...form, featured: v })}
            label="Featured collection"
          />

          <div className="pt-4 border-t border-stone-200 space-y-3">
            <h4 className="text-sm font-semibold text-[#292929]">Collection Images ({form.images.length})</h4>
            <div className="flex flex-col sm:flex-row gap-2">
              <Select
                className="flex-1"
                value={selectedPaintingId}
                onChange={(e) => setSelectedPaintingId(e.target.value)}
              >
                <option value="">Link existing painting (no duplication)...</option>
                {paintings.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title} ({p.category})
                  </option>
                ))}
              </Select>
              <Button variant="secondary" disabled={!selectedPaintingId} onClick={addLinkedPainting}>
                <Link2 className="w-4 h-4" />
                Link Painting
              </Button>
              <Button variant="outline" onClick={() => setMediaTarget('add')}>
                <ImageIcon className="w-4 h-4" />
                Add Media Image
              </Button>
            </div>

            <div className="space-y-2">
              {form.images.map((img, idx) => (
                <div
                  key={idx}
                  draggable
                  onDragStart={() => setDragIdx(idx)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (dragIdx !== null) moveImage(dragIdx, idx);
                    setDragIdx(null);
                  }}
                  className="flex flex-col sm:flex-row items-start sm:items-center gap-3 p-3 rounded-lg border border-stone-200 bg-[#F8F6F2]/60"
                >
                  <div className="flex items-center gap-2 shrink-0">
                    <GripVertical className="w-4 h-4 text-stone-400 cursor-grab" />
                    <img
                      src={img.imageUrl}
                      alt={img.altText || img.title}
                      className="w-14 h-12 object-cover rounded border border-stone-200 bg-white"
                    />
                  </div>
                  <div className="flex-1 grid grid-cols-1 sm:grid-cols-3 gap-2 w-full">
                    <Input
                      className="py-1.5 text-xs"
                      placeholder="Title"
                      value={img.title}
                      onChange={(e) => {
                        const val = e.target.value;
                        setForm((prev) => ({
                          ...prev,
                          images: prev.images.map((it, i) => (i === idx ? { ...it, title: val } : it)),
                        }));
                      }}
                    />
                    <Input
                      className="py-1.5 text-xs"
                      placeholder="Caption"
                      value={img.caption}
                      onChange={(e) => {
                        const val = e.target.value;
                        setForm((prev) => ({
                          ...prev,
                          images: prev.images.map((it, i) => (i === idx ? { ...it, caption: val } : it)),
                        }));
                      }}
                    />
                    <Input
                      className="py-1.5 text-xs"
                      placeholder="Alt text"
                      value={img.altText}
                      onChange={(e) => {
                        const val = e.target.value;
                        setForm((prev) => ({
                          ...prev,
                          images: prev.images.map((it, i) => (i === idx ? { ...it, altText: val } : it)),
                        }));
                      }}
                    />
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <Button size="icon" variant="ghost" onClick={() => moveImage(idx, idx - 1)} disabled={idx === 0}>
                      <ArrowUp className="w-3.5 h-3.5" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => moveImage(idx, idx + 1)}
                      disabled={idx === form.images.length - 1}
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="text-red-600"
                      onClick={() =>
                        setForm((prev) => ({
                          ...prev,
                          images: prev.images.filter((_, i) => i !== idx),
                        }))
                      }
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </Modal>

      <MediaPicker
        open={mediaTarget !== null}
        onClose={() => setMediaTarget(null)}
        onSelect={(item) => {
          if (mediaTarget === 'cover') {
            setForm((prev) => ({ ...prev, coverImage: item.url }));
          } else if (mediaTarget === 'add') {
            setForm((prev) => ({
              ...prev,
              images: [
                ...prev.images,
                {
                  paintingId: null,
                  imageUrl: item.url,
                  title: item.filename,
                  caption: item.caption,
                  altText: item.altText || item.filename,
                  category: prev.category,
                  sortOrder: prev.images.length,
                },
              ],
            }));
          }
          setMediaTarget(null);
        }}
      />

      <ConfirmDialog
        open={deleteTarget !== null}
        title="Delete Gallery Collection"
        description={`Delete "${deleteTarget?.title}"? Linked paintings will NOT be deleted.`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
