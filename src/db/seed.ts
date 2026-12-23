import { eq } from 'drizzle-orm';
import { db } from './index.ts';
import {
  articleCategories,
  articles,
  artistCategories,
  artists,
  boardMembers,
  eventCategories,
  events,
  galleries,
  galleryImages,
  media,
  navigationItems,
  pages,
  pageSections,
  paintings,
  seoMetadata,
  siteSettings,
} from './schema.ts';
import { organizationInfo } from '../data/organization.ts';
import { executiveCommittee, advisors } from '../data/committee.ts';
import { artistsData } from '../data/artists.ts';
import { artworksData } from '../data/artworks.ts';
import { activitiesData } from '../data/activities.ts';
import { newsArticles } from '../data/news.ts';
import { siteMetadata, navItems } from '../data/siteMetadata.ts';
import { slugify } from '../lib/sanitize.ts';

export async function seedCmsDatabase(): Promise<{ seeded: boolean; counts: Record<string, number> }> {
  const counts: Record<string, number> = {};

  // 1. Site Settings
  const defaultSettings: { key: string; value: Record<string, unknown> }[] = [
    {
      key: 'contact',
      value: {
        organizationName: organizationInfo.name,
        nepaliName: organizationInfo.nepaliName,
        tagline: organizationInfo.tagline,
        establishedBS: organizationInfo.establishedBS,
        establishedAD: organizationInfo.establishedAD,
        registration: organizationInfo.registration,
        registrationNumber: organizationInfo.registrationNumber,
        address: organizationInfo.contact.addressPlaceholder,
        email: organizationInfo.contact.emailPlaceholder,
        phones: organizationInfo.contact.phones,
        hours: organizationInfo.contact.hoursPlaceholder,
      },
    },
    {
      key: 'social',
      value: {
        facebook: organizationInfo.contact.socialLinks.facebook,
        instagram: organizationInfo.contact.socialLinks.instagram,
        youtube: organizationInfo.contact.socialLinks.youtube,
      },
    },
    {
      key: 'general',
      value: {
        siteName: 'Spectrum Art Association',
        siteUrl: siteMetadata.siteUrl,
        defaultOgImage: siteMetadata.ogImage,
        logoUrl: '/images/spectrum-logo.png',
        iconUrl: '/images/spectrum-icon.png',
      },
    },
    {
      key: 'seo_defaults',
      value: {
        defaultTitle: siteMetadata.title,
        titleTemplate: siteMetadata.titleTemplate,
        defaultDescription: siteMetadata.description,
        keywords: siteMetadata.keywords,
        robotsAllow: true,
        customRobotsDisallow: ['/api/', '/admin'],
      },
    },
  ];

  for (const s of defaultSettings) {
    await db
      .insert(siteSettings)
      .values({ settingKey: s.key, settingValue: s.value })
      .onConflictDoNothing({ target: siteSettings.settingKey });
  }
  counts.settings = defaultSettings.length;

  // 2. Navigation Menu Items (only if empty)
  const existingNav = await db.select().from(navigationItems).limit(1);
  if (existingNav.length === 0) {
    for (let i = 0; i < navItems.length; i++) {
      await db.insert(navigationItems).values({
        label: navItems[i].name,
        href: navItems[i].href,
        sortOrder: i + 1,
        enabled: true,
        isExternal: false,
      });
    }
    counts.navigation = navItems.length;
  }

  // 3. Categories
  const artCatNames = [
    'Association Update',
    'Exhibition Announcement',
    'Event Report',
    'Art & Culture',
  ];
  for (const name of artCatNames) {
    await db
      .insert(articleCategories)
      .values({ name, slug: slugify(name), description: `${name} articles from Spectrum Art Association.` })
      .onConflictDoNothing({ target: articleCategories.slug });
  }

  const artistCatNames = [
    'Painter',
    'Sculptor',
    'Contemporary Artist',
    'Traditional Artist',
    'Visual Artist',
    'Mixed Media Artist',
    'Other',
  ];
  for (const name of artistCatNames) {
    await db
      .insert(artistCategories)
      .values({ name, slug: slugify(name) })
      .onConflictDoNothing({ target: artistCategories.slug });
  }

  const evCatNames = [
    'Art Exhibition',
    'Art Workshop',
    'Cultural Program',
    'Artist Meetup',
    'Art Competition',
    'Creative Collaboration',
    'Other Activities',
  ];
  for (const name of evCatNames) {
    await db
      .insert(eventCategories)
      .values({ name, slug: slugify(name) })
      .onConflictDoNothing({ target: eventCategories.slug });
  }

  // 4. Pages & Editable Sections
  const pageDefs = [
    {
      slug: 'home',
      title: 'Where Art Meets Expression.',
      eyebrow: `Estd. ${organizationInfo.establishedBS} • Kathmandu, Nepal`,
      subtitle: 'Celebrating Nepali art, connecting creative minds, and exploring the power of artistic expression.',
      sections: [
        {
          sectionKey: 'hero',
          sectionType: 'hero',
          heading: 'Where Art Meets Expression.',
          subheading: `Estd. ${organizationInfo.establishedBS} • Kathmandu, Nepal`,
          body: 'Celebrating Nepali art, connecting creative minds, and exploring the power of artistic expression.',
          imageUrl: '/images/artworks/heritage-reverberations-of-kathmandu-valley.jpg',
          imageCaption: 'Heritage Reverberations of Kathmandu Valley — Durga Bdr. Bhandari, 2026',
          imageAlt: 'Heritage Reverberations of Kathmandu Valley by Durga Bdr. Bhandari — Spectrum Art Association',
          buttonLabel: 'Explore Our Journey',
          buttonHref: '/about',
          secondaryButtonLabel: 'Explore Gallery',
          secondaryButtonHref: '/gallery',
          sortOrder: 1,
        },
        {
          sectionKey: 'about_preview',
          sectionType: 'about_preview',
          heading: 'Supporting Nepali Artists Since 2060 B.S.',
          subheading: 'About Spectrum',
          body: 'Registered with the District Administration Office, Kathmandu, Spectrum Art Association promotes Nepali art and supports creative voices across the country.\n\nArt is not limited to a canvas or a particular medium. It connects people, cultures, emotions, and ideas.',
          imageUrl: '/images/artworks/timeless-brick-and-smile.jpg',
          imageCaption: 'Timeless Brick & Smile',
          imageAlt: 'Timeless Brick & Smile — original Nepali painting from Spectrum Art Association',
          buttonLabel: 'Read Our Story',
          buttonHref: '/about',
          sortOrder: 2,
        },
        {
          sectionKey: 'vision',
          sectionType: 'vision',
          heading: 'Our Vision & Mission',
          subheading: 'Purpose & Direction',
          body: organizationInfo.mission,
          sortOrder: 3,
        },
        {
          sectionKey: 'featured_gallery',
          sectionType: 'featured_gallery',
          heading: 'Featured Art Gallery',
          subheading: 'Curated Collection',
          body: 'Selected paintings, sculptures, drawings, and cultural works by Spectrum artists.',
          buttonLabel: 'Explore Full Gallery',
          buttonHref: '/gallery',
          sortOrder: 4,
        },
        {
          sectionKey: 'events_preview',
          sectionType: 'events_preview',
          heading: 'Events & Programs',
          subheading: 'Exhibitions & Gatherings',
          body: 'Upcoming exhibitions, plein-air workshops, and cultural programs across Nepal.',
          buttonLabel: 'View All Events',
          buttonHref: '/news',
          sortOrder: 5,
        },
        {
          sectionKey: 'community_cta',
          sectionType: 'cta',
          heading: 'Join the Spectrum Art Community',
          subheading: 'Get Involved',
          body: 'Connect with Nepali visual artists, participate in exhibitions and workshops, or collaborate on cultural initiatives.',
          buttonLabel: 'Contact Spectrum',
          buttonHref: '/contact?intent=join',
          secondaryButtonLabel: 'Meet Our Artists',
          secondaryButtonHref: '/artists',
          sortOrder: 6,
        },
      ],
    },
    {
      slug: 'about',
      title: 'About Spectrum Art Association',
      eyebrow: `Estd. ${organizationInfo.establishedBS} • DAO Kathmandu`,
      subtitle: 'Over two decades of promoting Nepali art and expanding artistic expression.',
      sections: [
        {
          sectionKey: 'history',
          sectionType: 'image_text',
          heading: 'Over Two Decades of Nepali Art',
          subheading: 'Our History',
          body: organizationInfo.detailedBackground.join('\n\n'),
          imageUrl: '/images/about/spectrum-association-gathering.jpg',
          imageCaption: 'Spectrum Art Association members and advisors gathering',
          imageAlt: 'Spectrum Art Association members and advisors gathering',
          buttonLabel: 'Meet the Committee',
          buttonHref: '/committee',
          secondaryButtonLabel: 'View Gallery',
          secondaryButtonHref: '/gallery',
          sortOrder: 1,
        },
        {
          sectionKey: 'philosophy',
          sectionType: 'quote',
          heading: 'Art is not limited to a canvas or a particular medium. It connects people, cultures, emotions, and ideas.',
          subheading: 'Our Artistic Philosophy',
          body: organizationInfo.artisticPhilosophy,
          buttonLabel: 'Get in Touch',
          buttonHref: '/contact',
          sortOrder: 2,
        },
      ],
    },
    {
      slug: 'committee',
      title: 'Board Member & Advisors',
      eyebrow: 'Leadership & Governance',
      subtitle: 'Meet the Board Members and Advisory Council guiding Spectrum Art Association in Kathmandu, Nepal.',
      sections: [],
    },
    {
      slug: 'gallery',
      title: 'Visual Art Gallery',
      eyebrow: 'Visual Collection',
      subtitle: 'Explore paintings, sculptures, drawings, contemporary works, and exhibition archives by Spectrum artists.',
      sections: [],
    },
    {
      slug: 'artists',
      title: 'Artists & Members',
      eyebrow: 'Artist Directory',
      subtitle: 'Meet the visual artists and creative members of Spectrum Art Association.',
      sections: [],
    },
    {
      slug: 'news',
      title: 'Events & Activities',
      eyebrow: 'Exhibitions & Programs',
      subtitle: 'Exhibitions, plein-air workshops, cultural gatherings, and stories from Spectrum Art Association.',
      sections: [],
    },
    {
      slug: 'contact',
      title: 'Contact Spectrum Art Association',
      eyebrow: 'Get in Touch',
      subtitle: 'Reach out for exhibition inquiries, artwork acquisitions, memberships, or collaborations.',
      sections: [],
    },
  ];

  for (const def of pageDefs) {
    const existing = await db.select().from(pages).where(eq(pages.slug, def.slug)).limit(1);
    let pageId: number;
    if (existing.length === 0) {
      const [created] = await db
        .insert(pages)
        .values({
          slug: def.slug,
          title: def.title,
          eyebrow: def.eyebrow,
          subtitle: def.subtitle,
          status: 'published',
          isSystem: true,
          publishedAt: new Date(),
        })
        .returning();
      pageId = created.id;

      for (const sec of def.sections) {
        await db.insert(pageSections).values({
          pageId,
          sectionKey: sec.sectionKey,
          sectionType: sec.sectionType,
          heading: sec.heading,
          subheading: sec.subheading,
          body: sec.body,
          imageUrl: sec.imageUrl ?? null,
          imageCaption: sec.imageCaption ?? '',
          imageAlt: sec.imageAlt ?? '',
          buttonLabel: sec.buttonLabel ?? '',
          buttonHref: sec.buttonHref ?? '',
          secondaryButtonLabel: sec.secondaryButtonLabel ?? '',
          secondaryButtonHref: sec.secondaryButtonHref ?? '',
          sortOrder: sec.sortOrder,
          visible: true,
        });
      }
    }
  }
  counts.pages = pageDefs.length;

  // 5. Board Members & Advisors
  const existingBoard = await db.select().from(boardMembers).limit(1);
  if (existingBoard.length === 0) {
    const allMembers = [...executiveCommittee, ...advisors];
    for (const m of allMembers) {
      await db.insert(boardMembers).values({
        name: m.name,
        position: m.position,
        category: m.category,
        subRole: m.subRole ?? '',
        location: m.location ?? 'Kathmandu, Nepal',
        image: m.image ?? '',
        shortBio: m.bio ?? '',
        fullBio: m.bio ?? '',
        displayOrder: m.order,
        featured: m.order <= 4,
        status: 'published',
      });
    }
    counts.boardMembers = allMembers.length;
  }

  // 6. Artists & Members
  const artistNameToId = new Map<string, number>();
  const existingArtists = await db.select().from(artists);
  if (existingArtists.length === 0) {
    for (let i = 0; i < artistsData.length; i++) {
      const a = artistsData[i];
      const [inserted] = await db
        .insert(artists)
        .values({
          slug: a.slug,
          name: a.name,
          artistCategory: 'Visual Artist',
          discipline: a.discipline,
          location: a.location,
          shortBio: a.bio.slice(0, 140),
          bio: a.bio,
          image: a.image,
          socials: a.socials ?? {},
          selectedArtworks: a.selectedArtworks ?? [],
          featured: a.featured,
          displayOrder: i + 1,
          status: 'published',
        })
        .returning();
      artistNameToId.set(a.name.toLowerCase(), inserted.id);
    }
    counts.artists = artistsData.length;
  } else {
    for (const row of existingArtists) {
      artistNameToId.set(row.name.toLowerCase(), row.id);
    }
  }

  // 7. Paintings
  const seededPaintings: { id: number; image: string; title: string; alt: string; category: string }[] = [];
  const existingPaintings = await db.select().from(paintings);
  if (existingPaintings.length === 0) {
    for (let i = 0; i < artworksData.length; i++) {
      const art = artworksData[i];
      const matchedArtistId = artistNameToId.get(art.artistName.toLowerCase()) ?? null;
      const [inserted] = await db
        .insert(paintings)
        .values({
          slug: slugify(art.title),
          title: art.title,
          artistName: art.artistName,
          artistId: matchedArtistId,
          category: art.category,
          medium: art.medium,
          year: art.year,
          dimensions: art.dimensions ?? '',
          image: art.image,
          alt: art.alt ?? `${art.title} by ${art.artistName}`,
          description: art.description,
          featured: Boolean(art.featured),
          displayOrder: art.order ?? i + 1,
          status: art.published === false ? 'draft' : 'published',
        })
        .returning();
      seededPaintings.push({
        id: inserted.id,
        image: inserted.image,
        title: inserted.title,
        alt: inserted.alt,
        category: inserted.category,
      });
    }
    counts.paintings = artworksData.length;
  } else {
    for (const p of existingPaintings) {
      seededPaintings.push({
        id: p.id,
        image: p.image,
        title: p.title,
        alt: p.alt,
        category: p.category,
      });
    }
  }

  // 8. Visual Art Gallery Collections (relational link to existing paintings)
  const existingGalleries = await db.select().from(galleries).limit(1);
  if (existingGalleries.length === 0 && seededPaintings.length > 0) {
    const [featuredGallery] = await db
      .insert(galleries)
      .values({
        title: 'Spectrum Featured Collection',
        slug: 'spectrum-featured-collection',
        coverImage: seededPaintings[0].image,
        description: 'Curated signature works celebrating Nepali heritage, spiritual symbolism, and contemporary expression.',
        category: 'Cultural Art',
        publishedAt: new Date(),
        displayOrder: 1,
        featured: true,
        status: 'published',
      })
      .returning();

    const featuredIds = artworksData
      .filter((a) => a.featured)
      .map((a) => a.title.toLowerCase());

    const toLink = seededPaintings.filter((p) => featuredIds.includes(p.title.toLowerCase()));
    for (let i = 0; i < toLink.length; i++) {
      await db.insert(galleryImages).values({
        galleryId: featuredGallery.id,
        paintingId: toLink[i].id,
        imageUrl: toLink[i].image,
        title: toLink[i].title,
        altText: toLink[i].alt,
        category: toLink[i].category,
        sortOrder: i + 1,
      });
    }

    const [contemporaryGallery] = await db
      .insert(galleries)
      .values({
        title: 'Contemporary & Relief Archive',
        slug: 'contemporary-and-relief-archive',
        coverImage: '/images/artworks/circle-of-existence.jpg',
        description: 'Experimental acrylics, circular tondo canvases, and textured bas-relief explorations.',
        category: 'Contemporary Art',
        publishedAt: new Date(),
        displayOrder: 2,
        featured: true,
        status: 'published',
      })
      .returning();

    const contemp = seededPaintings.filter(
      (p) => p.category === 'Contemporary Art' || p.category === 'Sculptures'
    );
    for (let i = 0; i < contemp.length; i++) {
      await db.insert(galleryImages).values({
        galleryId: contemporaryGallery.id,
        paintingId: contemp[i].id,
        imageUrl: contemp[i].image,
        title: contemp[i].title,
        altText: contemp[i].alt,
        category: contemp[i].category,
        sortOrder: i + 1,
      });
    }
    counts.galleries = 2;
  }

  // 9. Events & Activities
  const existingEvents = await db.select().from(events).limit(1);
  if (existingEvents.length === 0) {
    const typeMap: Record<string, string> = {
      'Art Exhibitions': 'Art Exhibition',
      'Art Workshops': 'Art Workshop',
      'Cultural Programs': 'Cultural Program',
      'Artist Collaborations': 'Creative Collaboration',
      'Creative Events': 'Other Activities',
      'Art & Tourism Activities': 'Cultural Program',
    };
    for (const act of activitiesData) {
      await db.insert(events).values({
        slug: act.slug,
        title: act.title,
        eventType: typeMap[act.type] ?? 'Art Exhibition',
        eventStatus: act.status === 'upcoming' ? 'upcoming' : 'completed',
        status: 'published',
        featuredImage: act.featuredImage,
        shortDescription: act.description,
        description: act.description,
        fullDetails: act.fullDetails ?? [],
        dateLabel: act.date,
        location: act.location,
        organizer: 'Spectrum Art Association',
        galleryImages: act.additionalPhotos ?? [],
      });
    }
    counts.events = activitiesData.length;
  }

  // 10. Articles / News
  const existingArticles = await db.select().from(articles).limit(1);
  if (existingArticles.length === 0) {
    for (const n of newsArticles) {
      const html = n.content.map((p) => `<p>${p}</p>`).join('\n');
      await db.insert(articles).values({
        title: n.title,
        slug: n.slug,
        featuredImage: n.featuredImage,
        imageAlt: n.title,
        shortDescription: n.excerpt,
        contentHtml: html,
        authorName: n.author,
        categoryName: n.category,
        tags: n.tags,
        readingTime: n.readTime,
        dateLabel: n.date,
        status: 'published',
        publishedAt: new Date(),
      });
    }
    counts.articles = newsArticles.length;
  }

  // 11. Media Library (register existing static images without duplicating bytes)
  const existingMedia = await db.select().from(media).limit(1);
  if (existingMedia.length === 0) {
    const staticAssets: { url: string; alt: string; mime: string }[] = [
      ...artworksData.map((a) => ({
        url: a.image,
        alt: a.alt ?? a.title,
        mime: 'image/jpeg',
      })),
      {
        url: '/images/about/spectrum-association-gathering.jpg',
        alt: 'Spectrum Art Association members and advisors gathering',
        mime: 'image/jpeg',
      },
      ...executiveCommittee
        .filter((m) => Boolean(m.image))
        .map((m) => ({ url: m.image!, alt: `Portrait of ${m.name}`, mime: 'image/jpeg' })),
      ...advisors
        .filter((m) => Boolean(m.image))
        .map((m) => ({ url: m.image!, alt: `Portrait of ${m.name}`, mime: 'image/jpeg' })),
      ...artistsData
        .filter((a) => a.image.startsWith('/images/artists/'))
        .map((a) => ({ url: a.image, alt: `Portrait of ${a.name}`, mime: 'image/jpeg' })),
      { url: '/images/spectrum-logo.png', alt: 'Spectrum Art Association Logo', mime: 'image/png' },
      { url: '/images/spectrum-icon.png', alt: 'Spectrum Art Association Icon', mime: 'image/png' },
    ];

    const seenUrls = new Set<string>();
    for (const item of staticAssets) {
      if (seenUrls.has(item.url)) continue;
      seenUrls.add(item.url);
      const filename = item.url.split('/').pop() ?? 'image.jpg';
      await db
        .insert(media)
        .values({
          filename,
          originalName: filename,
          mimeType: item.mime,
          url: item.url,
          altText: item.alt,
          isExternal: true,
        })
        .onConflictDoNothing({ target: media.url });
    }
    counts.media = seenUrls.size;
  }

  // 12. Initial SEO Metadata
  const seoDefs = [
    {
      entityType: 'page',
      entityKey: 'home',
      seoTitle: siteMetadata.title,
      metaDescription: siteMetadata.description,
      focusKeyword: 'Spectrum Art Association',
      secondaryKeywords: ['Nepali art', 'Kathmandu art gallery', 'Nepali artists'],
      schemaType: 'WebSite',
    },
    {
      entityType: 'page',
      entityKey: 'about',
      seoTitle: 'About Us | Spectrum Art Association',
      metaDescription: 'Learn about Spectrum Art Association, established in 2060 B.S. and registered with the District Administration Office, Kathmandu.',
      focusKeyword: 'About Spectrum Art Association',
      secondaryKeywords: ['DAO Kathmandu art NGO', 'Nepali art history'],
      schemaType: 'AboutPage',
    },
    {
      entityType: 'page',
      entityKey: 'committee',
      seoTitle: 'Board Member & Advisors | Spectrum Art Association',
      metaDescription: 'Meet the Board Members and Advisory Council guiding Spectrum Art Association in Kathmandu, Nepal.',
      focusKeyword: 'Spectrum Art Association board members',
      secondaryKeywords: ['Indra Shrestha', 'K.K. Karmacharya'],
      schemaType: 'WebPage',
    },
    {
      entityType: 'page',
      entityKey: 'gallery',
      seoTitle: 'Visual Art Gallery | Spectrum Art Association',
      metaDescription: 'Explore original Nepali paintings, sculptures, cultural works, and contemporary art from Spectrum Art Association.',
      focusKeyword: 'Nepali art gallery',
      secondaryKeywords: ['Mithila art', 'Himalayan paintings', 'contemporary Nepali art'],
      schemaType: 'CollectionPage',
    },
    {
      entityType: 'page',
      entityKey: 'artists',
      seoTitle: 'Artists & Members | Spectrum Art Association',
      metaDescription: 'Discover the visual artists and creative members of Spectrum Art Association across Nepal.',
      focusKeyword: 'Nepali visual artists',
      secondaryKeywords: ['Spectrum artists', 'Kathmandu painters'],
      schemaType: 'CollectionPage',
    },
    {
      entityType: 'page',
      entityKey: 'news',
      seoTitle: 'Events, Activities & News | Spectrum Art Association',
      metaDescription: 'Upcoming art exhibitions, plein-air workshops, cultural programs, and news stories from Spectrum Art Association.',
      focusKeyword: 'art exhibitions Nepal',
      secondaryKeywords: ['art workshops Kathmandu', 'cultural programs Nepal'],
      schemaType: 'CollectionPage',
    },
    {
      entityType: 'page',
      entityKey: 'contact',
      seoTitle: 'Contact Us | Spectrum Art Association',
      metaDescription: 'Contact Spectrum Art Association in Kathmandu-17, Nepal for exhibitions, artwork inquiries, memberships, and collaborations.',
      focusKeyword: 'contact Spectrum Art Association',
      secondaryKeywords: ['Kathmandu art organization contact'],
      schemaType: 'ContactPage',
    },
  ];

  for (const s of seoDefs) {
    await db
      .insert(seoMetadata)
      .values({
        entityType: s.entityType,
        entityKey: s.entityKey,
        seoTitle: s.seoTitle,
        metaDescription: s.metaDescription,
        focusKeyword: s.focusKeyword,
        secondaryKeywords: s.secondaryKeywords,
        canonicalUrl: `${siteMetadata.siteUrl}/${s.entityKey === 'home' ? '' : s.entityKey}`,
        robotsIndex: true,
        robotsFollow: true,
        ogTitle: s.seoTitle,
        ogDescription: s.metaDescription,
        ogImage: siteMetadata.ogImage,
        twitterTitle: s.seoTitle,
        twitterDescription: s.metaDescription,
        twitterImage: siteMetadata.ogImage,
        schemaType: s.schemaType,
      })
      .onConflictDoNothing();
  }
  counts.seo = seoDefs.length;

  return { seeded: true, counts };
}
