'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Image as ImageIcon, Pencil, Plus, Trash2, Users } from 'lucide-react';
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

interface BoardMember {
  id: number;
  name: string;
  position: string;
  category: string;
  subRole: string;
  location: string;
  image: string;
  shortBio: string;
  fullBio: string;
  experience: string;
  socialLinks: { facebook?: string; instagram?: string; website?: string; linkedin?: string };
  displayOrder: number;
  featured: boolean;
  status: string;
}

const POSITIONS = [
  'President',
  'Vice President',
  'Secretary',
  'Joint Secretary',
  'Treasurer',
  'Board Member',
  'Founding Advisor',
  'Legal Advisor',
];

export function BoardSection() {
  const [items, setItems] = useState<BoardMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<BoardMember | null>(null);
  const [creating, setCreating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [mediaOpen, setMediaOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<BoardMember | null>(null);
  const [filterCat, setFilterCat] = useState<'all' | 'executive' | 'advisor'>('all');

  const [form, setForm] = useState({
    name: '',
    position: 'Board Member',
    category: 'executive',
    subRole: '',
    location: 'Kathmandu, Nepal',
    image: '',
    shortBio: '',
    fullBio: '',
    experience: '',
    facebook: '',
    instagram: '',
    website: '',
    linkedin: '',
    displayOrder: 0,
    featured: false,
    status: 'published',
  });

  const loadBoard = useCallback(async () => {
    setLoading(true);
    try {
      const res = await authFetch('/api/cms/board');
      if (!res.ok) throw new Error('Failed to load board members.');
      const data = await res.json();
      setItems(data.items ?? []);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to load board members.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBoard();
  }, [loadBoard]);

  const openCreate = () => {
    setEditing(null);
    setCreating(true);
    setForm({
      name: '',
      position: 'Board Member',
      category: 'executive',
      subRole: '',
      location: 'Kathmandu, Nepal',
      image: '',
      shortBio: '',
      fullBio: '',
      experience: '',
      facebook: '',
      instagram: '',
      website: '',
      linkedin: '',
      displayOrder: items.length,
      featured: false,
      status: 'published',
    });
  };

  const openEdit = (m: BoardMember) => {
    setCreating(false);
    setEditing(m);
    setForm({
      name: m.name,
      position: m.position,
      category: m.category,
      subRole: m.subRole || '',
      location: m.location || '',
      image: m.image || '',
      shortBio: m.shortBio || '',
      fullBio: m.fullBio || '',
      experience: m.experience || '',
      facebook: m.socialLinks?.facebook || '',
      instagram: m.socialLinks?.instagram || '',
      website: m.socialLinks?.website || '',
      linkedin: m.socialLinks?.linkedin || '',
      displayOrder: m.displayOrder ?? 0,
      featured: Boolean(m.featured),
      status: m.status,
    });
  };

  const handleSave = async () => {
    if (!form.name.trim()) {
      toast.error('Full name is required.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        name: form.name,
        position: form.position,
        category: form.category,
        subRole: form.subRole,
        location: form.location,
        image: form.image,
        shortBio: form.shortBio,
        fullBio: form.fullBio,
        experience: form.experience,
        socialLinks: {
          facebook: form.facebook || undefined,
          instagram: form.instagram || undefined,
          website: form.website || undefined,
          linkedin: form.linkedin || undefined,
        },
        displayOrder: Number(form.displayOrder) || 0,
        featured: form.featured,
        status: form.status,
      };
      const res = creating
        ? await authFetch('/api/cms/board', { method: 'POST', body: JSON.stringify(payload) })
        : await authFetch(`/api/cms/board/${editing!.id}`, {
            method: 'PATCH',
            body: JSON.stringify(payload),
          });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save member.');
      toast.success(creating ? 'Member added.' : 'Member updated.');
      setCreating(false);
      setEditing(null);
      await loadBoard();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Save failed.');
    } finally {
      setSaving(false);
    }
  };

  const adjustOrder = async (member: BoardMember, delta: number) => {
    try {
      const res = await authFetch(`/api/cms/board/${member.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ displayOrder: (member.displayOrder ?? 0) + delta }),
      });
      if (!res.ok) throw new Error('Reorder failed.');
      await loadBoard();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to reorder.');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      const res = await authFetch(`/api/cms/board/${deleteTarget.id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Delete failed.');
      toast.success('Member removed.');
      setDeleteTarget(null);
      await loadBoard();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Delete failed.');
    }
  };

  const visible = items.filter((m) => (filterCat === 'all' ? true : m.category === filterCat));

  return (
    <div>
      <SectionHeader
        title="Board Members & Advisors"
        description="Manage the executive committee and advisors shown on the Committee page."
        actions={
          <Button onClick={openCreate}>
            <Plus className="w-4 h-4" />
            Add Member
          </Button>
        }
      />

      <div className="flex gap-2 mb-4">
        {(['all', 'executive', 'advisor'] as const).map((cat) => (
          <Button
            key={cat}
            size="sm"
            variant={filterCat === cat ? 'primary' : 'outline'}
            onClick={() => setFilterCat(cat)}
          >
            {cat === 'all' ? 'All Members' : cat === 'executive' ? 'Executive Committee' : 'Advisors'}
          </Button>
        ))}
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-32 bg-stone-100 rounded-xl animate-pulse" />
          ))}
        </div>
      ) : visible.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No members in this group"
          description="Add executive committee members or founding/legal advisors."
          action={<Button onClick={openCreate}>Add Member</Button>}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {visible.map((m) => (
            <Card key={m.id} className="p-4 flex flex-col justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="w-14 h-14 rounded-full overflow-hidden bg-stone-100 border border-stone-200 shrink-0">
                  {m.image ? (
                    <img src={m.image} alt={m.name} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-stone-400">
                      <Users className="w-5 h-5" />
                    </div>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="font-semibold text-[#292929] truncate">{m.name}</h4>
                    <StatusBadge status={m.status} />
                  </div>
                  <p className="text-xs font-medium text-[#7B302F] mt-0.5">{m.position}</p>
                  <p className="text-xs text-stone-500 mt-0.5 capitalize">
                    {m.category} • Order: {m.displayOrder}
                  </p>
                </div>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-stone-100">
                <div className="flex gap-1">
                  <Button size="icon" variant="ghost" title="Move Earlier" onClick={() => adjustOrder(m, -1)}>
                    <ArrowUp className="w-3.5 h-3.5" />
                  </Button>
                  <Button size="icon" variant="ghost" title="Move Later" onClick={() => adjustOrder(m, 1)}>
                    <ArrowDown className="w-3.5 h-3.5" />
                  </Button>
                </div>
                <div className="flex gap-1">
                  <Button size="sm" variant="outline" onClick={() => openEdit(m)}>
                    <Pencil className="w-3.5 h-3.5" />
                    Edit
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="text-red-600 hover:bg-red-50"
                    onClick={() => setDeleteTarget(m)}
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
        title={creating ? 'Add Board Member / Advisor' : `Edit ${editing?.name}`}
        maxWidth="max-w-2xl"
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
              Save Profile
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Full Name" required>
              <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </Field>
            <Field label="Official Position">
              <Select value={form.position} onChange={(e) => setForm({ ...form, position: e.target.value })}>
                {POSITIONS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Group">
              <Select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                <option value="executive">Executive Committee</option>
                <option value="advisor">Advisor</option>
              </Select>
            </Field>
            <Field label="Display Order">
              <Input
                type="number"
                value={form.displayOrder}
                onChange={(e) => setForm({ ...form, displayOrder: Number(e.target.value) })}
              />
            </Field>
            <Field label="Location">
              <Input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
            </Field>
            <Field label="Status">
              <Select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                <option value="published">Published</option>
                <option value="draft">Draft</option>
                <option value="archived">Archived</option>
              </Select>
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
            <Textarea value={form.fullBio} onChange={(e) => setForm({ ...form, fullBio: e.target.value })} />
          </Field>
          <Field label="Professional Experience">
            <Textarea value={form.experience} onChange={(e) => setForm({ ...form, experience: e.target.value })} />
          </Field>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Facebook URL">
              <Input value={form.facebook} onChange={(e) => setForm({ ...form, facebook: e.target.value })} />
            </Field>
            <Field label="Instagram URL">
              <Input value={form.instagram} onChange={(e) => setForm({ ...form, instagram: e.target.value })} />
            </Field>
            <Field label="LinkedIn URL">
              <Input value={form.linkedin} onChange={(e) => setForm({ ...form, linkedin: e.target.value })} />
            </Field>
            <Field label="Website URL">
              <Input value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} />
            </Field>
          </div>

          <Switch
            checked={form.featured}
            onChange={(v) => setForm({ ...form, featured: v })}
            label="Featured profile"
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

      <ConfirmDialog
        open={deleteTarget !== null}
        title="Delete Member"
        description={`Remove "${deleteTarget?.name}" from the Committee page?`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
