import { relations } from 'drizzle-orm';
import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

// 1. Users & RBAC Profiles (linked via Firebase Auth UID)
export const profiles = pgTable('profiles', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull().unique(),
  displayName: text('display_name').notNull().default(''),
  avatarUrl: text('avatar_url'),
  passwordHash: text('password_hash'),
  role: text('role').notNull().default('author'), // 'super_admin' | 'editor' | 'author'
  status: text('status').notNull().default('active'), // 'active' | 'disabled'
  lastLoginAt: timestamp('last_login_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 1b. CMS Email/Password Session Tokens (stored as SHA-256 hashes only)
export const cmsSessions = pgTable(
  'cms_sessions',
  {
    id: serial('id').primaryKey(),
    tokenHash: text('token_hash').notNull().unique(),
    userId: integer('user_id')
      .notNull()
      .references(() => profiles.id, { onDelete: 'cascade' }),
    expiresAt: timestamp('expires_at').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('cms_sessions_user_idx').on(table.userId)]
);

// 2. Website Pages & Block Sections
export const pages = pgTable('pages', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(), // 'home', 'about', 'committee', etc.
  title: text('title').notNull(),
  subtitle: text('subtitle').notNull().default(''),
  eyebrow: text('eyebrow').notNull().default(''),
  status: text('status').notNull().default('published'), // 'draft' | 'pending_review' | 'published' | 'scheduled' | 'archived'
  isSystem: boolean('is_system').notNull().default(false),
  authorId: integer('author_id').references(() => profiles.id, { onDelete: 'set null' }),
  publishedAt: timestamp('published_at'),
  scheduledAt: timestamp('scheduled_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const pageSections = pgTable(
  'page_sections',
  {
    id: serial('id').primaryKey(),
    pageId: integer('page_id')
      .notNull()
      .references(() => pages.id, { onDelete: 'cascade' }),
    sectionKey: text('section_key').notNull().default('content'),
    sectionType: text('section_type').notNull().default('text_block'), // 'hero' | 'about_preview' | 'vision' | 'featured_gallery' | 'events_preview' | 'cta' | 'text_block' | 'image_text' | 'quote'
    heading: text('heading').notNull().default(''),
    subheading: text('subheading').notNull().default(''),
    body: text('body').notNull().default(''),
    imageUrl: text('image_url'),
    imageCaption: text('image_caption').notNull().default(''),
    imageAlt: text('image_alt').notNull().default(''),
    buttonLabel: text('button_label').notNull().default(''),
    buttonHref: text('button_href').notNull().default(''),
    secondaryButtonLabel: text('secondary_button_label').notNull().default(''),
    secondaryButtonHref: text('secondary_button_href').notNull().default(''),
    backgroundImage: text('background_image'),
    sortOrder: integer('sort_order').notNull().default(0),
    visible: boolean('visible').notNull().default(true),
    settings: jsonb('settings').$type<Record<string, unknown>>().default({}),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [index('page_sections_page_idx').on(table.pageId, table.sortOrder)]
);

// 3. Articles & News
export const articleCategories = pgTable('article_categories', {
  id: serial('id').primaryKey(),
  name: text('name').notNull().unique(),
  slug: text('slug').notNull().unique(),
  description: text('description').notNull().default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const articles = pgTable(
  'articles',
  {
    id: serial('id').primaryKey(),
    title: text('title').notNull(),
    slug: text('slug').notNull().unique(),
    featuredImage: text('featured_image').notNull().default(''),
    imageAlt: text('image_alt').notNull().default(''),
    shortDescription: text('short_description').notNull().default(''),
    contentHtml: text('content_html').notNull().default(''),
    authorName: text('author_name').notNull().default('Spectrum Editorial Desk'),
    authorId: integer('author_id').references(() => profiles.id, { onDelete: 'set null' }),
    categoryId: integer('category_id').references(() => articleCategories.id, { onDelete: 'set null' }),
    categoryName: text('category_name').notNull().default('Association Update'),
    tags: text('tags').array().notNull().default([]),
    relatedArticleIds: integer('related_article_ids').array().notNull().default([]),
    readingTime: text('reading_time').notNull().default('3 min read'),
    dateLabel: text('date_label').notNull().default(''),
    status: text('status').notNull().default('draft'), // 'draft' | 'pending_review' | 'published' | 'scheduled' | 'archived'
    publishedAt: timestamp('published_at'),
    scheduledAt: timestamp('scheduled_at'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [index('articles_status_idx').on(table.status)]
);

// 4. Board Members & Advisors
export const boardMembers = pgTable(
  'board_members',
  {
    id: serial('id').primaryKey(),
    name: text('name').notNull(),
    position: text('position').notNull(), // President, Vice President, Secretary, Joint Secretary, Treasurer, Board Member, Founding Advisor, Legal Advisor
    category: text('category').notNull().default('executive'), // 'executive' | 'advisor'
    subRole: text('sub_role').notNull().default(''),
    location: text('location').notNull().default('Kathmandu, Nepal'),
    image: text('image').notNull().default(''),
    shortBio: text('short_bio').notNull().default(''),
    fullBio: text('full_bio').notNull().default(''),
    experience: text('experience').notNull().default(''),
    socialLinks: jsonb('social_links').$type<{
      facebook?: string;
      instagram?: string;
      website?: string;
      linkedin?: string;
    }>().default({}),
    displayOrder: integer('display_order').notNull().default(0),
    featured: boolean('featured').notNull().default(false),
    status: text('status').notNull().default('published'), // 'draft' | 'pending_review' | 'published' | 'scheduled' | 'archived'
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [index('board_members_order_idx').on(table.category, table.displayOrder)]
);

// 5. Artists & Members
export const artistCategories = pgTable('artist_categories', {
  id: serial('id').primaryKey(),
  name: text('name').notNull().unique(),
  slug: text('slug').notNull().unique(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const artists = pgTable(
  'artists',
  {
    id: serial('id').primaryKey(),
    slug: text('slug').notNull().unique(),
    name: text('name').notNull(),
    categoryId: integer('category_id').references(() => artistCategories.id, { onDelete: 'set null' }),
    artistCategory: text('artist_category').notNull().default('Visual Artist'),
    discipline: text('discipline').notNull().default('Visual Artists'),
    location: text('location').notNull().default('Kathmandu, Nepal'),
    shortBio: text('short_bio').notNull().default(''),
    bio: text('bio').notNull().default(''),
    education: text('education').notNull().default(''),
    experience: text('experience').notNull().default(''),
    awards: text('awards').notNull().default(''),
    image: text('image').notNull().default(''),
    portfolioUrl: text('portfolio_url').notNull().default(''),
    socials: jsonb('socials').$type<{
      instagram?: string;
      facebook?: string;
      website?: string;
    }>().default({}),
    selectedArtworks: text('selected_artworks').array().notNull().default([]),
    featured: boolean('featured').notNull().default(false),
    displayOrder: integer('display_order').notNull().default(0),
    status: text('status').notNull().default('published'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [index('artists_featured_idx').on(table.featured, table.displayOrder)]
);

// 6. Events & Activities
export const eventCategories = pgTable('event_categories', {
  id: serial('id').primaryKey(),
  name: text('name').notNull().unique(),
  slug: text('slug').notNull().unique(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const events = pgTable(
  'events',
  {
    id: serial('id').primaryKey(),
    slug: text('slug').notNull().unique(),
    title: text('title').notNull(),
    categoryId: integer('category_id').references(() => eventCategories.id, { onDelete: 'set null' }),
    eventType: text('event_type').notNull().default('Art Exhibition'),
    eventStatus: text('event_status').notNull().default('upcoming'), // 'upcoming' | 'ongoing' | 'completed' | 'cancelled'
    status: text('status').notNull().default('published'), // 'draft' | 'pending_review' | 'published' | 'scheduled' | 'archived'
    featuredImage: text('featured_image').notNull().default(''),
    shortDescription: text('short_description').notNull().default(''),
    description: text('description').notNull().default(''),
    fullDetails: text('full_details').array().notNull().default([]),
    eventReport: text('event_report').notNull().default(''),
    dateLabel: text('date_label').notNull().default(''),
    startDate: text('start_date').notNull().default(''),
    endDate: text('end_date').notNull().default(''),
    eventTime: text('event_time').notNull().default(''),
    location: text('location').notNull().default('Kathmandu, Nepal'),
    organizer: text('organizer').notNull().default('Spectrum Art Association'),
    registrationInfo: text('registration_info').notNull().default(''),
    galleryImages: text('gallery_images').array().notNull().default([]),
    scheduledAt: timestamp('scheduled_at'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [index('events_status_idx').on(table.status, table.eventStatus)]
);

// 7. Paintings
export const paintings = pgTable(
  'paintings',
  {
    id: serial('id').primaryKey(),
    slug: text('slug').notNull().unique(),
    title: text('title').notNull(),
    artistName: text('artist_name').notNull().default('Spectrum Art Association Collection'),
    artistId: integer('artist_id').references(() => artists.id, { onDelete: 'set null' }),
    category: text('category').notNull().default('Paintings'),
    medium: text('medium').notNull().default(''),
    materials: text('materials').notNull().default(''),
    dimensions: text('dimensions').notNull().default(''),
    year: text('year').notNull().default(''),
    location: text('location').notNull().default('Kathmandu, Nepal'),
    image: text('image').notNull().default(''),
    alt: text('alt').notNull().default(''),
    description: text('description').notNull().default(''),
    featured: boolean('featured').notNull().default(false),
    displayOrder: integer('display_order').notNull().default(0),
    status: text('status').notNull().default('published'), // 'draft' | 'pending_review' | 'published' | 'scheduled' | 'archived'
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    index('paintings_featured_idx').on(table.featured, table.displayOrder),
    index('paintings_artist_idx').on(table.artistId),
  ]
);

// 8. Visual Art Gallery Collections (relational link to paintings without duplication)
export const galleries = pgTable('galleries', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  slug: text('slug').notNull().unique(),
  coverImage: text('cover_image').notNull().default(''),
  description: text('description').notNull().default(''),
  category: text('category').notNull().default('Paintings'),
  associatedArtistIds: integer('associated_artist_ids').array().notNull().default([]),
  publishedAt: timestamp('published_at'),
  displayOrder: integer('display_order').notNull().default(0),
  featured: boolean('featured').notNull().default(false),
  status: text('status').notNull().default('published'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const galleryImages = pgTable(
  'gallery_images',
  {
    id: serial('id').primaryKey(),
    galleryId: integer('gallery_id')
      .notNull()
      .references(() => galleries.id, { onDelete: 'cascade' }),
    paintingId: integer('painting_id').references(() => paintings.id, { onDelete: 'set null' }),
    imageUrl: text('image_url').notNull(),
    title: text('title').notNull().default(''),
    caption: text('caption').notNull().default(''),
    altText: text('alt_text').notNull().default(''),
    category: text('category').notNull().default(''),
    sortOrder: integer('sort_order').notNull().default(0),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('gallery_images_gallery_idx').on(table.galleryId, table.sortOrder)]
);

// 9. Media Library + Persistent Binary Storage
export const media = pgTable('media', {
  id: serial('id').primaryKey(),
  filename: text('filename').notNull(),
  originalName: text('original_name').notNull(),
  mimeType: text('mime_type').notNull(),
  fileSize: integer('file_size').notNull().default(0),
  width: integer('width'),
  height: integer('height'),
  url: text('url').notNull().unique(),
  altText: text('alt_text').notNull().default(''),
  caption: text('caption').notNull().default(''),
  isExternal: boolean('is_external').notNull().default(false), // true for static /images/... assets, false for DB-persisted uploads
  uploadedBy: integer('uploaded_by').references(() => profiles.id, { onDelete: 'set null' }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const mediaBlobs = pgTable('media_blobs', {
  id: serial('id').primaryKey(),
  mediaId: integer('media_id')
    .notNull()
    .unique()
    .references(() => media.id, { onDelete: 'cascade' }),
  mimeType: text('mime_type').notNull(),
  dataBase64: text('data_base64').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 10. Centralized SEO & Schema Metadata
export const seoMetadata = pgTable(
  'seo_metadata',
  {
    id: serial('id').primaryKey(),
    entityType: text('entity_type').notNull(), // 'page' | 'article' | 'event' | 'artist' | 'painting' | 'gallery'
    entityKey: text('entity_key').notNull(), // slug
    seoTitle: text('seo_title').notNull().default(''),
    metaDescription: text('meta_description').notNull().default(''),
    focusKeyword: text('focus_keyword').notNull().default(''),
    secondaryKeywords: text('secondary_keywords').array().notNull().default([]),
    canonicalUrl: text('canonical_url').notNull().default(''),
    robotsIndex: boolean('robots_index').notNull().default(true),
    robotsFollow: boolean('robots_follow').notNull().default(true),
    ogTitle: text('og_title').notNull().default(''),
    ogDescription: text('og_description').notNull().default(''),
    ogImage: text('og_image').notNull().default(''),
    twitterTitle: text('twitter_title').notNull().default(''),
    twitterDescription: text('twitter_description').notNull().default(''),
    twitterImage: text('twitter_image').notNull().default(''),
    schemaType: text('schema_type').notNull().default('WebPage'),
    customJsonLd: text('custom_json_ld').notNull().default(''),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [uniqueIndex('seo_entity_unique_idx').on(table.entityType, table.entityKey)]
);

// 11. Redirects (301 / 302)
export const redirects = pgTable('redirects', {
  id: serial('id').primaryKey(),
  sourcePath: text('source_path').notNull().unique(),
  destinationPath: text('destination_path').notNull(),
  statusCode: integer('status_code').notNull().default(301),
  active: boolean('active').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 12. Navigation Menu Items
export const navigationItems = pgTable(
  'navigation_items',
  {
    id: serial('id').primaryKey(),
    label: text('label').notNull(),
    href: text('href').notNull(),
    parentId: integer('parent_id'),
    sortOrder: integer('sort_order').notNull().default(0),
    enabled: boolean('enabled').notNull().default(true),
    isExternal: boolean('is_external').notNull().default(false),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [index('nav_order_idx').on(table.sortOrder)]
);

// 13. Site Settings (Contact, Social, General, SEO Defaults)
export const siteSettings = pgTable('site_settings', {
  id: serial('id').primaryKey(),
  settingKey: text('setting_key').notNull().unique(), // 'contact' | 'social' | 'general' | 'seo_defaults'
  settingValue: jsonb('setting_value').$type<Record<string, unknown>>().notNull().default({}),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 14. Contact Messages Inbox
export const contactMessages = pgTable('contact_messages', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull(),
  phone: text('phone').notNull().default(''),
  subject: text('subject').notNull().default(''),
  message: text('message').notNull(),
  status: text('status').notNull().default('unread'), // 'unread' | 'read' | 'replied'
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 15. Activity Logs
export const activityLogs = pgTable(
  'activity_logs',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id').references(() => profiles.id, { onDelete: 'set null' }),
    userEmail: text('user_email').notNull().default('system'),
    action: text('action').notNull(), // 'create' | 'update' | 'delete' | 'publish' | 'unpublish' | 'login' | 'upload'
    entityType: text('entity_type').notNull(),
    entityLabel: text('entity_label').notNull().default(''),
    details: text('details').notNull().default(''),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('activity_logs_created_idx').on(table.createdAt)]
);

// Relations
export const pagesRelations = relations(pages, ({ many, one }) => ({
  sections: many(pageSections),
  author: one(profiles, { fields: [pages.authorId], references: [profiles.id] }),
}));

export const pageSectionsRelations = relations(pageSections, ({ one }) => ({
  page: one(pages, { fields: [pageSections.pageId], references: [pages.id] }),
}));

export const artistsRelations = relations(artists, ({ many, one }) => ({
  paintings: many(paintings),
  category: one(artistCategories, { fields: [artists.categoryId], references: [artistCategories.id] }),
}));

export const paintingsRelations = relations(paintings, ({ one, many }) => ({
  artist: one(artists, { fields: [paintings.artistId], references: [artists.id] }),
  galleryLinks: many(galleryImages),
}));

export const galleriesRelations = relations(galleries, ({ many }) => ({
  images: many(galleryImages),
}));

export const galleryImagesRelations = relations(galleryImages, ({ one }) => ({
  gallery: one(galleries, { fields: [galleryImages.galleryId], references: [galleries.id] }),
  painting: one(paintings, { fields: [galleryImages.paintingId], references: [paintings.id] }),
}));
