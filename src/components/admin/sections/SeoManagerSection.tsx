'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  Globe,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { authFetch } from '@/lib/firebase';
import { SeoEditorModal, type SeoRecord } from '../SeoEditorModal';
import {
  Button,
  Card,
  Field,
  Input,
  SectionHeader,
  Select,
  StatusBadge,
  Switch,
} from '../ui';

interface SeoTarget {
  entityType: SeoRecord['entityType'];
  entityKey: string;
  label: string;
  status: string;
}

interface SeoAudit {
  missingMetaDescriptions: { entityType: string; entityKey: string; label: string }[];
  duplicateTitles: { title: string; items: string[] }[];
  missingAltText: { source: string; label: string }[];
}

interface RedirectRule {
  id: number;
  sourcePath: string;
  destinationPath: string;
  statusCode: number;
  active: boolean;
}

export function SeoManagerSection() {
  const [tab, setTab] = useState<'entries' | 'audit' | 'redirects' | 'sitemaps'>('entries');
  const [seoRows, setSeoRows] = useState<SeoRecord[]>([]);
  const [targets, setTargets] = useState<SeoTarget[]>([]);
  const [audit, setAudit] = useState<SeoAudit>({
    missingMetaDescriptions: [],
    duplicateTitles: [],
    missingAltText: [],
  });
  const [redirects, setRedirects] = useState<RedirectRule[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingTarget, setEditingTarget] = useState<SeoTarget | null>(null);

  const [newRedirect, setNewRedirect] = useState({
    sourcePath: '',
    destinationPath: '',
    statusCode: 301 as 301 | 302,
  });

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [seoRes, redRes] = await Promise.all([
        authFetch('/api/cms/seo'),
        authFetch('/api/cms/redirects'),
      ]);
      if (seoRes.ok) {
        const sd = await seoRes.json();
        setSeoRows(sd.items ?? []);
        setTargets(sd.targets ?? []);
        setAudit(sd.audit ?? { missingMetaDescriptions: [], duplicateTitles: [], missingAltText: [] });
      }
      if (redRes.ok) {
        const rd = await redRes.json();
        setRedirects(rd.items ?? []);
      }
    } catch {
      toast.error('Failed to load SEO Manager data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const seoMap = new Map<string, SeoRecord>();
  for (const r of seoRows) {
    seoMap.set(`${r.entityType}:${r.entityKey}`, r);
  }

  const handleAddRedirect = async () => {
    if (!newRedirect.sourcePath.trim() || !newRedirect.destinationPath.trim()) {
      toast.error('Both source and destination paths are required.');
      return;
    }
    try {
      const res = await authFetch('/api/cms/redirects', {
        method: 'POST',
        body: JSON.stringify(newRedirect),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to add redirect.');
      toast.success('Redirect created.');
      setNewRedirect({ sourcePath: '', destinationPath: '', statusCode: 301 });
      await loadAll();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to add redirect.');
    }
  };

  const toggleRedirect = async (rule: RedirectRule) => {
    try {
      const res = await authFetch(`/api/cms/redirects/${rule.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ active: !rule.active }),
      });
      if (!res.ok) throw new Error('Update failed.');
      await loadAll();
    } catch {
      toast.error('Failed to toggle redirect.');
    }
  };

  const deleteRedirect = async (id: number) => {
    try {
      const res = await authFetch(`/api/cms/redirects/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Delete failed.');
      toast.success('Redirect deleted.');
      await loadAll();
    } catch {
      toast.error('Failed to delete redirect.');
    }
  };

  const totalIssues =
    audit.missingMetaDescriptions.length +
    audit.duplicateTitles.length +
    audit.missingAltText.length;

  return (
    <div>
      <SectionHeader
        title="SEO Manager"
        description="Manage meta titles, descriptions, Open Graph tags, JSON-LD schema, redirects, and technical SEO audits."
      />

      <div className="flex flex-wrap gap-2 mb-5">
        {[
          { id: 'entries', label: `All Pages & Entities (${targets.length})` },
          { id: 'audit', label: `Technical SEO Audit (${totalIssues})` },
          { id: 'redirects', label: `Redirects (${redirects.length})` },
          { id: 'sitemaps', label: 'Sitemap & Robots' },
        ].map((t) => (
          <Button
            key={t.id}
            size="sm"
            variant={tab === t.id ? 'primary' : 'outline'}
            onClick={() => setTab(t.id as typeof tab)}
          >
            {t.label}
          </Button>
        ))}
      </div>

      {loading ? (
        <div className="h-48 bg-stone-100 rounded-xl animate-pulse" />
      ) : tab === 'entries' ? (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[#F8F6F2] text-left text-xs uppercase tracking-wide text-stone-500 border-b border-stone-200">
                <tr>
                  <th className="px-5 py-3">Target</th>
                  <th className="px-4 py-3">SEO Title</th>
                  <th className="px-4 py-3">Meta Description</th>
                  <th className="px-4 py-3">Index</th>
                  <th className="px-5 py-3 text-right">Edit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {targets.map((target) => {
                  const seo = seoMap.get(`${target.entityType}:${target.entityKey}`);
                  return (
                    <tr key={`${target.entityType}:${target.entityKey}`} className="hover:bg-[#F8F6F2]/50">
                      <td className="px-5 py-3">
                        <p className="font-semibold text-[#292929]">{target.label}</p>
                        <p className="text-xs text-stone-500 capitalize">
                          {target.entityType} / {target.entityKey}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-xs text-stone-700 max-w-[200px] truncate">
                        {seo?.seoTitle || <span className="text-stone-400 italic">Default</span>}
                      </td>
                      <td className="px-4 py-3 text-xs text-stone-700 max-w-[260px] truncate">
                        {seo?.metaDescription || (
                          <span className="text-amber-600 font-medium">Missing</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`text-xs font-medium px-2 py-0.5 rounded-full border ${
                            seo?.robotsIndex === false
                              ? 'bg-amber-50 text-amber-800 border-amber-200'
                              : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          }`}
                        >
                          {seo?.robotsIndex === false ? 'noindex' : 'index'}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-right">
                        <Button size="sm" variant="outline" onClick={() => setEditingTarget(target)}>
                          <Pencil className="w-3.5 h-3.5" />
                          Optimize
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      ) : tab === 'audit' ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <Card className="p-5">
            <div className="flex items-center gap-2 mb-3">
              {audit.missingMetaDescriptions.length > 0 ? (
                <AlertTriangle className="w-4 h-4 text-amber-600" />
              ) : (
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              )}
              <h4 className="font-semibold text-sm text-[#292929]">
                Missing Meta Descriptions ({audit.missingMetaDescriptions.length})
              </h4>
            </div>
            <div className="space-y-2 max-h-80 overflow-y-auto">
              {audit.missingMetaDescriptions.length === 0 ? (
                <p className="text-xs text-emerald-700">Every tracked page and item has a meta description.</p>
              ) : (
                audit.missingMetaDescriptions.map((m) => (
                  <div
                    key={`${m.entityType}:${m.entityKey}`}
                    className="flex items-center justify-between gap-2 text-xs p-2 rounded-lg bg-[#F8F6F2]"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-[#292929] truncate">{m.label}</p>
                      <p className="text-stone-500 capitalize">{m.entityType}</p>
                    </div>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() =>
                        setEditingTarget({ ...m, status: 'published', entityType: m.entityType as SeoRecord['entityType'] })
                      }
                    >
                      Fix
                    </Button>
                  </div>
                ))
              )}
            </div>
          </Card>

          <Card className="p-5">
            <div className="flex items-center gap-2 mb-3">
              {audit.duplicateTitles.length > 0 ? (
                <AlertTriangle className="w-4 h-4 text-amber-600" />
              ) : (
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              )}
              <h4 className="font-semibold text-sm text-[#292929]">
                Duplicate SEO Titles ({audit.duplicateTitles.length})
              </h4>
            </div>
            <div className="space-y-2 max-h-80 overflow-y-auto">
              {audit.duplicateTitles.length === 0 ? (
                <p className="text-xs text-emerald-700">No duplicate SEO titles detected.</p>
              ) : (
                audit.duplicateTitles.map((d) => (
                  <div key={d.title} className="text-xs p-2 rounded-lg bg-amber-50 border border-amber-200">
                    <p className="font-semibold text-amber-900">{d.title}</p>
                    <p className="text-amber-800 mt-0.5">{d.items.join(', ')}</p>
                  </div>
                ))
              )}
            </div>
          </Card>

          <Card className="p-5">
            <div className="flex items-center gap-2 mb-3">
              {audit.missingAltText.length > 0 ? (
                <AlertTriangle className="w-4 h-4 text-amber-600" />
              ) : (
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              )}
              <h4 className="font-semibold text-sm text-[#292929]">
                Missing Image Alt Text ({audit.missingAltText.length})
              </h4>
            </div>
            <div className="space-y-2 max-h-80 overflow-y-auto">
              {audit.missingAltText.length === 0 ? (
                <p className="text-xs text-emerald-700">All paintings, articles, and media include alt text.</p>
              ) : (
                audit.missingAltText.map((a, i) => (
                  <div key={i} className="text-xs p-2 rounded-lg bg-[#F8F6F2]">
                    <span className="uppercase text-[10px] font-bold text-[#7B302F] mr-1.5">{a.source}</span>
                    <span className="text-[#292929]">{a.label}</span>
                  </div>
                ))
              )}
            </div>
          </Card>
        </div>
      ) : tab === 'redirects' ? (
        <div className="space-y-4">
          <Card className="p-5">
            <h4 className="text-sm font-semibold text-[#292929] mb-3">Add 301 / 302 Redirect</h4>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
              <Field label="Old Path">
                <Input
                  placeholder="/old-page"
                  value={newRedirect.sourcePath}
                  onChange={(e) => setNewRedirect({ ...newRedirect, sourcePath: e.target.value })}
                />
              </Field>
              <Field label="Destination URL or Path">
                <Input
                  placeholder="/new-page"
                  value={newRedirect.destinationPath}
                  onChange={(e) => setNewRedirect({ ...newRedirect, destinationPath: e.target.value })}
                />
              </Field>
              <Field label="Redirect Type">
                <Select
                  value={newRedirect.statusCode}
                  onChange={(e) =>
                    setNewRedirect({ ...newRedirect, statusCode: Number(e.target.value) as 301 | 302 })
                  }
                >
                  <option value={301}>301 Permanent</option>
                  <option value={302}>302 Temporary</option>
                </Select>
              </Field>
              <Button onClick={handleAddRedirect}>
                <Plus className="w-4 h-4" />
                Add Redirect
              </Button>
            </div>
          </Card>

          <Card className="overflow-hidden">
            <div className="divide-y divide-stone-100">
              {redirects.length === 0 ? (
                <p className="p-6 text-center text-sm text-stone-500">No redirects configured yet.</p>
              ) : (
                redirects.map((r) => (
                  <div key={r.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-2 text-sm min-w-0">
                      <code className="px-2 py-0.5 rounded bg-stone-100 text-[#292929] text-xs">{r.sourcePath}</code>
                      <ArrowRight className="w-4 h-4 text-stone-400 shrink-0" />
                      <code className="px-2 py-0.5 rounded bg-[#F8F6F2] text-[#7B302F] text-xs truncate">
                        {r.destinationPath}
                      </code>
                      <StatusBadge status={r.statusCode === 301 ? 'published' : 'scheduled'} />
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <Switch
                        checked={r.active}
                        onChange={() => toggleRedirect(r)}
                        label={r.active ? 'Active' : 'Paused'}
                      />
                      <Button size="icon" variant="ghost" className="text-red-600" onClick={() => deleteRedirect(r.id)}>
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </Card>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Card className="p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Globe className="w-5 h-5 text-[#7B302F]" />
              <h4 className="font-semibold text-[#292929]">Dynamic XML Sitemap</h4>
            </div>
            <p className="text-xs text-stone-600 leading-relaxed">
              Automatically generated from all published pages, artists, paintings, articles, and gallery image entries marked as indexable.
            </p>
            <a
              href="/sitemap.xml"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#7B302F] hover:underline"
            >
              Open /sitemap.xml
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </Card>
          <Card className="p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Globe className="w-5 h-5 text-[#7B302F]" />
              <h4 className="font-semibold text-[#292929]">Robots Directives</h4>
            </div>
            <p className="text-xs text-stone-600 leading-relaxed">
              Excludes <code>/admin</code> and <code>/api/</code> routes while pointing crawlers to the canonical sitemap at{' '}
              <code>https://www.barnapatspectrum.org.np/sitemap.xml</code>.
            </p>
            <a
              href="/robots.txt"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#7B302F] hover:underline"
            >
              Open /robots.txt
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </Card>
        </div>
      )}

      {editingTarget && (
        <SeoEditorModal
          open={true}
          onClose={() => setEditingTarget(null)}
          entityType={editingTarget.entityType}
          entityKey={editingTarget.entityKey}
          label={editingTarget.label}
          initial={seoMap.get(`${editingTarget.entityType}:${editingTarget.entityKey}`) ?? null}
          onSaved={() => loadAll()}
        />
      )}
    </div>
  );
}
