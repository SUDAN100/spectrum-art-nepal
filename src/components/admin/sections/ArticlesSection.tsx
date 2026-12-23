'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  ExternalLink,
  Globe,
  Image as ImageIcon,
  Newspaper,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { authFetch } from '@/lib/firebase';
import { MediaPicker } from '../MediaPicker';
import { RichTextEditor } from '../RichTextEditor';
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

interface ArticleItem {
  id: number;
  title: string;
  slug: string;
  featuredImage: string;
  imageAlt: string;
  shortDescription: string;
  contentHtml: string;
  authorName: string;
  categoryName: string;
  tags: string[];
  readingTime: string;
  dateLabel: string;
  status: string;
  scheduledAt: string | null;
}

const CATEGORIES = [
  'Association Update',
  'Exhibition News',
  'Workshop Report',
  'Artist Spotlight',
  'Press Release',
  'Cultural Heritage',
];

export function ArticlesSection({ userRole }: { userRole: string }) {
  const [items, setItems] = useState<ArticleItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<ArticleItem | null>(null);
  const [creating, setCreating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [mediaOpen, setMediaOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ArticleItem | null>(null);
  const [seoTarget, setSeoTarget] = useState<ArticleItem | null>(null);

  const [form, setForm] = useState({
    title: '',
    slug: '',
    featuredImage: '',
    imageAlt: '',
    shortDescription: '',
    contentHtml: '',
    authorName: 'Spectrum Editorial Desk',
    categoryName: 'Association Update',
    tagsRaw: '',
    dateLabel: '',
    status: 'draft',
    scheduledAt: '',
  });

  const isEditorPlus = userRole === 'editor' || userRole === 'super_admin';

  const loadArticles = useCallback(async () => {
    setLoading(true);
    try {
      const res = await authFetch('/api/cms/articles');
      if (!res.ok) throw new Error('Failed to load articles.');
      const data = await res.json();
      setItems(data.items ?? []);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to load articles.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadArticles();
  }, [loadArticles]);

  const openCreate = () => {
    setEditing(null);
    setCreating(true);
    setForm({
      title: '',
      slug: '',
      featuredImage: '',
      imageAlt: '',
      shortDescription: '',
      contentHtml: '',
      authorName: 'Spectrum Editorial Desk',
      categoryName: 'Association Update',
      tagsRaw: '',
      dateLabel: new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }),
      status: 'draft',
      scheduledAt: '',
    });
  };

  const openEdit = (item: ArticleItem) => {
    setCreating(false);
    setEditing(item);
    setForm({
      title: item.title,
      slug: item.slug,
      featuredImage: item.featuredImage || '',
      imageAlt: item.imageAlt || '',
      shortDescription: item.shortDescription || '',
      contentHtml: item.contentHtml || '',
      authorName: item.authorName || 'Spectrum Editorial Desk',
      categoryName: item.categoryName || 'Association Update',
      tagsRaw: (item.tags ?? []).join(', '),
      dateLabel: item.dateLabel || '',
      status: item.status,
      scheduledAt: item.scheduledAt ? item.scheduledAt.slice(0, 16) : '',
    });
  };

  const handleSave = async () => {
    if (!form.title.trim()) {
      toast.error('Article title is required.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        title: form.title,
        slug: form.slug || undefined,
        featuredImage: form.featuredImage,
        imageAlt: form.imageAlt,
        shortDescription: form.shortDescription,
        contentHtml: form.contentHtml,
        authorName: form.authorName,
        categoryName: form.categoryName,
        tags: form.tagsRaw
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
        dateLabel: form.dateLabel,
        status: form.status,
        scheduledAt:
          form.status === 'scheduled' && form.scheduledAt
            ? new Date(form.scheduledAt).toISOString()
            : null,
      };
      const res = creating
        ? await authFetch('/api/cms/articles', { method: 'POST', body: JSON.stringify(payload) })
        : await authFetch(`/api/cms/articles/${editing!.id}`, {
            method: 'PATCH',
            body: JSON.stringify(payload),
          });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save article.');
      toast.success(creating ? 'Article created.' : 'Article updated.');
      setCreating(false);
      setEditing(null);
      await loadArticles();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Save failed.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      const res = await authFetch(`/api/cms/articles/${deleteTarget.id}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Delete failed.');
      toast.success('Article deleted.');
      setDeleteTarget(null);
      await loadArticles();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Delete failed.');
    }
  };

  return (
    <div>
      <SectionHeader
        title="Articles & News"
        description="Write, schedule, publish, and optimize news stories with rich text editing and independent SEO."
        actions={
          <Button onClick={openCreate}>
            <Plus className="w-4 h-4" />
            New Article
          </Button>
        }
      />

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-20 bg-stone-100 rounded-xl animate-pulse" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={Newspaper}
          title="No articles yet"
          description="Publish exhibition announcements, workshop reports, and artist stories."
          action={<Button onClick={openCreate}>Write First Article</Button>}
        />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[#F8F6F2] text-left text-xs uppercase tracking-wide text-stone-500 border-b border-stone-200">
                <tr>
                  <th className="px-5 py-3">Article</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {items.map((art) => (
                  <tr key={art.id} className="hover:bg-[#F8F6F2]/50">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        {art.featuredImage && (
                          <img
                            src={art.featuredImage}
                            alt={art.imageAlt || art.title}
                            className="w-12 h-9 object-cover rounded border border-stone-200 shrink-0"
                          />
                        )}
                        <div className="min-w-0">
                          <p className="font-semibold text-[#292929] truncate max-w-md">{art.title}</p>
                          <p className="text-xs text-stone-500">
                            {art.dateLabel || 'Draft'} • {art.readingTime}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-stone-600">{art.categoryName}</td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status={art.status} />
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-end gap-1">
                        <Button size="sm" variant="outline" onClick={() => openEdit(art)}>
                          <Pencil className="w-3.5 h-3.5" />
                          Edit
                        </Button>
                        <Button size="sm" variant="ghost" title="Article SEO" onClick={() => setSeoTarget(art)}>
                          <Globe className="w-3.5 h-3.5" />
                        </Button>
                        <a
                          href={`/news/${art.slug}`}
                          target="_blank"
                          rel="noreferrer"
                          className="p-2 rounded-lg text-stone-600 hover:bg-stone-100"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                        {isEditorPlus && (
                          <Button
                            size="sm"
                            variant="ghost"
                            className="text-red-600 hover:bg-red-50"
                            onClick={() => setDeleteTarget(art)}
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
        title={creating ? 'New Article' : `Edit Article: ${editing?.title}`}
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
              Save Article
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Article Title" required>
              <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            </Field>
            <Field label="URL Slug" hint="Auto-generated if left blank.">
              <Input value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} />
            </Field>
            <Field label="Category">
              <Select
                value={form.categoryName}
                onChange={(e) => setForm({ ...form, categoryName: e.target.value })}
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Status">
              <Select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
              >
                <option value="draft">Draft</option>
                <option value="pending_review">Pending Review</option>
                {isEditorPlus && <option value="published">Published</option>}
                {isEditorPlus && <option value="scheduled">Scheduled</option>}
                {isEditorPlus && <option value="archived">Archived</option>}
              </Select>
            </Field>
            <Field label="Author">
              <Input value={form.authorName} onChange={(e) => setForm({ ...form, authorName: e.target.value })} />
            </Field>
            <Field label="Publication Date Label">
              <Input
                value={form.dateLabel}
                onChange={(e) => setForm({ ...form, dateLabel: e.target.value })}
                placeholder="March 2026"
              />
            </Field>
          </div>

          {form.status === 'scheduled' && (
            <Field label="Scheduled Publish Date & Time">
              <Input
                type="datetime-local"
                value={form.scheduledAt}
                onChange={(e) => setForm({ ...form, scheduledAt: e.target.value })}
              />
            </Field>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Featured Image">
              <div className="flex gap-2">
                <Input
                  value={form.featuredImage}
                  onChange={(e) => setForm({ ...form, featuredImage: e.target.value })}
                  placeholder="/images/... or /api/media/..."
                />
                <Button variant="outline" size="icon" onClick={() => setMediaOpen(true)}>
                  <ImageIcon className="w-4 h-4" />
                </Button>
              </div>
            </Field>
            <Field label="Featured Image Alt Text">
              <Input value={form.imageAlt} onChange={(e) => setForm({ ...form, imageAlt: e.target.value })} />
            </Field>
          </div>

          <Field label="Short Description / Excerpt">
            <Textarea
              value={form.shortDescription}
              onChange={(e) => setForm({ ...form, shortDescription: e.target.value })}
            />
          </Field>

          <Field label="Tags" hint="Comma-separated">
            <Input
              value={form.tagsRaw}
              onChange={(e) => setForm({ ...form, tagsRaw: e.target.value })}
              placeholder="exhibition, kathmandu, heritage"
            />
          </Field>

          <Field label="Full Article Content">
            <RichTextEditor
              value={form.contentHtml}
              onChange={(html) => setForm((prev) => ({ ...prev, contentHtml: html }))}
            />
          </Field>
        </div>
      </Modal>

      <MediaPicker
        open={mediaOpen}
        onClose={() => setMediaOpen(false)}
        onSelect={(item) => {
          setForm((prev) => ({
            ...prev,
            featuredImage: item.url,
            imageAlt: prev.imageAlt || item.altText || item.filename,
          }));
          setMediaOpen(false);
        }}
      />

      {seoTarget && (
        <SeoEditorModal
          open={true}
          onClose={() => setSeoTarget(null)}
          entityType="article"
          entityKey={seoTarget.slug}
          label={seoTarget.title}
          contentSample={`${seoTarget.shortDescription} ${seoTarget.contentHtml}`}
        />
      )}

      <ConfirmDialog
        open={deleteTarget !== null}
        title="Delete Article"
        description={`Delete "${deleteTarget?.title}" permanently?`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
