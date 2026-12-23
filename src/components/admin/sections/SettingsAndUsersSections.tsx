'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Mail, Save, Shield, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { authFetch } from '@/lib/firebase';
import {
  Button,
  Card,
  Field,
  Input,
  SectionHeader,
  Select,
  StatusBadge,
  Textarea,
} from '../ui';

interface SettingsBundle {
  contact: Record<string, string>;
  social: Record<string, string>;
  general: Record<string, string>;
  seo_defaults: Record<string, string>;
}

interface ContactMsg {
  id: number;
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
  status: string;
  createdAt: string;
}

function useSiteSettings() {
  const [settings, setSettings] = useState<SettingsBundle>({
    contact: {},
    social: {},
    general: {},
    seo_defaults: {},
  });
  const [messages, setMessages] = useState<ContactMsg[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await authFetch('/api/cms/settings');
      if (!res.ok) throw new Error('Failed to load settings.');
      const data = await res.json();
      setSettings({
        contact: (data.settings?.contact ?? {}) as Record<string, string>,
        social: (data.settings?.social ?? {}) as Record<string, string>,
        general: (data.settings?.general ?? {}) as Record<string, string>,
        seo_defaults: (data.settings?.seo_defaults ?? {}) as Record<string, string>,
      });
      setMessages(data.messages ?? []);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to load settings.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const saveGroup = async (key: keyof SettingsBundle, value: Record<string, string>) => {
    setSaving(true);
    try {
      const res = await authFetch('/api/cms/settings', {
        method: 'PATCH',
        body: JSON.stringify({ settingKey: key, settingValue: value }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Save failed.');
      setSettings((prev) => ({ ...prev, [key]: value }));
      toast.success('Settings saved and published.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Save failed.');
    } finally {
      setSaving(false);
    }
  };

  return { settings, setSettings, messages, loading, saving, saveGroup, reload: load };
}

export function ContactSettingsSection() {
  const { settings, setSettings, loading, saving, saveGroup } = useSiteSettings();
  const c = settings.contact;

  const setField = (k: string, v: string) =>
    setSettings((prev) => ({ ...prev, contact: { ...prev.contact, [k]: v } }));

  if (loading) return <div className="h-48 bg-stone-100 rounded-xl animate-pulse" />;

  return (
    <div>
      <SectionHeader
        title="Contact Information"
        description="Update association email, phone, address, office hours, and map embed link used across the website."
        actions={
          <Button loading={saving} onClick={() => saveGroup('contact', c)}>
            <Save className="w-4 h-4" />
            Save Contact Info
          </Button>
        }
      />
      <Card className="p-6 space-y-4 max-w-3xl">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Public Email">
            <Input value={c.email || ''} onChange={(e) => setField('email', e.target.value)} />
          </Field>
          <Field label="Phone Number">
            <Input value={c.phone || ''} onChange={(e) => setField('phone', e.target.value)} />
          </Field>
          <Field label="Office Address">
            <Input value={c.address || ''} onChange={(e) => setField('address', e.target.value)} />
          </Field>
          <Field label="Office Hours">
            <Input value={c.officeHours || ''} onChange={(e) => setField('officeHours', e.target.value)} />
          </Field>
        </div>
        <Field label="Google Maps URL or Share Link">
          <Input value={c.mapUrl || ''} onChange={(e) => setField('mapUrl', e.target.value)} />
        </Field>
      </Card>
    </div>
  );
}

export function SocialSettingsSection() {
  const { settings, setSettings, loading, saving, saveGroup } = useSiteSettings();
  const s = settings.social;

  const setField = (k: string, v: string) =>
    setSettings((prev) => ({ ...prev, social: { ...prev.social, [k]: v } }));

  if (loading) return <div className="h-48 bg-stone-100 rounded-xl animate-pulse" />;

  return (
    <div>
      <SectionHeader
        title="Social Media Links"
        description="Manage official social media profiles displayed in the footer and structured data."
        actions={
          <Button loading={saving} onClick={() => saveGroup('social', s)}>
            <Save className="w-4 h-4" />
            Save Social Links
          </Button>
        }
      />
      <Card className="p-6 space-y-4 max-w-3xl">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Facebook Page URL">
            <Input value={s.facebook || ''} onChange={(e) => setField('facebook', e.target.value)} />
          </Field>
          <Field label="Instagram URL">
            <Input value={s.instagram || ''} onChange={(e) => setField('instagram', e.target.value)} />
          </Field>
          <Field label="YouTube Channel URL">
            <Input value={s.youtube || ''} onChange={(e) => setField('youtube', e.target.value)} />
          </Field>
          <Field label="X / Twitter URL">
            <Input value={s.twitter || ''} onChange={(e) => setField('twitter', e.target.value)} />
          </Field>
          <Field label="LinkedIn URL">
            <Input value={s.linkedin || ''} onChange={(e) => setField('linkedin', e.target.value)} />
          </Field>
          <Field label="WhatsApp / Viber Link">
            <Input value={s.whatsapp || ''} onChange={(e) => setField('whatsapp', e.target.value)} />
          </Field>
        </div>
      </Card>
    </div>
  );
}

export function GeneralSettingsSection() {
  const { settings, setSettings, messages, loading, saving, saveGroup, reload } = useSiteSettings();
  const g = settings.general;
  const seo = settings.seo_defaults;

  const updateMsgStatus = async (messageId: number, status: string) => {
    try {
      const res = await authFetch('/api/cms/settings', {
        method: 'PATCH',
        body: JSON.stringify({ messageId, status }),
      });
      if (!res.ok) throw new Error('Update failed.');
      await reload();
    } catch {
      toast.error('Failed to update message status.');
    }
  };

  const deleteMsg = async (messageId: number) => {
    try {
      const res = await authFetch('/api/cms/settings', {
        method: 'DELETE',
        body: JSON.stringify({ messageId }),
      });
      if (!res.ok) throw new Error('Delete failed.');
      toast.success('Message deleted.');
      await reload();
    } catch {
      toast.error('Failed to delete message.');
    }
  };

  if (loading) return <div className="h-48 bg-stone-100 rounded-xl animate-pulse" />;

  return (
    <div className="space-y-8">
      <div>
        <SectionHeader
          title="Website Settings & Inbox"
          description="Global site identity, SEO defaults, and incoming contact form inquiries."
        />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#292929]">General Identity</h3>
              <Button size="sm" loading={saving} onClick={() => saveGroup('general', g)}>
                <Save className="w-3.5 h-3.5" />
                Save
              </Button>
            </div>
            <Field label="Site Name">
              <Input
                value={g.siteName || ''}
                onChange={(e) =>
                  setSettings((prev) => ({ ...prev, general: { ...prev.general, siteName: e.target.value } }))
                }
              />
            </Field>
            <Field label="Tagline">
              <Input
                value={g.tagline || ''}
                onChange={(e) =>
                  setSettings((prev) => ({ ...prev, general: { ...prev.general, tagline: e.target.value } }))
                }
              />
            </Field>
            <Field label="Registration / Affiliation Note">
              <Input
                value={g.registrationText || ''}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    general: { ...prev.general, registrationText: e.target.value },
                  }))
                }
              />
            </Field>
          </Card>

          <Card className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#292929]">Default SEO Metadata</h3>
              <Button size="sm" loading={saving} onClick={() => saveGroup('seo_defaults', seo)}>
                <Save className="w-3.5 h-3.5" />
                Save
              </Button>
            </div>
            <Field label="Canonical Site URL">
              <Input
                value={seo.siteUrl || ''}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    seo_defaults: { ...prev.seo_defaults, siteUrl: e.target.value },
                  }))
                }
                placeholder="https://www.barnapatspectrum.org.np"
              />
            </Field>
            <Field label="Default Meta Title">
              <Input
                value={seo.defaultTitle || ''}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    seo_defaults: { ...prev.seo_defaults, defaultTitle: e.target.value },
                  }))
                }
              />
            </Field>
            <Field label="Default Meta Description">
              <Textarea
                value={seo.defaultDescription || ''}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    seo_defaults: { ...prev.seo_defaults, defaultDescription: e.target.value },
                  }))
                }
              />
            </Field>
          </Card>
        </div>
      </div>

      <div>
        <div className="flex items-center gap-2 mb-3">
          <Mail className="w-5 h-5 text-[#7B302F]" />
          <h3 className="text-lg font-bold text-[#292929] font-heading">
            Contact Messages Inbox ({messages.length})
          </h3>
        </div>
        <Card className="divide-y divide-stone-100">
          {messages.length === 0 ? (
            <p className="p-8 text-center text-sm text-stone-500">No messages submitted yet.</p>
          ) : (
            messages.map((msg) => (
              <div key={msg.id} className="p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-semibold text-sm text-[#292929]">{msg.name}</span>
                    <span className="text-xs text-stone-500">{msg.email}</span>
                    {msg.phone && <span className="text-xs text-stone-500">• {msg.phone}</span>}
                    <StatusBadge status={msg.status} />
                  </div>
                  {msg.subject && <p className="text-xs font-medium text-[#7B302F]">{msg.subject}</p>}
                  <p className="text-sm text-stone-700 whitespace-pre-wrap">{msg.message}</p>
                  <p className="text-[11px] text-stone-400">
                    {new Date(msg.createdAt).toLocaleString()}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Select
                    className="py-1 text-xs w-28"
                    value={msg.status}
                    onChange={(e) => updateMsgStatus(msg.id, e.target.value)}
                  >
                    <option value="unread">Unread</option>
                    <option value="read">Read</option>
                    <option value="replied">Replied</option>
                  </Select>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="text-red-600"
                    onClick={() => deleteMsg(msg.id)}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            ))
          )}
        </Card>
      </div>
    </div>
  );
}

interface CmsUser {
  id: number;
  email: string;
  displayName: string;
  avatarUrl: string | null;
  role: string;
  status: string;
  lastLoginAt: string | null;
}

interface AuditLogRow {
  id: number;
  userEmail: string;
  action: string;
  entityType: string;
  entityLabel: string;
  details: string;
  createdAt: string;
}

export function UsersSection() {
  const [users, setUsers] = useState<CmsUser[]>([]);
  const [logs, setLogs] = useState<AuditLogRow[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await authFetch('/api/cms/users');
      if (!res.ok) throw new Error('Super Admin access required.');
      const data = await res.json();
      setUsers(data.items ?? []);
      setLogs(data.logs ?? []);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to load users.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const updateUser = async (userId: number, patch: { role?: string; status?: string }) => {
    try {
      const res = await authFetch('/api/cms/users', {
        method: 'PATCH',
        body: JSON.stringify({ userId, ...patch }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Update failed.');
      toast.success('User permissions updated.');
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Update failed.');
    }
  };

  if (loading) return <div className="h-48 bg-stone-100 rounded-xl animate-pulse" />;

  return (
    <div className="space-y-8">
      <div>
        <SectionHeader
          title="Users & Permissions"
          description="Assign Super Admin, Editor, or Author roles and review recent CMS activity logs."
        />
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[#F8F6F2] text-left text-xs uppercase tracking-wide text-stone-500 border-b border-stone-200">
                <tr>
                  <th className="px-5 py-3">User</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Account Status</th>
                  <th className="px-5 py-3">Last Login</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="px-5 py-3">
                      <p className="font-semibold text-[#292929]">{u.displayName || u.email}</p>
                      <p className="text-xs text-stone-500">{u.email}</p>
                    </td>
                    <td className="px-4 py-3">
                      <Select
                        className="py-1 text-xs w-36"
                        value={u.role}
                        onChange={(e) => updateUser(u.id, { role: e.target.value })}
                      >
                        <option value="super_admin">Super Admin</option>
                        <option value="editor">Editor</option>
                        <option value="author">Author</option>
                      </Select>
                    </td>
                    <td className="px-4 py-3">
                      <Select
                        className="py-1 text-xs w-28"
                        value={u.status}
                        onChange={(e) => updateUser(u.id, { status: e.target.value })}
                      >
                        <option value="active">Active</option>
                        <option value="disabled">Disabled</option>
                      </Select>
                    </td>
                    <td className="px-5 py-3 text-xs text-stone-500">
                      {u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleString() : 'Never'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>

      <div>
        <div className="flex items-center gap-2 mb-3">
          <Shield className="w-5 h-5 text-[#7B302F]" />
          <h3 className="text-lg font-bold text-[#292929] font-heading">Activity Logs</h3>
        </div>
        <Card className="divide-y divide-stone-100 max-h-[420px] overflow-y-auto">
          {logs.map((log) => (
            <div key={log.id} className="px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
              <div>
                <span className="font-semibold text-[#7B302F] capitalize">{log.action}</span>{' '}
                <span className="text-stone-600">{log.entityType}</span>:{' '}
                <span className="font-medium text-[#292929]">{log.entityLabel}</span>
                {log.details && <span className="text-stone-400"> ({log.details})</span>}
              </div>
              <div className="text-stone-400 shrink-0">
                {log.userEmail} • {new Date(log.createdAt).toLocaleString()}
              </div>
            </div>
          ))}
        </Card>
      </div>
    </div>
  );
}
