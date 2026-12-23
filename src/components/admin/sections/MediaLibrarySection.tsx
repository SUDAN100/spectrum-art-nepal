'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Copy,
  Image as ImageIcon,
  Pencil,
  RefreshCw,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { toast } from 'sonner';
import { authFetch } from '@/lib/firebase';
import type { MediaItem } from '../MediaPicker';
import {
  Button,
  Card,
  EmptyState,
  Field,
  Input,
  Modal,
  SectionHeader,
  Select,
  Textarea,
} from '../ui';

function formatBytes(bytes: number): string {
  if (!bytes) return 'Static';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function MediaLibrarySection({ userRole }: { userRole: string }) {
  const [items, setItems] = useState<MediaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [search, setSearch] = useState('');
  const [sourceFilter, setSourceFilter] = useState<'all' | 'uploaded' | 'static'>('all');
  const [editing, setEditing] = useState<MediaItem | null>(null);
  const [editForm, setEditForm] = useState({ filename: '', altText: '', caption: '' });
  const [saving, setSaving] = useState(false);
  const [usageError, setUsageError] = useState<{ item: MediaItem; references: string[] } | null>(null);
  const uploadInputRef = useRef<HTMLInputElement>(null);
  const replaceInputRef = useRef<HTMLInputElement>(null);

  const isEditorPlus = userRole === 'editor' || userRole === 'super_admin';

  const loadMedia = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('q', search.trim());
      if (sourceFilter !== 'all') params.set('source', sourceFilter);
      const res = await authFetch(`/api/cms/media?${params.toString()}`);
      if (!res.ok) throw new Error('Failed to load media.');
      const data = await res.json();
      setItems(data.items ?? []);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to load media.');
    } finally {
      setLoading(false);
    }
  }, [search, sourceFilter]);

  useEffect(() => {
    loadMedia();
  }, [loadMedia]);

  const handleMultiUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;
    setUploading(true);
    let successCount = 0;
    try {
      for (const file of files) {
        const fd = new FormData();
        fd.append('file', file);
        fd.append('altText', file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' '));
        const res = await authFetch('/api/cms/media', { method: 'POST', body: fd });
        const data = await res.json();
        if (!res.ok) {
          toast.error(`${file.name}: ${data.error || 'Upload failed.'}`);
        } else {
          successCount++;
        }
      }
      if (successCount > 0) {
        toast.success(`Uploaded ${successCount} image${successCount === 1 ? '' : 's'}.`);
        await loadMedia();
      }
    } finally {
      setUploading(false);
      if (uploadInputRef.current) uploadInputRef.current.value = '';
    }
  };

  const openEdit = (item: MediaItem) => {
    setEditing(item);
    setEditForm({
      filename: item.filename,
      altText: item.altText || '',
      caption: item.caption || '',
    });
  };

  const handleSaveMeta = async () => {
    if (!editing) return;
    setSaving(true);
    try {
      const res = await authFetch(`/api/cms/media/${editing.id}`, {
        method: 'PATCH',
        body: JSON.stringify(editForm),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update image details.');
      toast.success('Media details updated.');
      setEditing(null);
      await loadMedia();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Update failed.');
    } finally {
      setSaving(false);
    }
  };

  const handleReplaceFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editing) return;
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await authFetch(`/api/cms/media/${editing.id}`, { method: 'PATCH', body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Replace failed.');
      toast.success('Image replaced successfully.');
      setEditing(data.item);
      await loadMedia();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Replace failed.');
    } finally {
      setSaving(false);
      if (replaceInputRef.current) replaceInputRef.current.value = '';
    }
  };

  const handleDelete = async (item: MediaItem) => {
    try {
      const res = await authFetch(`/api/cms/media/${item.id}`, { method: 'DELETE' });
      const data = await res.json();
      if (res.status === 409) {
        setUsageError({ item, references: data.references ?? [] });
        return;
      }
      if (!res.ok) throw new Error(data.error || 'Delete failed.');
      toast.success('Image deleted.');
      await loadMedia();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Delete failed.');
    }
  };

  const copyUrl = (url: string) => {
    navigator.clipboard?.writeText(url);
    toast.success('Image URL copied.');
  };

  return (
    <div>
      <SectionHeader
        title="Media Library"
        description="Upload, search, replace, and optimize JPEG, PNG, WebP, and AVIF images (max 5 MB each)."
        actions={
          <>
            <input
              ref={uploadInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif"
              multiple
              className="hidden"
              onChange={handleMultiUpload}
            />
            <Button loading={uploading} onClick={() => uploadInputRef.current?.click()}>
              <Upload className="w-4 h-4" />
              Upload Images
            </Button>
          </>
        }
      />

      <div className="flex flex-col sm:flex-row gap-3 mb-5">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <Input
            placeholder="Search by filename, alt text, or caption..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select
          className="sm:w-44"
          value={sourceFilter}
          onChange={(e) => setSourceFilter(e.target.value as 'all' | 'uploaded' | 'static')}
        >
          <option value="all">All Media</option>
          <option value="uploaded">CMS Uploads</option>
          <option value="static">Repository Assets</option>
        </Select>
      </div>

      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          {Array.from({ length: 10 }).map((_, i) => (
            <div key={i} className="aspect-square bg-stone-100 rounded-xl animate-pulse" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={ImageIcon}
          title="No media items found"
          description="Upload images to use across pages, articles, artists, events, and galleries."
          action={<Button onClick={() => uploadInputRef.current?.click()}>Upload Images</Button>}
        />
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          {items.map((item) => (
            <Card key={item.id} className="overflow-hidden flex flex-col">
              <div className="aspect-square bg-[#F8F6F2] border-b border-stone-200 overflow-hidden">
                <img
                  src={item.url}
                  alt={item.altText || item.filename}
                  className="w-full h-full object-cover"
                  loading="lazy"
                />
              </div>
              <div className="p-2.5 flex-1 flex flex-col justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold text-[#292929] truncate" title={item.filename}>
                    {item.filename}
                  </p>
                  <p className="text-[11px] text-stone-500 mt-0.5">
                    {formatBytes(item.fileSize)} • {item.isExternal ? 'Asset' : 'Uploaded'}
                  </p>
                </div>
                <div className="flex items-center justify-between pt-1.5 border-t border-stone-100">
                  <Button size="icon" variant="ghost" title="Copy URL" onClick={() => copyUrl(item.url)}>
                    <Copy className="w-3.5 h-3.5" />
                  </Button>
                  <Button size="icon" variant="ghost" title="Edit / Replace" onClick={() => openEdit(item)}>
                    <Pencil className="w-3.5 h-3.5" />
                  </Button>
                  {isEditorPlus && (
                    <Button
                      size="icon"
                      variant="ghost"
                      className="text-red-600 hover:bg-red-50"
                      title="Delete"
                      onClick={() => handleDelete(item)}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={editing !== null}
        onClose={() => setEditing(null)}
        title={`Edit Media: ${editing?.filename}`}
        maxWidth="max-w-lg"
        footer={
          <>
            <Button variant="outline" onClick={() => setEditing(null)}>
              Cancel
            </Button>
            <Button onClick={handleSaveMeta} loading={saving}>
              Save Details
            </Button>
          </>
        }
      >
        {editing && (
          <div className="space-y-4">
            <div className="aspect-[16/10] bg-[#F8F6F2] rounded-xl border border-stone-200 overflow-hidden flex items-center justify-center p-2">
              <img src={editing.url} alt={editing.altText} className="max-w-full max-h-full object-contain" />
            </div>

            <div className="flex items-center justify-between p-3 rounded-lg bg-[#F8F6F2] border border-stone-200">
              <span className="text-xs text-stone-600 truncate mr-3">{editing.url}</span>
              <input
                ref={replaceInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif"
                className="hidden"
                onChange={handleReplaceFile}
              />
              <Button size="sm" variant="secondary" loading={saving} onClick={() => replaceInputRef.current?.click()}>
                <RefreshCw className="w-3.5 h-3.5" />
                Replace File
              </Button>
            </div>

            <Field label="Filename">
              <Input
                value={editForm.filename}
                onChange={(e) => setEditForm({ ...editForm, filename: e.target.value })}
              />
            </Field>
            <Field label="Alt Text (SEO & Accessibility)">
              <Input
                value={editForm.altText}
                onChange={(e) => setEditForm({ ...editForm, altText: e.target.value })}
              />
            </Field>
            <Field label="Caption">
              <Textarea
                value={editForm.caption}
                onChange={(e) => setEditForm({ ...editForm, caption: e.target.value })}
              />
            </Field>
          </div>
        )}
      </Modal>

      <Modal
        open={usageError !== null}
        onClose={() => setUsageError(null)}
        title="Image Is Currently In Use"
        maxWidth="max-w-md"
        footer={<Button onClick={() => setUsageError(null)}>Got It</Button>}
      >
        <div className="space-y-3">
          <div className="flex items-start gap-2.5 text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-3 text-xs">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <p>
              <strong>{usageError?.item.filename}</strong> cannot be deleted yet because it is referenced by the items below. Replace or remove it first.
            </p>
          </div>
          <ul className="space-y-1 text-xs text-stone-700 list-disc pl-5 max-h-48 overflow-y-auto">
            {usageError?.references.map((ref, idx) => (
              <li key={idx}>{ref}</li>
            ))}
          </ul>
        </div>
      </Modal>
    </div>
  );
}
