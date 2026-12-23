'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Plus, Save, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { authFetch } from '@/lib/firebase';
import { Button, Card, Input, SectionHeader, Switch } from '../ui';

interface NavRow {
  id?: number;
  label: string;
  href: string;
  sortOrder: number;
  enabled: boolean;
  isExternal: boolean;
}

export function NavigationSection() {
  const [items, setItems] = useState<NavRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadNav = useCallback(async () => {
    setLoading(true);
    try {
      const res = await authFetch('/api/cms/navigation');
      if (!res.ok) throw new Error('Failed to load menu.');
      const data = await res.json();
      setItems(data.items ?? []);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to load navigation.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadNav();
  }, [loadNav]);

  const move = (idx: number, delta: number) => {
    setItems((prev) => {
      const next = [...prev];
      const target = idx + delta;
      if (target < 0 || target >= next.length) return prev;
      [next[idx], next[target]] = [next[target], next[idx]];
      return next.map((it, i) => ({ ...it, sortOrder: i }));
    });
  };

  const handleSave = async () => {
    if (items.some((i) => !i.label.trim() || !i.href.trim())) {
      toast.error('Every menu item needs both a label and a link.');
      return;
    }
    setSaving(true);
    try {
      const res = await authFetch('/api/cms/navigation', {
        method: 'PUT',
        body: JSON.stringify({ items }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save navigation.');
      setItems(data.items ?? []);
      toast.success('Navigation menu updated live.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Save failed.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <SectionHeader
        title="Navigation Menu"
        description="Reorder, rename, add, or hide links in the website header navigation bar."
        actions={
          <>
            <Button
              variant="secondary"
              onClick={() =>
                setItems((prev) => [
                  ...prev,
                  { label: 'New Link', href: '/', sortOrder: prev.length, enabled: true, isExternal: false },
                ])
              }
            >
              <Plus className="w-4 h-4" />
              Add Link
            </Button>
            <Button loading={saving} onClick={handleSave}>
              <Save className="w-4 h-4" />
              Save Menu
            </Button>
          </>
        }
      />

      {loading ? (
        <div className="h-48 bg-stone-100 rounded-xl animate-pulse" />
      ) : (
        <Card className="divide-y divide-stone-100">
          {items.map((item, idx) => (
            <div
              key={idx}
              className="p-4 flex flex-col sm:flex-row sm:items-center gap-3"
            >
              <span className="text-xs font-bold text-[#7B302F] w-6 shrink-0">#{idx + 1}</span>
              <Input
                className="sm:w-48"
                placeholder="Label"
                value={item.label}
                onChange={(e) =>
                  setItems((prev) =>
                    prev.map((it, i) => (i === idx ? { ...it, label: e.target.value } : it))
                  )
                }
              />
              <Input
                className="flex-1"
                placeholder="/gallery or https://..."
                value={item.href}
                onChange={(e) =>
                  setItems((prev) =>
                    prev.map((it, i) => (i === idx ? { ...it, href: e.target.value } : it))
                  )
                }
              />
              <div className="flex items-center gap-3 shrink-0">
                <Switch
                  checked={item.enabled}
                  onChange={(v) =>
                    setItems((prev) =>
                      prev.map((it, i) => (i === idx ? { ...it, enabled: v } : it))
                    )
                  }
                  label="Visible"
                />
                <Switch
                  checked={item.isExternal}
                  onChange={(v) =>
                    setItems((prev) =>
                      prev.map((it, i) => (i === idx ? { ...it, isExternal: v } : it))
                    )
                  }
                  label="New tab"
                />
                <Button size="icon" variant="ghost" onClick={() => move(idx, -1)} disabled={idx === 0}>
                  <ArrowUp className="w-3.5 h-3.5" />
                </Button>
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={() => move(idx, 1)}
                  disabled={idx === items.length - 1}
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </Button>
                <Button
                  size="icon"
                  variant="ghost"
                  className="text-red-600"
                  disabled={items.length <= 1}
                  onClick={() => setItems((prev) => prev.filter((_, i) => i !== idx))}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </Button>
              </div>
            </div>
          ))}
        </Card>
      )}
    </div>
  );
}
