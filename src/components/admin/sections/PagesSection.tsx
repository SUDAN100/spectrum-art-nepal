'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Globe,
  Image as ImageIcon,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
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

interface PageSectionItem {
  id?: number;
  sectionKey: string;
  sectionType: string;
  heading: string;
  subheading: string;
  body: string;
  imageUrl?: string | null;
  imageCaption: string;
  imageAlt: string;
  buttonLabel: string;
  buttonHref: string;
  secondaryButtonLabel: string;
  secondaryButtonHref: string;
  backgroundImage?: string | null;
  sortOrder: number;
  visible: boolean;
}

interface PageItem {
  id: number;
  slug: string;
  title: string;
  subtitle: string;
  eyebrow: string;
  status: string;
  isSystem: boolean;
  scheduledAt: string | null;
  sections: PageSectionItem[];
}

const SECTION_TYPES = [
  'hero',
  'about_preview',
  'vision',
  'featured_gallery',
  'events_preview',
  'text_block',
  'image_text',
  'quote',
  'cta',
];

const EMPTY_SECTION = (order: number): PageSectionItem => ({
  sectionKey: `section_${order + 1}`,
  sectionType: 'text_block',
  heading: '',
  subheading: '',
  body: '',
  imageUrl: '',
  imageCaption: '',
  imageAlt: '',
  buttonLabel: '',
  buttonHref: '',
  secondaryButtonLabel: '',
  secondaryButtonHref: '',
  backgroundImage: '',
  sortOrder: order,
  visible: true,
});

export function PagesSection() {
  const [items, setItems] = useState<PageItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<PageItem | null>(null);
  const [creating, setCreating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<PageItem | null>(null);
  const [seoTarget, setSeoTarget] = useState<PageItem | null>(null);
  const [mediaTarget, setMediaTarget] = useState<{ index: number; field: 'imageUrl' | 'backgroundImage' } | null>(null);

  const [form, setForm] = useState({
    title: '',
    slug: '',
    eyebrow: '',
    subtitle: '',
    status: 'published',
    scheduledAt: '',
    sections: [] as PageSectionItem[],
  });

  const loadPages = useCallback(async () => {
    setLoading(true);
    try {
      const res = await authFetch('/api/cms/pages');
      if (!res.ok) throw new Error('Failed to load pages.');
      const data = await res.json();
      setItems(data.items ?? []);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to load pages.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPages();
  }, [loadPages]);

  const openEdit = (page: PageItem) => {
    setCreating(false);
    setEditing(page);
    setForm({
      title: page.title,
      slug: page.slug,
      eyebrow: page.eyebrow || '',
      subtitle: page.subtitle || '',
      status: page.status,
      scheduledAt: page.scheduledAt ? page.scheduledAt.slice(0, 16) : '',
      sections: (page.sections ?? []).map((s, idx) => ({ ...s, sortOrder: idx })),
    });
  };

  const openCreate = () => {
    setEditing(null);
    setCreating(true);
    setForm({
      title: '',
      slug: '',
      eyebrow: '',
      subtitle: '',
      status: 'draft',
      scheduledAt: '',
      sections: [EMPTY_SECTION(0)],
    });
  };

  const handleSave = async () => {
    if (!form.title.trim()) {
      toast.error('Page title is required.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        ...form,
        scheduledAt: form.status === 'scheduled' && form.scheduledAt ? new Date(form.scheduledAt).toISOString() : null,
        sections: form.sections.map((s, idx) => ({
          ...s,
          sortOrder: idx,
          imageUrl: s.imageUrl || null,
          backgroundImage: s.backgroundImage || null,
        })),
      };
      const res = creating
        ? await authFetch('/api/cms/pages', { method: 'POST', body: JSON.stringify(payload) })
        : await authFetch(`/api/cms/pages/${editing!.id}`, { method: 'PATCH', body: JSON.stringify(payload) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save page.');
      toast.success(creating ? 'Page created.' : 'Page updated.');
      setEditing(null);
      setCreating(false);
      await loadPages();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Save failed.');
    } finally {
      setSaving(false);
    }
  };

  const handleDuplicate = async (page: PageItem) => {
    try {
      const res = await authFetch(`/api/cms/pages/${page.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ action: 'duplicate' }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to duplicate page.');
      toast.success(`Duplicated "${page.title}".`);
      await loadPages();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Duplicate failed.');
    }
  };

  const handleQuickStatus = async (page: PageItem, status: string) => {
    try {
      const res = await authFetch(`/api/cms/pages/${page.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      if (!res.ok) throw new Error('Status update failed.');
      toast.success(`Page marked as ${status}.`);
      await loadPages();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Update failed.');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      const res = await authFetch(`/api/cms/pages/${deleteTarget.id}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Delete failed.');
      toast.success('Page deleted.');
      setDeleteTarget(null);
      await loadPages();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Delete failed.');
    }
  };

  const moveSection = (index: number, delta: number) => {
    setForm((prev) => {
      const next = [...prev.sections];
      const target = index + delta;
      if (target < 0 || target >= next.length) return prev;
      [next[index], next[target]] = [next[target], next[index]];
      return { ...prev, sections: next.map((s, i) => ({ ...s, sortOrder: i })) };
    });
  };

  const updateSection = (index: number, patch: Partial<PageSectionItem>) => {
    setForm((prev) => {
      const next = [...prev.sections];
      next[index] = { ...next[index], ...patch };
      return { ...prev, sections: next };
    });
  };

  const pageHref = (slug: string) => (slug === 'home' ? '/' : slug === 'events' ? '/activities' : slug === 'member' ? '/artists' : `/${slug}`);

  return (
    <div>
      <SectionHeader
        title="Website Pages"
        description="Edit page headings, subtitles, content blocks, section visibility, and publishing schedules."
        actions={
          <Button onClick={openCreate}>
            <Plus className="w-4 h-4" />
            Create Page
          </Button>
        }
      />

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-16 bg-stone-100 rounded-xl animate-pulse" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No pages found"
          description="Create your first website page to start managing content blocks."
          action={<Button onClick={openCreate}>Create Page</Button>}
        />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[#F8F6F2] text-left text-xs uppercase tracking-wide text-stone-500 border-b border-stone-200">
                <tr>
                  <th className="px-5 py-3">Page</th>
                  <th className="px-4 py-3">Sections</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {items.map((page) => (
                  <tr key={page.id} className="hover:bg-[#F8F6F2]/50">
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-[#292929]">{page.title}</p>
                      <p className="text-xs text-stone-500">
                        {pageHref(page.slug)} {page.isSystem ? '• Core Page' : ''}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 text-stone-600">{page.sections?.length ?? 0} blocks</td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status={page.status} />
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-end gap-1">
                        <Button size="sm" variant="outline" onClick={() => openEdit(page)}>
                          <Pencil className="w-3.5 h-3.5" />
                          Edit
                        </Button>
                        <Button size="sm" variant="ghost" title="SEO Settings" onClick={() => setSeoTarget(page)}>
                          <Globe className="w-3.5 h-3.5" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          title={page.status === 'published' ? 'Unpublish' : 'Publish'}
                          onClick={() => handleQuickStatus(page, page.status === 'published' ? 'draft' : 'published')}
                        >
                          {page.status === 'published' ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        </Button>
                        <Button size="sm" variant="ghost" title="Duplicate" onClick={() => handleDuplicate(page)}>
                          <Copy className="w-3.5 h-3.5" />
                        </Button>
                        <a
                          href={pageHref(page.slug)}
                          target="_blank"
                          rel="noreferrer"
                          className="p-2 rounded-lg text-stone-600 hover:bg-stone-100"
                          title="Preview live page"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                        {!page.isSystem && (
                          <Button size="sm" variant="ghost" className="text-red-600 hover:bg-red-50" onClick={() => setDeleteTarget(page)}>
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
        title={creating ? 'Create Page' : `Edit Page: ${editing?.title}`}
        subtitle="Use the block editor below to reorder, show/hide, or edit page sections."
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
              Save Page
            </Button>
          </>
        }
      >
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Page Title" required>
              <Input
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
              />
            </Field>
            <Field label="URL Slug" hint={editing?.isSystem ? 'Core page slug cannot be changed.' : 'e.g. annual-report'}>
              <Input
                value={form.slug}
                disabled={Boolean(editing?.isSystem)}
                onChange={(e) => setForm({ ...form, slug: e.target.value })}
              />
            </Field>
            <Field label="Eyebrow Label">
              <Input
                value={form.eyebrow}
                onChange={(e) => setForm({ ...form, eyebrow: e.target.value })}
                placeholder="e.g. Spectrum Art Association"
              />
            </Field>
            <Field label="Publishing Status">
              <Select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
              >
                <option value="published">Published</option>
                <option value="draft">Draft</option>
                <option value="scheduled">Scheduled</option>
                <option value="archived">Archived</option>
              </Select>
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

          <Field label="Page Subtitle">
            <Textarea
              value={form.subtitle}
              onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
            />
          </Field>

          <div className="pt-4 border-t border-stone-200">
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-sm font-semibold text-[#292929]">Content Sections ({form.sections.length})</h4>
              <Button
                size="sm"
                variant="secondary"
                onClick={() =>
                  setForm((prev) => ({
                    ...prev,
                    sections: [...prev.sections, EMPTY_SECTION(prev.sections.length)],
                  }))
                }
              >
                <Plus className="w-3.5 h-3.5" />
                Add Section Block
              </Button>
            </div>

            <div className="space-y-4">
              {form.sections.map((section, idx) => (
                <div key={idx} className="p-4 rounded-xl border border-stone-200 bg-[#F8F6F2]/60 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-stone-200">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-[#7B302F]">#{idx + 1}</span>
                      <Select
                        className="py-1 text-xs w-40"
                        value={section.sectionType}
                        onChange={(e) => updateSection(idx, { sectionType: e.target.value })}
                      >
                        {SECTION_TYPES.map((t) => (
                          <option key={t} value={t}>
                            {t.replace(/_/g, ' ')}
                          </option>
                        ))}
                      </Select>
                      <Input
                        className="py-1 text-xs w-36"
                        value={section.sectionKey}
                        onChange={(e) => updateSection(idx, { sectionKey: e.target.value })}
                        placeholder="key"
                      />
                    </div>
                    <div className="flex items-center gap-1">
                      <Switch
                        checked={section.visible}
                        onChange={(v) => updateSection(idx, { visible: v })}
                        label={section.visible ? 'Visible' : 'Hidden'}
                      />
                      <Button size="icon" variant="ghost" onClick={() => moveSection(idx, -1)} disabled={idx === 0}>
                        <ArrowUp className="w-3.5 h-3.5" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => moveSection(idx, 1)}
                        disabled={idx === form.sections.length - 1}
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
                            sections: prev.sections.filter((_, i) => i !== idx),
                          }))
                        }
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Field label="Heading">
                      <Input
                        value={section.heading}
                        onChange={(e) => updateSection(idx, { heading: e.target.value })}
                      />
                    </Field>
                    <Field label="Subheading">
                      <Input
                        value={section.subheading}
                        onChange={(e) => updateSection(idx, { subheading: e.target.value })}
                      />
                    </Field>
                  </div>

                  <Field label="Paragraph / Content">
                    <Textarea
                      value={section.body}
                      onChange={(e) => updateSection(idx, { body: e.target.value })}
                    />
                  </Field>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Field label="Section Image">
                      <div className="flex gap-2">
                        <Input
                          value={section.imageUrl ?? ''}
                          onChange={(e) => updateSection(idx, { imageUrl: e.target.value })}
                          placeholder="/images/..."
                        />
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={() => setMediaTarget({ index: idx, field: 'imageUrl' })}
                        >
                          <ImageIcon className="w-4 h-4" />
                        </Button>
                      </div>
                    </Field>
                    <Field label="Background Image">
                      <div className="flex gap-2">
                        <Input
                          value={section.backgroundImage ?? ''}
                          onChange={(e) => updateSection(idx, { backgroundImage: e.target.value })}
                          placeholder="/images/..."
                        />
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={() => setMediaTarget({ index: idx, field: 'backgroundImage' })}
                        >
                          <ImageIcon className="w-4 h-4" />
                        </Button>
                      </div>
                    </Field>
                    <Field label="Primary Button Label">
                      <Input
                        value={section.buttonLabel}
                        onChange={(e) => updateSection(idx, { buttonLabel: e.target.value })}
                      />
                    </Field>
                    <Field label="Primary Button Link">
                      <Input
                        value={section.buttonHref}
                        onChange={(e) => updateSection(idx, { buttonHref: e.target.value })}
                        placeholder="/gallery or https://..."
                      />
                    </Field>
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
          if (mediaTarget) {
            updateSection(mediaTarget.index, { [mediaTarget.field]: item.url });
          }
          setMediaTarget(null);
        }}
      />

      {seoTarget && (
        <SeoEditorModal
          open={true}
          onClose={() => setSeoTarget(null)}
          entityType="page"
          entityKey={seoTarget.slug}
          label={seoTarget.title}
        />
      )}

      <ConfirmDialog
        open={deleteTarget !== null}
        title="Delete Page"
        description={`Are you sure you want to permanently delete "${deleteTarget?.title}"?`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
