'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import {
  Bell,
  Calendar,
  ExternalLink,
  FileText,
  Frame,
  Globe,
  Image as ImageIcon,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  Newspaper,
  Palette,
  Phone,
  Search,
  Settings,
  Share2,
  Shield,
  UserCircle2,
  Users,
  X,
} from 'lucide-react';
import { Toaster, toast } from 'sonner';
import { auth, authFetch, getSessionToken, logOut, setSessionToken, signInWithGoogle } from '@/lib/firebase';
import { Button, Card, Field, Input, Modal, StatusBadge } from '@/components/admin/ui';
import { OverviewSection } from '@/components/admin/sections/OverviewSection';
import { PagesSection } from '@/components/admin/sections/PagesSection';
import { ArticlesSection } from '@/components/admin/sections/ArticlesSection';
import { BoardSection } from '@/components/admin/sections/BoardSection';
import { EventsSection } from '@/components/admin/sections/EventsSection';
import { ArtistsSection } from '@/components/admin/sections/ArtistsSection';
import { PaintingsSection } from '@/components/admin/sections/PaintingsSection';
import { GalleriesSection } from '@/components/admin/sections/GalleriesSection';
import { MediaLibrarySection } from '@/components/admin/sections/MediaLibrarySection';
import { SeoManagerSection } from '@/components/admin/sections/SeoManagerSection';
import { NavigationSection } from '@/components/admin/sections/NavigationSection';
import {
  ContactSettingsSection,
  GeneralSettingsSection,
  SocialSettingsSection,
  UsersSection,
} from '@/components/admin/sections/SettingsAndUsersSections';

interface Profile {
  id: number;
  uid: string;
  email: string;
  displayName: string;
  avatarUrl: string | null;
  role: 'super_admin' | 'editor' | 'author';
  status: string;
  hasPassword?: boolean;
}

const NAV_ITEMS = [
  { id: 'overview', label: 'Dashboard', icon: LayoutDashboard, minRole: 'author' },
  { id: 'pages', label: 'Pages', icon: FileText, minRole: 'editor' },
  { id: 'articles', label: 'Articles / News', icon: Newspaper, minRole: 'author' },
  { id: 'board', label: 'Board Members & Advisors', icon: Users, minRole: 'editor' },
  { id: 'events', label: 'Events & Activities', icon: Calendar, minRole: 'author' },
  { id: 'artists', label: 'Artists & Members', icon: Palette, minRole: 'editor' },
  { id: 'paintings', label: 'Paintings', icon: Frame, minRole: 'editor' },
  { id: 'galleries', label: 'Visual Art Gallery', icon: Layers, minRole: 'editor' },
  { id: 'media', label: 'Media Library', icon: ImageIcon, minRole: 'author' },
  { id: 'seo', label: 'SEO Manager', icon: Globe, minRole: 'author' },
  { id: 'navigation', label: 'Navigation Menu', icon: Menu, minRole: 'editor' },
  { id: 'contact', label: 'Contact Information', icon: Phone, minRole: 'editor' },
  { id: 'social', label: 'Social Media', icon: Share2, minRole: 'editor' },
  { id: 'users', label: 'Users & Permissions', icon: Shield, minRole: 'super_admin' },
  { id: 'settings', label: 'Settings', icon: Settings, minRole: 'editor' },
] as const;

const ROLE_WEIGHT: Record<string, number> = { author: 1, editor: 2, super_admin: 3 };

export default function AdminDashboardPage() {
  const [authReady, setAuthReady] = useState(false);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);
  const [activeTab, setActiveTab] = useState<string>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [navSearch, setNavSearch] = useState('');
  const [unreadMessages, setUnreadMessages] = useState(0);
  const [accountOpen, setAccountOpen] = useState(false);
  const [displayNameDraft, setDisplayNameDraft] = useState('');
  const [needsSetup, setNeedsSetup] = useState(false);
  const [envConfigured, setEnvConfigured] = useState(false);
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [confirmPasswordInput, setConfirmPasswordInput] = useState('');
  const [submittingCreds, setSubmittingCreds] = useState(false);
  const [currentPasswordDraft, setCurrentPasswordDraft] = useState('');
  const [newPasswordDraft, setNewPasswordDraft] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  const loadUnreadCount = useCallback(async () => {
    try {
      const ov = await authFetch('/api/cms/overview');
      if (ov.ok) {
        const ovData = await ov.json();
        setUnreadMessages(ovData.stats?.unreadMessages ?? 0);
      }
    } catch {
      // Ignore transient badge load failures
    }
  }, []);

  const checkSetupStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/setup');
      const contentType = res.headers.get('content-type') || '';
      if (res.ok && contentType.includes('application/json')) {
        const data = await res.json();
        setNeedsSetup(Boolean(data.needsSetup));
        setEnvConfigured(Boolean(data.envConfigured));
      } else {
        setNeedsSetup(false);
        setEnvConfigured(false);
      }
    } catch {
      setNeedsSetup(false);
      setEnvConfigured(false);
    }
  }, []);

  const syncProfile = useCallback(async () => {
    try {
      const res = await authFetch('/api/auth/me');
      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        setAuthError(`Authentication endpoint returned HTTP ${res.status}. Please check server deployment and database settings.`);
        setProfile(null);
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || 'Could not verify your account.');
        setProfile(null);
        return;
      }
      setAuthError(null);
      setProfile(data.user);
      setDisplayNameDraft(data.user.displayName || '');
      await loadUnreadCount();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to connect to CMS.');
    }
  }, [loadUnreadCount]);

  useEffect(() => {
    checkSetupStatus();
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (user || getSessionToken()) {
        await syncProfile();
      } else {
        setProfile(null);
      }
      setAuthReady(true);
    });
    return () => unsub();
  }, [syncProfile, checkSetupStatus]);

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);

    if (!emailInput.trim() || !passwordInput) {
      setAuthError('Please enter both your email address and password.');
      return;
    }

    if (needsSetup) {
      if (passwordInput.length < 8) {
        setAuthError('Password must be at least 8 characters long.');
        return;
      }
      if (passwordInput !== confirmPasswordInput) {
        setAuthError('Passwords do not match.');
        return;
      }
    }

    setSubmittingCreds(true);
    try {
      const endpoint = needsSetup ? '/api/auth/setup' : '/api/auth/login';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: emailInput.trim(),
          password: passwordInput,
        }),
      });
      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        setAuthError(
          `Authentication service error (HTTP ${res.status}). Make sure the latest changes are deployed and database environment variables (SQL_HOST, SQL_USER, SQL_PASSWORD, SQL_DB_NAME) are configured.`
        );
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || 'Authentication failed.');
        return;
      }
      setSessionToken(data.token);
      setProfile(data.user);
      setDisplayNameDraft(data.user.displayName || '');
      setPasswordInput('');
      setConfirmPasswordInput('');
      setNeedsSetup(false);
      toast.success(needsSetup ? 'Admin account created and signed in.' : 'Signed in successfully.');
      await loadUnreadCount();
    } catch (err) {
      setAuthError(
        err instanceof Error
          ? `Unable to reach the authentication server: ${err.message}`
          : 'Unable to reach the authentication server. Please try again.'
      );
    } finally {
      setSubmittingCreds(false);
    }
  };

  const handleSignIn = async () => {
    setSigningIn(true);
    setAuthError(null);
    try {
      setSessionToken(null);
      await signInWithGoogle();
    } catch (err) {
      const code = (err as { code?: string })?.code;
      if (code === 'auth/unauthorized-domain') {
        const host = typeof window !== 'undefined' ? window.location.hostname : 'this domain';
        setAuthError(
          `Google Sign-In is not yet enabled for "${host}". You can sign in right now using Email & Password above, or add "${host}" in Firebase Console → Authentication → Settings → Authorized domains.`
        );
      } else if (code === 'auth/popup-closed-by-user') {
        setAuthError('Google sign-in popup was closed before completing.');
      } else if (code === 'auth/popup-blocked') {
        setAuthError('Your browser blocked the Google sign-in popup. Please allow popups or use Email & Password above.');
      } else {
        setAuthError(err instanceof Error ? err.message : 'Sign-in cancelled or failed.');
      }
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    await logOut();
    setProfile(null);
    await checkSetupStatus();
    toast.success('Signed out.');
  };

  const handleUpdateAccount = async () => {
    try {
      const res = await authFetch('/api/auth/me', {
        method: 'PATCH',
        body: JSON.stringify({ displayName: displayNameDraft }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Update failed.');
      setProfile(data.user);
      toast.success('Profile updated.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update profile.');
    }
  };

  const handleChangePassword = async () => {
    if (newPasswordDraft.length < 8) {
      toast.error('New password must be at least 8 characters.');
      return;
    }
    setSavingPassword(true);
    try {
      const res = await authFetch('/api/auth/password', {
        method: 'PATCH',
        body: JSON.stringify({
          currentPassword: currentPasswordDraft || undefined,
          newPassword: newPasswordDraft,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update password.');
      setProfile((prev) => (prev ? { ...prev, hasPassword: true } : prev));
      setCurrentPasswordDraft('');
      setNewPasswordDraft('');
      toast.success('Admin password updated.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update password.');
    } finally {
      setSavingPassword(false);
    }
  };

  const allowedNav = useMemo(() => {
    if (!profile) return [];
    const weight = ROLE_WEIGHT[profile.role] ?? 1;
    return NAV_ITEMS.filter(
      (item) =>
        weight >= (ROLE_WEIGHT[item.minRole] ?? 1) &&
        (!navSearch.trim() || item.label.toLowerCase().includes(navSearch.trim().toLowerCase()))
    );
  }, [profile, navSearch]);

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F8F6F2] flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 rounded-full border-4 border-[#E9E0D9] border-t-[#7B302F] animate-spin mx-auto" />
          <p className="text-sm text-stone-600">Loading Spectrum CMS...</p>
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="min-h-screen bg-[#F8F6F2] flex items-center justify-center p-4">
        <Toaster position="top-right" richColors />
        <Card className="w-full max-w-md p-8 space-y-5">
          <div className="text-center space-y-2">
            <img
              src="/images/logo.png"
              alt="Spectrum Art Association"
              className="h-14 w-auto mx-auto object-contain"
            />
            <h1 className="text-2xl font-bold text-[#292929] font-heading">
              Spectrum Art Association
            </h1>
            <p className="text-sm text-stone-500">
              {needsSetup
                ? 'First-Time Admin Account Setup'
                : 'Content Management System & Admin Dashboard'}
            </p>
          </div>

          {needsSetup && (
            <div className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-3">
              No admin password has been set yet. Create your Super Admin email and password below to lock and access the dashboard.
            </div>
          )}

          {!needsSetup && envConfigured && (
            <div className="text-xs text-stone-700 bg-stone-50 border border-stone-200 rounded-lg p-3 text-left">
              Sign in with the <strong>ADMIN_EMAIL</strong> and <strong>ADMIN_PASSWORD</strong> configured in your server environment variables.
            </div>
          )}

          {authError && (
            <div className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg p-3 text-left">
              {authError}
            </div>
          )}

          <form onSubmit={handlePasswordSubmit} className="space-y-3.5 text-left">
            <Field label="Admin Email / Username" required>
              <Input
                type="email"
                autoComplete="username"
                placeholder="you@example.com"
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                required
              />
            </Field>
            <Field label={needsSetup ? 'Create Password (min. 8 characters)' : 'Password'} required>
              <Input
                type="password"
                autoComplete={needsSetup ? 'new-password' : 'current-password'}
                placeholder="••••••••"
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                required
              />
            </Field>
            {needsSetup && (
              <Field label="Confirm Password" required>
                <Input
                  type="password"
                  autoComplete="new-password"
                  placeholder="••••••••"
                  value={confirmPasswordInput}
                  onChange={(e) => setConfirmPasswordInput(e.target.value)}
                  required
                />
              </Field>
            )}
            <Button type="submit" className="w-full py-2.5" loading={submittingCreds}>
              {needsSetup ? 'Set Admin Password & Sign In' : 'Sign In'}
            </Button>
          </form>

          <div className="relative py-1">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-stone-200" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-white px-2 text-stone-400">Or</span>
            </div>
          </div>

          <Button
            variant="outline"
            className="w-full py-2.5"
            loading={signingIn}
            onClick={handleSignIn}
          >
            Sign in with Google
          </Button>

          <div className="text-center pt-1">
            <a href="/" className="inline-flex items-center gap-1 text-xs text-[#7B302F] hover:underline">
              Return to public website
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </Card>
      </div>
    );
  }

  const renderSection = () => {
    switch (activeTab) {
      case 'overview':
        return <OverviewSection onNavigate={setActiveTab} userRole={profile.role} />;
      case 'pages':
        return <PagesSection />;
      case 'articles':
        return <ArticlesSection userRole={profile.role} />;
      case 'board':
        return <BoardSection />;
      case 'events':
        return <EventsSection userRole={profile.role} />;
      case 'artists':
        return <ArtistsSection />;
      case 'paintings':
        return <PaintingsSection />;
      case 'galleries':
        return <GalleriesSection />;
      case 'media':
        return <MediaLibrarySection userRole={profile.role} />;
      case 'seo':
        return <SeoManagerSection />;
      case 'navigation':
        return <NavigationSection />;
      case 'contact':
        return <ContactSettingsSection />;
      case 'social':
        return <SocialSettingsSection />;
      case 'users':
        return <UsersSection />;
      case 'settings':
        return <GeneralSettingsSection />;
      default:
        return <OverviewSection onNavigate={setActiveTab} userRole={profile.role} />;
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F6F2] flex flex-col">
      <Toaster position="top-right" richColors />

      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-30 h-16 bg-white border-b border-stone-200 px-4 lg:px-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            className="lg:hidden p-2 rounded-lg hover:bg-stone-100 text-stone-700"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Toggle navigation"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
          <a href="/" className="flex items-center gap-2.5 shrink-0">
            <img src="/images/logo.png" alt="Spectrum Art Association" className="h-9 w-auto object-contain" />
            <div className="hidden sm:block">
              <p className="text-sm font-bold text-[#292929] leading-tight font-heading">Spectrum CMS</p>
              <p className="text-[11px] text-stone-500 leading-tight">Art Association Admin</p>
            </div>
          </a>
        </div>

        <div className="hidden md:flex items-center relative w-72">
          <Search className="w-4 h-4 text-stone-400 absolute left-3" />
          <input
            type="text"
            value={navSearch}
            onChange={(e) => setNavSearch(e.target.value)}
            placeholder="Filter CMS modules..."
            className="w-full pl-9 pr-3 py-1.5 text-sm rounded-lg border border-stone-200 bg-[#F8F6F2] focus:bg-white focus:border-[#7B302F] focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <a
            href="/"
            target="_blank"
            rel="noreferrer"
            className="hidden sm:inline-flex items-center gap-1.5 text-xs font-medium text-stone-600 hover:text-[#7B302F] px-2.5 py-1.5 rounded-lg hover:bg-[#F8F6F2]"
          >
            View Site
            <ExternalLink className="w-3.5 h-3.5" />
          </a>

          {profile.role !== 'author' && (
            <button
              type="button"
              onClick={() => setActiveTab('settings')}
              className="relative p-2 rounded-lg text-stone-600 hover:bg-stone-100"
              title="Contact messages inbox"
            >
              <Bell className="w-4 h-4" />
              {unreadMessages > 0 && (
                <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center">
                  {unreadMessages > 9 ? '9+' : unreadMessages}
                </span>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={() => setAccountOpen(true)}
            className="flex items-center gap-2 px-2 py-1 rounded-lg hover:bg-stone-100"
          >
            {profile.avatarUrl ? (
              <img src={profile.avatarUrl} alt={profile.displayName} className="w-7 h-7 rounded-full object-cover" />
            ) : (
              <UserCircle2 className="w-7 h-7 text-stone-400" />
            )}
            <div className="hidden sm:block text-left">
              <p className="text-xs font-semibold text-[#292929] leading-tight">{profile.displayName}</p>
              <StatusBadge status={profile.role} />
            </div>
          </button>

          <Button size="sm" variant="ghost" onClick={handleSignOut} title="Sign Out">
            <LogOut className="w-4 h-4" />
            <span className="hidden md:inline">Logout</span>
          </Button>
        </div>
      </header>

      <div className="flex flex-1 min-h-0">
        {/* Left Sidebar Navigation */}
        <aside
          className={`${
            mobileMenuOpen ? 'fixed inset-y-16 left-0 z-20 block shadow-xl' : 'hidden'
          } lg:block lg:static w-64 shrink-0 bg-white border-r border-stone-200 overflow-y-auto`}
        >
          <nav className="p-3 space-y-0.5">
            {allowedNav.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition ${
                    active
                      ? 'bg-[#7B302F] text-white shadow-sm'
                      : 'text-stone-700 hover:bg-[#F8F6F2] hover:text-[#292929]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Main Content Workspace */}
        <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 max-w-[1440px]">
          {renderSection()}
        </main>
      </div>

      {/* Account Settings Modal */}
      <Modal
        open={accountOpen}
        onClose={() => setAccountOpen(false)}
        title="Account Settings"
        maxWidth="max-w-md"
        footer={
          <>
            <Button variant="outline" onClick={() => setAccountOpen(false)}>
              Close
            </Button>
            <Button onClick={handleUpdateAccount}>Save Profile</Button>
          </>
        }
      >
        <div className="space-y-5">
          <div className="flex items-center justify-between p-3 rounded-lg bg-[#F8F6F2] border border-stone-200">
            <div>
              <p className="text-xs text-stone-500">Signed in email</p>
              <p className="text-sm font-medium text-[#292929]">{profile.email}</p>
            </div>
            <StatusBadge status={profile.role} />
          </div>
          <Field label="Display Name">
            <Input
              value={displayNameDraft}
              onChange={(e) => setDisplayNameDraft(e.target.value)}
            />
          </Field>

          <div className="pt-4 border-t border-stone-200 space-y-3">
            <h4 className="text-sm font-semibold text-[#292929]">
              {profile.hasPassword ? 'Change Admin Password' : 'Set Admin Password'}
            </h4>
            {profile.hasPassword && (
              <Field label="Current Password">
                <Input
                  type="password"
                  autoComplete="current-password"
                  value={currentPasswordDraft}
                  onChange={(e) => setCurrentPasswordDraft(e.target.value)}
                />
              </Field>
            )}
            <Field label="New Password (min. 8 characters)">
              <Input
                type="password"
                autoComplete="new-password"
                value={newPasswordDraft}
                onChange={(e) => setNewPasswordDraft(e.target.value)}
              />
            </Field>
            <Button
              variant="secondary"
              size="sm"
              loading={savingPassword}
              onClick={handleChangePassword}
            >
              {profile.hasPassword ? 'Update Password' : 'Save Password'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
