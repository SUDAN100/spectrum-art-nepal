import { desc, eq, sql } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { db } from '../../../../db/index.ts';
import {
  activityLogs,
  articles,
  artists,
  boardMembers,
  contactMessages,
  events,
  galleryImages,
  media,
  pages,
  paintings,
} from '../../../../db/schema.ts';
import { requireCmsUser } from '../../../../lib/auth-server.ts';

export async function GET(req: Request) {
  const auth = await requireCmsUser(req, 'author');
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const [
      pageStats,
      articleCount,
      boardCount,
      artistCount,
      eventCount,
      paintingCount,
      galleryImgCount,
      mediaCount,
      unreadMsgs,
      pendingArticles,
      recentLogs,
      recentArticles,
      upcomingEvents,
    ] = await Promise.all([
      db
        .select({
          published: sql<number>`count(*) filter (where ${pages.status} = 'published')::int`,
          draft: sql<number>`count(*) filter (where ${pages.status} = 'draft')::int`,
        })
        .from(pages),
      db.select({ total: sql<number>`count(*)::int` }).from(articles),
      db.select({ total: sql<number>`count(*)::int` }).from(boardMembers),
      db.select({ total: sql<number>`count(*)::int` }).from(artists),
      db.select({ total: sql<number>`count(*)::int` }).from(events),
      db.select({ total: sql<number>`count(*)::int` }).from(paintings),
      db.select({ total: sql<number>`count(*)::int` }).from(galleryImages),
      db.select({ total: sql<number>`count(*)::int` }).from(media),
      db
        .select({ total: sql<number>`count(*)::int` })
        .from(contactMessages)
        .where(eq(contactMessages.status, 'unread')),
      db
        .select({ total: sql<number>`count(*)::int` })
        .from(articles)
        .where(eq(articles.status, 'pending_review')),
      db.select().from(activityLogs).orderBy(desc(activityLogs.createdAt)).limit(12),
      db
        .select({
          id: articles.id,
          title: articles.title,
          slug: articles.slug,
          status: articles.status,
          categoryName: articles.categoryName,
          authorName: articles.authorName,
          dateLabel: articles.dateLabel,
          updatedAt: articles.updatedAt,
        })
        .from(articles)
        .orderBy(desc(articles.updatedAt))
        .limit(5),
      db
        .select({
          id: events.id,
          title: events.title,
          eventStatus: events.eventStatus,
          status: events.status,
          dateLabel: events.dateLabel,
          location: events.location,
        })
        .from(events)
        .where(eq(events.eventStatus, 'upcoming'))
        .orderBy(desc(events.id))
        .limit(5),
    ]);

    return NextResponse.json({
      stats: {
        publishedPages: pageStats[0]?.published ?? 0,
        draftPages: pageStats[0]?.draft ?? 0,
        articles: articleCount[0]?.total ?? 0,
        boardMembers: boardCount[0]?.total ?? 0,
        artists: artistCount[0]?.total ?? 0,
        events: eventCount[0]?.total ?? 0,
        paintings: paintingCount[0]?.total ?? 0,
        galleryImages: galleryImgCount[0]?.total ?? 0,
        media: mediaCount[0]?.total ?? 0,
        unreadMessages: unreadMsgs[0]?.total ?? 0,
        pendingReviews: pendingArticles[0]?.total ?? 0,
      },
      recentLogs,
      recentArticles,
      upcomingEvents,
    });
  } catch (err) {
    console.error('CMS overview error:', err);
    return NextResponse.json({ error: 'Failed to load dashboard overview.' }, { status: 500 });
  }
}
