import { asc, desc, eq } from 'drizzle-orm';
import { db, isDatabaseConfigured } from '../db/index.ts';
import {
  articles,
  artists,
  boardMembers,
  events,
  galleries,
  galleryImages,
  navigationItems,
  pages,
  pageSections,
  paintings,
  redirects,
  seoMetadata,
  siteSettings,
} from '../db/schema.ts';
import { organizationInfo } from '../data/organization.ts';
import { executiveCommittee, advisors } from '../data/committee.ts';
import { artistsData } from '../data/artists.ts';
import { artworksData } from '../data/artworks.ts';
import { activitiesData } from '../data/activities.ts';
import { newsArticles } from '../data/news.ts';
import { siteMetadata, navItems } from '../data/siteMetadata.ts';
import { slugify } from './sanitize.ts';
import type { Activity, Artist, Artwork, CommitteeMember, NavItem, NewsArticle } from '../types/index.ts';

export interface SiteConfig {
  organizationName: string;
  nepaliName: string;
  tagline: string;
  establishedBS: string;
  establishedAD: string;
  registration: string;
  registrationNumber: string;
  address: string;
  email: string;
  phones: string[];
  hours: string;
  socialLinks: {
    facebook: string;
    instagram: string;
    youtube: string;
  };
  siteUrl: string;
  defaultTitle: string;
  titleTemplate: string;
  defaultDescription: string;
  defaultOgImage: string;
  logoUrl: string;
  iconUrl: string;
}

export function getDefaultSiteConfig(): SiteConfig {
  return {
    organizationName: organizationInfo.name,
    nepaliName: organizationInfo.nepaliName,
    tagline: organizationInfo.tagline,
    establishedBS: organizationInfo.establishedBS,
    establishedAD: organizationInfo.establishedAD,
    registration: organizationInfo.registration,
    registrationNumber: organizationInfo.registrationNumber,
    address: organizationInfo.contact.addressPlaceholder,
    email: organizationInfo.contact.emailPlaceholder,
    phones: [...organizationInfo.contact.phones],
    hours: organizationInfo.contact.hoursPlaceholder,
    socialLinks: { ...organizationInfo.contact.socialLinks },
    siteUrl: siteMetadata.siteUrl,
    defaultTitle: siteMetadata.title,
    titleTemplate: siteMetadata.titleTemplate,
    defaultDescription: siteMetadata.description,
    defaultOgImage: siteMetadata.ogImage,
    logoUrl: '/images/spectrum-logo.png',
    iconUrl: '/images/spectrum-icon.png',
  };
}

export async function getPublicSiteConfig(): Promise<SiteConfig> {
  const defaults = getDefaultSiteConfig();
  if (!isDatabaseConfigured()) return defaults;
  try {
    const rows = await db.select().from(siteSettings);
    const map = new Map(rows.map((r) => [r.settingKey, r.settingValue ?? {}]));
    const contact = map.get('contact') as Record<string, unknown> | undefined;
    const social = map.get('social') as Record<string, unknown> | undefined;
    const general = map.get('general') as Record<string, unknown> | undefined;
    const seo = map.get('seo_defaults') as Record<string, unknown> | undefined;

    const phones = Array.isArray(contact?.phones)
      ? (contact.phones as string[]).filter(Boolean)
      : typeof contact?.phone === 'string' && contact.phone.trim()
        ? contact.phone.split(/[,/]/).map((p) => p.trim()).filter(Boolean)
        : defaults.phones;

    return {
      organizationName: String(general?.siteName || contact?.organizationName || defaults.organizationName),
      nepaliName: String(contact?.nepaliName || defaults.nepaliName),
      tagline: String(general?.tagline || contact?.tagline || defaults.tagline),
      establishedBS: String(contact?.establishedBS || defaults.establishedBS),
      establishedAD: String(contact?.establishedAD || defaults.establishedAD),
      registration: String(general?.registrationText || contact?.registration || defaults.registration),
      registrationNumber: String(contact?.registrationNumber || defaults.registrationNumber),
      address: String(contact?.address || defaults.address),
      email: String(contact?.email || defaults.email),
      phones,
      hours: String(contact?.officeHours || contact?.hours || defaults.hours),
      socialLinks: {
        facebook: String(social?.facebook || defaults.socialLinks.facebook),
        instagram: String(social?.instagram || defaults.socialLinks.instagram),
        youtube: String(social?.youtube || defaults.socialLinks.youtube),
      },
      siteUrl: String(seo?.siteUrl || general?.siteUrl || defaults.siteUrl).replace(/\/+$/, ''),
      logoUrl: String(general?.logoUrl || defaults.logoUrl),
      iconUrl: String(general?.iconUrl || defaults.iconUrl),
      defaultOgImage: String(general?.defaultOgImage || defaults.defaultOgImage),
      defaultTitle: String(seo?.defaultTitle || defaults.defaultTitle),
      titleTemplate: String(seo?.titleTemplate || defaults.titleTemplate),
      defaultDescription: String(seo?.defaultDescription || defaults.defaultDescription),
    };
  } catch (err) {
    console.error('Failed to load site config from DB, using defaults:', err);
    return defaults;
  }
}

export async function getPublicNavItems(): Promise<NavItem[]> {
  if (!isDatabaseConfigured()) return navItems;
  try {
    const rows = await db
      .select()
      .from(navigationItems)
      .where(eq(navigationItems.enabled, true))
      .orderBy(asc(navigationItems.sortOrder), asc(navigationItems.id));
    if (rows.length === 0) return navItems;
    return rows.map((r) => ({ name: r.label, href: r.href }));
  } catch (err) {
    console.error('Failed to load navigation items:', err);
    return navItems;
  }
}

export async function getPublicBoardMembers(): Promise<{
  executive: CommitteeMember[];
  advisors: CommitteeMember[];
}> {
  if (!isDatabaseConfigured()) {
    return { executive: executiveCommittee, advisors };
  }
  try {
    const rows = await db
      .select()
      .from(boardMembers)
      .where(eq(boardMembers.status, 'published'))
      .orderBy(asc(boardMembers.displayOrder), asc(boardMembers.id));
    if (rows.length === 0) return { executive: executiveCommittee, advisors };
    const mapped: CommitteeMember[] = rows.map((m) => ({
      id: String(m.id),
      name: m.name,
      position: m.position,
      category: m.category === 'advisor' ? 'advisor' : 'executive',
      subRole: m.subRole || undefined,
      location: m.location || undefined,
      image: m.image || undefined,
      bio: m.shortBio || m.fullBio || undefined,
      order: m.displayOrder,
    }));
    return {
      executive: mapped.filter((m) => m.category === 'executive'),
      advisors: mapped.filter((m) => m.category === 'advisor'),
    };
  } catch (err) {
    console.error('Failed to load board members:', err);
    return { executive: executiveCommittee, advisors };
  }
}

export async function getPublicArtists(): Promise<Artist[]> {
  if (!isDatabaseConfigured()) return artistsData;
  try {
    const rows = await db
      .select()
      .from(artists)
      .where(eq(artists.status, 'published'))
      .orderBy(asc(artists.displayOrder), asc(artists.id));
    if (rows.length === 0) return artistsData;
    return rows.map((a) => ({
      id: String(a.id),
      slug: a.slug,
      name: a.name,
      discipline: a.discipline || a.artistCategory || 'Visual Artists',
      location: a.location || 'Kathmandu, Nepal',
      bio: a.bio || a.shortBio || '',
      image: a.image || '/images/spectrum-icon.png',
      featured: a.featured,
      selectedArtworks: a.selectedArtworks ?? [],
      socials: a.socials ?? undefined,
    }));
  } catch (err) {
    console.error('Failed to load artists:', err);
    return artistsData;
  }
}

export async function getPublicArtistBySlug(slug: string): Promise<Artist | null> {
  const all = await getPublicArtists();
  return all.find((a) => a.slug === slug) ?? null;
}

export interface ExtendedArtwork extends Artwork {
  slug: string;
  materials?: string;
  location?: string;
  artistId?: number | null;
}

export async function getPublicPaintings(): Promise<ExtendedArtwork[]> {
  const fallback: ExtendedArtwork[] = artworksData.map((a) => ({
    ...a,
    slug: slugify(a.title),
  }));
  if (!isDatabaseConfigured()) return fallback;
  try {
    const rows = await db
      .select()
      .from(paintings)
      .where(eq(paintings.status, 'published'))
      .orderBy(asc(paintings.displayOrder), asc(paintings.id));
    if (rows.length === 0) return fallback;
    return rows.map((p) => ({
      id: String(p.id),
      slug: p.slug,
      title: p.title,
      artistName: p.artistName,
      artistId: p.artistId,
      category: (p.category as Artwork['category']) || 'Paintings',
      medium: p.medium,
      materials: p.materials || undefined,
      year: p.year,
      dimensions: p.dimensions || undefined,
      location: p.location || undefined,
      image: p.image,
      alt: p.alt || `${p.title} by ${p.artistName}`,
      description: p.description,
      featured: p.featured,
      published: true,
      order: p.displayOrder,
    }));
  } catch (err) {
    console.error('Failed to load paintings:', err);
    return fallback;
  }
}

export async function getPublicPaintingBySlug(slug: string): Promise<ExtendedArtwork | null> {
  const all = await getPublicPaintings();
  return all.find((p) => p.slug === slug) ?? null;
}

export async function getPublicEvents(): Promise<Activity[]> {
  if (!isDatabaseConfigured()) return activitiesData;
  try {
    const rows = await db
      .select()
      .from(events)
      .where(eq(events.status, 'published'))
      .orderBy(desc(events.id));
    if (rows.length === 0) return activitiesData;
    const typeMap: Record<string, Activity['type']> = {
      'Art Exhibition': 'Art Exhibitions',
      'Art Workshop': 'Art Workshops',
      'Cultural Program': 'Cultural Programs',
      'Artist Meetup': 'Creative Events',
      'Art Competition': 'Creative Events',
      'Creative Collaboration': 'Artist Collaborations',
      'Other Activities': 'Creative Events',
    };
    return rows.map((e) => ({
      id: String(e.id),
      slug: e.slug,
      title: e.title,
      type: typeMap[e.eventType] ?? 'Art Exhibitions',
      status: e.eventStatus === 'upcoming' || e.eventStatus === 'ongoing' ? 'upcoming' : 'past',
      featuredImage: e.featuredImage || '/images/artworks/heritage-reverberations-of-kathmandu-valley.jpg',
      date: e.dateLabel || e.startDate || 'Date TBA',
      location: e.location || 'Kathmandu, Nepal',
      description: e.description || e.shortDescription || '',
      fullDetails: e.fullDetails ?? [],
      additionalPhotos: e.galleryImages ?? [],
    }));
  } catch (err) {
    console.error('Failed to load events:', err);
    return activitiesData;
  }
}

export interface ExtendedArticle extends NewsArticle {
  contentHtml?: string;
}

export async function getPublicArticles(): Promise<ExtendedArticle[]> {
  if (!isDatabaseConfigured()) return newsArticles;
  try {
    const rows = await db
      .select()
      .from(articles)
      .where(eq(articles.status, 'published'))
      .orderBy(desc(articles.publishedAt), desc(articles.id));
    if (rows.length === 0) return newsArticles;
    return rows.map((a) => ({
      id: String(a.id),
      slug: a.slug,
      title: a.title,
      category: (a.categoryName as NewsArticle['category']) || 'Association Update',
      featuredImage: a.featuredImage || '/images/artworks/heritage-reverberations-of-kathmandu-valley.jpg',
      date: a.dateLabel || (a.publishedAt ? a.publishedAt.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }) : 'Recent'),
      author: a.authorName || 'Spectrum Editorial Desk',
      readTime: a.readingTime || '3 min read',
      excerpt: a.shortDescription || '',
      content: a.contentHtml
        ? a.contentHtml
            .split(/<\/p>\s*<p[^>]*>/i)
            .map((p) => p.replace(/<[^>]+>/g, '').trim())
            .filter(Boolean)
        : [],
      contentHtml: a.contentHtml || '',
      tags: a.tags ?? [],
    }));
  } catch (err) {
    console.error('Failed to load articles:', err);
    return newsArticles;
  }
}

export async function getPublicArticleBySlug(slug: string): Promise<ExtendedArticle | null> {
  const all = await getPublicArticles();
  return all.find((a) => a.slug === slug) ?? null;
}

export async function getPublicGalleries() {
  if (!isDatabaseConfigured()) return [];
  try {
    const galleryRows = await db
      .select()
      .from(galleries)
      .where(eq(galleries.status, 'published'))
      .orderBy(asc(galleries.displayOrder), asc(galleries.id));
    const imageRows = await db
      .select()
      .from(galleryImages)
      .orderBy(asc(galleryImages.sortOrder), asc(galleryImages.id));
    return galleryRows.map((g) => ({
      ...g,
      images: imageRows.filter((img) => img.galleryId === g.id),
    }));
  } catch (err) {
    console.error('Failed to load galleries:', err);
    return [];
  }
}

export async function getPublicPageWithSections(slug: string) {
  if (!isDatabaseConfigured()) return null;
  try {
    const [page] = await db
      .select()
      .from(pages)
      .where(eq(pages.slug, slug))
      .limit(1);
    if (!page || page.status !== 'published') return null;
    const sections = await db
      .select()
      .from(pageSections)
      .where(eq(pageSections.pageId, page.id))
      .orderBy(asc(pageSections.sortOrder), asc(pageSections.id));
    return {
      ...page,
      sections: sections.filter((s) => s.visible),
    };
  } catch (err) {
    console.error(`Failed to load page ${slug}:`, err);
    return null;
  }
}

export async function getSeoForEntity(entityType: string, entityKey: string) {
  if (!isDatabaseConfigured()) return null;
  try {
    const [row] = await db
      .select()
      .from(seoMetadata)
      .where(eq(seoMetadata.entityType, entityType))
      .then((rows) => rows.filter((r) => r.entityKey === entityKey));
    return row ?? null;
  } catch (err) {
    console.error('Failed to load SEO metadata:', err);
    return null;
  }
}

export async function getAllSeoMetadata() {
  if (!isDatabaseConfigured()) return [];
  try {
    return await db.select().from(seoMetadata);
  } catch {
    return [];
  }
}

export async function getActiveRedirects() {
  if (!isDatabaseConfigured()) return [];
  try {
    return await db.select().from(redirects).where(eq(redirects.active, true));
  } catch {
    return [];
  }
}
