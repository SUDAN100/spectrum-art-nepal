import { desc, eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '../../../../db/index.ts';
import { contactMessages, siteSettings } from '../../../../db/schema.ts';
import { logCmsActivity, requireCmsUser } from '../../../../lib/auth-server.ts';
import { revalidatePublicSite } from '../../../../lib/revalidate-site.ts';

const patchSettingSchema = z.object({
  settingKey: z.enum(['contact', 'social', 'general', 'seo_defaults']),
  settingValue: z.record(z.string(), z.unknown()),
});

const patchMessageSchema = z.object({
  messageId: z.number().int().positive(),
  status: z.enum(['unread', 'read', 'replied']),
});

const deleteMessageSchema = z.object({
  messageId: z.number().int().positive(),
});

export async function GET(req: Request) {
  const auth = await requireCmsUser(req, 'editor');
  if (auth.errorResponse) return auth.errorResponse;
  try {
    const [settingsRows, messages] = await Promise.all([
      db.select().from(siteSettings),
      db.select().from(contactMessages).orderBy(desc(contactMessages.createdAt), desc(contactMessages.id)).limit(100),
    ]);
    const settings: Record<string, Record<string, unknown>> = {};
    for (const row of settingsRows) {
      settings[row.settingKey] = row.settingValue;
    }
    return NextResponse.json({ settings, messages });
  } catch (err) {
    console.error('Failed to load settings:', err);
    return NextResponse.json({ error: 'Failed to load settings.' }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  const auth = await requireCmsUser(req, 'editor');
  if (auth.errorResponse) return auth.errorResponse;
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON.' }, { status: 400 });
  }

  // Contact message status update
  if (body && typeof body === 'object' && 'messageId' in body) {
    const parsedMsg = patchMessageSchema.safeParse(body);
    if (!parsedMsg.success) {
      return NextResponse.json({ error: 'Invalid message status payload.' }, { status: 400 });
    }
    try {
      const [updated] = await db
        .update(contactMessages)
        .set({ status: parsedMsg.data.status })
        .where(eq(contactMessages.id, parsedMsg.data.messageId))
        .returning();
      if (!updated) return NextResponse.json({ error: 'Message not found.' }, { status: 404 });
      return NextResponse.json({ message: updated });
    } catch (err) {
      console.error('Failed to update message status:', err);
      return NextResponse.json({ error: 'Failed to update message.' }, { status: 500 });
    }
  }

  const parsed = patchSettingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Invalid setting payload.' }, { status: 400 });
  }
  try {
    const existing = await db
      .select()
      .from(siteSettings)
      .where(eq(siteSettings.settingKey, parsed.data.settingKey))
      .limit(1);

    let saved: typeof siteSettings.$inferSelect;
    if (existing.length > 0) {
      const [updated] = await db
        .update(siteSettings)
        .set({ settingValue: parsed.data.settingValue, updatedAt: new Date() })
        .where(eq(siteSettings.id, existing[0].id))
        .returning();
      saved = updated;
    } else {
      const [inserted] = await db
        .insert(siteSettings)
        .values({ settingKey: parsed.data.settingKey, settingValue: parsed.data.settingValue })
        .returning();
      saved = inserted;
    }

    await logCmsActivity(auth.user, 'update', 'settings', saved.settingKey);
    revalidatePublicSite();
    return NextResponse.json({ setting: saved });
  } catch (err) {
    console.error('Failed to update setting:', err);
    return NextResponse.json({ error: 'Failed to save setting.' }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const auth = await requireCmsUser(req, 'editor');
  if (auth.errorResponse) return auth.errorResponse;
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON.' }, { status: 400 });
  }
  const parsed = deleteMessageSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid message ID.' }, { status: 400 });
  }
  try {
    await db.delete(contactMessages).where(eq(contactMessages.id, parsed.data.messageId));
    await logCmsActivity(auth.user, 'delete', 'contact_message', `#${parsed.data.messageId}`);
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('Failed to delete message:', err);
    return NextResponse.json({ error: 'Failed to delete message.' }, { status: 500 });
  }
}
