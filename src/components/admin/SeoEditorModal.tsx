'use client';

import React, { useEffect, useState } from 'react';
import { CheckCircle2, Globe, Image as ImageIcon, Share2, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { authFetch } from '@/lib/firebase';
import { MediaPicker } from './MediaPicker';
import { Button, Field, Input, Modal, Select, Switch, Textarea } from './ui';

export interface SeoRecord {
  entityType: 'page' | 'article' | 'event' | 'artist' | 'painting' | 'gallery';
  entityKey: string;
  seoTitle: string;
  metaDescription: string;
  focusKeyword: string;
  secondaryKeywords: string[];
  canonicalUrl: string;
  robotsIndex: boolean;
  robotsFollow: boolean;
  ogTitle: string;
  ogDescription: string;
  ogImage: string;
  twitterTitle: string;
  twitterDescription: string;
  twitterImage: string;
  schemaType: string;
  customJsonLd: string;
}

const DEFAULT_SEO: Omit<SeoRecord, 'entityType' | 'entityKey'> = {
  seoTitle: '',
  metaDescription: '',
  focusKeyword: '',
  secondaryKeywords: [],
  canonicalUrl: '',
  robotsIndex: true,
  robotsFollow: true,
  ogTitle: '',
  ogDescription: '',
  ogImage: '',
  twitterTitle: '',
  twitterDescription: '',
  twitterImage: '',
  schemaType: 'WebPage',
  customJsonLd: '',
};

const SCHEMA_OPTIONS = [
  'WebPage',
  'AboutPage',
  'CollectionPage',
  'Article',
  'NewsArticle',
  'Event',
  'Person',
  'VisualArtwork',
  'ImageGallery',
];

export function SeoEditorModal({
  open,
  onClose,
  entityType,
  entityKey,
  label,
  initial,
  contentSample = '',
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  entityType: SeoRecord['entityType'];
  entityKey: string;
  label: string;
  initial?: Partial<SeoRecord> | null;
  contentSample?: string;
  onSaved?: (saved: SeoRecord) => void;
}) {
  const [form, setForm] = useState<SeoRecord>({
    ...DEFAULT_SEO,
    entityType,
    entityKey,
  });
  const [secondaryRaw, setSecondaryRaw] = useState('');
  const [saving, setSaving] = useState(false);
  const [tab, setTab] = useState<'basic' | 'social' | 'schema'>('basic');
  const [pickerTarget, setPickerTarget] = useState<'og' | 'twitter' | null>(null);

  useEffect(() => {
    if (open) {
      const next: SeoRecord = {
        ...DEFAULT_SEO,
        ...(initial ?? {}),
        entityType,
        entityKey,
      };
      setForm(next);
      setSecondaryRaw((next.secondaryKeywords ?? []).join(', '));
      setTab('basic');
    }
  }, [open, entityType, entityKey, initial]);

  const kw = form.focusKeyword.trim().toLowerCase();
  const checks = kw
    ? [
        { label: 'Focus keyword in SEO Title', pass: form.seoTitle.toLowerCase().includes(kw) },
        { label: 'Focus keyword in Meta Description', pass: form.metaDescription.toLowerCase().includes(kw) },
        { label: 'Focus keyword in URL Slug', pass: entityKey.toLowerCase().includes(kw.replace(/\s+/g, '-')) || entityKey.toLowerCase().includes(kw) },
        ...(contentSample
          ? [{ label: 'Focus keyword in Content', pass: contentSample.toLowerCase().includes(kw) }]
          : []),
      ]
    : [];

  let jsonLdValid = true;
  let jsonLdError = '';
  if (form.customJsonLd.trim()) {
    try {
      const parsed = JSON.parse(form.customJsonLd);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        jsonLdValid = false;
        jsonLdError = 'Must be a JSON object.';
      }
    } catch (e) {
      jsonLdValid = false;
      jsonLdError = e instanceof Error ? e.message : 'Invalid JSON.';
    }
  }

  const handleSave = async () => {
    if (!jsonLdValid) {
      toast.error('Please fix the JSON-LD syntax error before saving.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        ...form,
        secondaryKeywords: secondaryRaw
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      };
      const res = await authFetch('/api/cms/seo', {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save SEO settings.');
      toast.success('SEO metadata saved.');
      onSaved?.(data.item);
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save SEO.');
    } finally {
      setSaving(false);
    }
  };

  const previewUrl = `https://www.barnapatspectrum.org.np/${entityType === 'page' ? (entityKey === 'home' ? '' : entityKey) : entityType === 'article' ? `news/${entityKey}` : entityType === 'painting' ? `gallery/${entityKey}` : `${entityType}s/${entityKey}`}`;
  const previewTitle = form.seoTitle || label || 'Spectrum Art Association';
  const previewDesc = form.metaDescription || 'Preserving and promoting Nepali visual arts, heritage, and contemporary artists.';

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`SEO Settings: ${label}`}
      subtitle={`Target: ${entityType} / ${entityKey}`}
      maxWidth="max-w-3xl"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={handleSave} loading={saving}>
            Save SEO Settings
          </Button>
        </>
      }
    >
      <div className="flex gap-1 p-1 bg-stone-100 rounded-lg mb-5 w-fit">
        {[
          { id: 'basic', label: 'Search & Keywords', icon: Globe },
          { id: 'social', label: 'Open Graph & X', icon: Share2 },
          { id: 'schema', label: 'Robots & Schema', icon: CheckCircle2 },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as 'basic' | 'social' | 'schema')}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition ${
              tab === t.id ? 'bg-white text-[#7B302F] shadow-sm' : 'text-stone-600 hover:text-[#292929]'
            }`}
          >
            <t.icon className="w-3.5 h-3.5" />
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'basic' && (
        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-[#F8F6F2] border border-stone-200">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-stone-500 mb-2">
              Google Search Preview
            </p>
            <p className="text-xs text-stone-600 truncate">{previewUrl}</p>
            <p className="text-base font-medium text-[#1a0dab] truncate mt-0.5">{previewTitle}</p>
            <p className="text-xs text-stone-700 line-clamp-2 mt-1">{previewDesc}</p>
          </div>

          <Field
            label="SEO Title"
            hint={`${form.seoTitle.length} / 60 recommended characters`}
          >
            <Input
              value={form.seoTitle}
              onChange={(e) => setForm({ ...form, seoTitle: e.target.value })}
              placeholder={label}
            />
          </Field>

          <Field
            label="Meta Description"
            hint={`${form.metaDescription.length} / 160 recommended characters`}
          >
            <Textarea
              value={form.metaDescription}
              onChange={(e) => setForm({ ...form, metaDescription: e.target.value })}
              placeholder="Concise summary shown in search results..."
            />
          </Field>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Focus Keyword">
              <Input
                value={form.focusKeyword}
                onChange={(e) => setForm({ ...form, focusKeyword: e.target.value })}
                placeholder="e.g. Nepali contemporary art"
              />
            </Field>
            <Field label="Secondary Keywords" hint="Comma-separated">
              <Input
                value={secondaryRaw}
                onChange={(e) => setSecondaryRaw(e.target.value)}
                placeholder="Kathmandu gallery, Mithila art"
              />
            </Field>
          </div>

          {checks.length > 0 && (
            <div className="p-3.5 rounded-lg border border-stone-200 bg-white space-y-1.5">
              <p className="text-xs font-semibold text-stone-700 mb-1">Keyword Analyzer</p>
              {checks.map((c) => (
                <div key={c.label} className="flex items-center gap-2 text-xs">
                  {c.pass ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  ) : (
                    <XCircle className="w-4 h-4 text-amber-500 shrink-0" />
                  )}
                  <span className={c.pass ? 'text-stone-700' : 'text-stone-500'}>{c.label}</span>
                </div>
              ))}
            </div>
          )}

          <Field label="Canonical URL" hint="Optional override. Leave blank to use the default canonical URL.">
            <Input
              value={form.canonicalUrl}
              onChange={(e) => setForm({ ...form, canonicalUrl: e.target.value })}
              placeholder={previewUrl}
            />
          </Field>
        </div>
      )}

      {tab === 'social' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Open Graph Title (Facebook / LinkedIn)">
              <Input
                value={form.ogTitle}
                onChange={(e) => setForm({ ...form, ogTitle: e.target.value })}
                placeholder={previewTitle}
              />
            </Field>
            <Field label="Twitter / X Card Title">
              <Input
                value={form.twitterTitle}
                onChange={(e) => setForm({ ...form, twitterTitle: e.target.value })}
                placeholder={previewTitle}
              />
            </Field>
          </div>
          <Field label="Open Graph Description">
            <Textarea
              value={form.ogDescription}
              onChange={(e) => setForm({ ...form, ogDescription: e.target.value })}
              placeholder={previewDesc}
            />
          </Field>
          <Field label="Twitter / X Description">
            <Textarea
              value={form.twitterDescription}
              onChange={(e) => setForm({ ...form, twitterDescription: e.target.value })}
              placeholder={previewDesc}
            />
          </Field>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Open Graph Image URL">
              <div className="flex gap-2">
                <Input
                  value={form.ogImage}
                  onChange={(e) => setForm({ ...form, ogImage: e.target.value })}
                  placeholder="/images/..."
                />
                <Button variant="outline" size="icon" onClick={() => setPickerTarget('og')}>
                  <ImageIcon className="w-4 h-4" />
                </Button>
              </div>
            </Field>
            <Field label="Twitter / X Image URL">
              <div className="flex gap-2">
                <Input
                  value={form.twitterImage}
                  onChange={(e) => setForm({ ...form, twitterImage: e.target.value })}
                  placeholder="/images/..."
                />
                <Button variant="outline" size="icon" onClick={() => setPickerTarget('twitter')}>
                  <ImageIcon className="w-4 h-4" />
                </Button>
              </div>
            </Field>
          </div>
        </div>
      )}

      {tab === 'schema' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-6 p-4 rounded-xl bg-[#F8F6F2] border border-stone-200">
            <Switch
              checked={form.robotsIndex}
              onChange={(v) => setForm({ ...form, robotsIndex: v })}
              label="Allow search engines to index (index)"
            />
            <Switch
              checked={form.robotsFollow}
              onChange={(v) => setForm({ ...form, robotsFollow: v })}
              label="Follow links on this page (follow)"
            />
          </div>

          <Field label="Schema.org Type">
            <Select
              value={form.schemaType}
              onChange={(e) => setForm({ ...form, schemaType: e.target.value })}
            >
              {SCHEMA_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </Select>
          </Field>

          <Field
            label="Custom JSON-LD Structured Data (Optional)"
            hint="Validated JSON object emitted as application/ld+json."
          >
            <Textarea
              className="font-mono text-xs min-h-[160px]"
              value={form.customJsonLd}
              onChange={(e) => setForm({ ...form, customJsonLd: e.target.value })}
              placeholder='{\n  "@context": "https://schema.org",\n  "@type": "Article",\n  "headline": "..."\n}'
            />
            {!jsonLdValid && (
              <p className="text-xs text-red-600 mt-1">JSON Error: {jsonLdError}</p>
            )}
          </Field>
        </div>
      )}

      <MediaPicker
        open={pickerTarget !== null}
        onClose={() => setPickerTarget(null)}
        onSelect={(item) => {
          if (pickerTarget === 'og') setForm((prev) => ({ ...prev, ogImage: item.url }));
          if (pickerTarget === 'twitter') setForm((prev) => ({ ...prev, twitterImage: item.url }));
          setPickerTarget(null);
        }}
      />
    </Modal>
  );
}
