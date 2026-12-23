'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Check, Image as ImageIcon, Search, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { authFetch } from '@/lib/firebase';
import { Button, Input, Modal, cn } from './ui';

export interface MediaItem {
  id: number;
  filename: string;
  originalName: string;
  mimeType: string;
  fileSize: number;
  url: string;
  altText: string;
  caption: string;
  isExternal: boolean;
  createdAt: string;
}

export function MediaPicker({
  open,
  onClose,
  onSelect,
  title = 'Select or Upload Image',
}: {
  open: boolean;
  onClose: () => void;
  onSelect: (item: MediaItem) => void;
  title?: string;
}) {
  const [items, setItems] = useState<MediaItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<MediaItem | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const loadMedia = useCallback(async () => {
    setLoading(true);
    try {
      const qs = search.trim() ? `?q=${encodeURIComponent(search.trim())}` : '';
      const res = await authFetch(`/api/cms/media${qs}`);
      if (!res.ok) throw new Error('Failed to load media.');
      const data = await res.json();
      setItems(data.items ?? []);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to load media library.');
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    if (open) {
      setSelected(null);
      loadMedia();
    }
  }, [open, loadMedia]);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('altText', file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' '));
      const res = await authFetch('/api/cms/media', { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Upload failed.');
      toast.success('Image uploaded successfully.');
      setItems((prev) => [data.item, ...prev]);
      setSelected(data.item);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      subtitle="Choose an image from the library or upload a new JPEG, PNG, WebP, or AVIF (max 5 MB)."
      maxWidth="max-w-4xl"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            onClick={() => {
              if (selected) onSelect(selected);
            }}
            disabled={!selected}
          >
            Use Selected Image
          </Button>
        </>
      }
    >
      <div className="flex flex-col sm:flex-row gap-3 mb-4">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <Input
            placeholder="Search by filename, alt text, or caption..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <input
          ref={fileRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/avif"
          className="hidden"
          onChange={handleUpload}
        />
        <Button
          variant="secondary"
          loading={uploading}
          onClick={() => fileRef.current?.click()}
        >
          <Upload className="w-4 h-4" />
          Upload New Image
        </Button>
      </div>

      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="aspect-square rounded-lg bg-stone-100 animate-pulse" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="py-12 text-center text-sm text-stone-500 border border-dashed border-stone-300 rounded-xl">
          <ImageIcon className="w-8 h-8 mx-auto text-stone-400 mb-2" />
          No matching images found. Upload one to get started.
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {items.map((item) => {
            const isSelected = selected?.id === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelected(item)}
                className={cn(
                  'group relative text-left rounded-lg border overflow-hidden transition bg-[#F8F6F2]',
                  isSelected
                    ? 'border-[#7B302F] ring-2 ring-[#7B302F]/30'
                    : 'border-stone-200 hover:border-stone-400'
                )}
              >
                <div className="aspect-square w-full overflow-hidden bg-stone-100">
                  <img
                    src={item.url}
                    alt={item.altText || item.filename}
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                </div>
                <div className="px-2 py-1.5 bg-white">
                  <p className="text-[11px] font-medium text-[#292929] truncate">
                    {item.filename}
                  </p>
                </div>
                {isSelected && (
                  <span className="absolute top-2 right-2 w-6 h-6 rounded-full bg-[#7B302F] text-white flex items-center justify-center shadow">
                    <Check className="w-3.5 h-3.5" />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </Modal>
  );
}
