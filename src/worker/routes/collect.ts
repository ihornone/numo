import { and, desc, eq, gte } from 'drizzle-orm';
import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { isbot } from 'isbot';
import { UAParser } from 'ua-parser-js';
import { z } from 'zod';
import { getDb } from '../db';
import { eventData, events, sessions, websites } from '../db/schema';
import type { AppEnv } from '../lib/auth';
import { sha256Hex } from '../lib/crypto';

const collectSchema = z.object({
  websiteId: z.string().min(1),
  type: z.enum(['pageview', 'custom']).default('pageview'),
  eventName: z.string().max(120).optional(),
  url: z.string().max(2048).default('/'),
  title: z.string().max(500).optional(),
  referrer: z.string().max(2048).optional(),
  screen: z.string().max(32).optional(),
  language: z.string().max(32).optional(),
  data: z.record(z.string(), z.union([z.string(), z.number(), z.boolean()])).optional(),
});

const VISIT_TIMEOUT_MS = 30 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

function parseUrlParts(rawUrl: string) {
  try {
    const parsed = new URL(rawUrl, 'https://numo.local');
    const sp = parsed.searchParams;
    const utmSource = sp.get('utm_source')?.slice(0, 120) || null;
    const utmMedium = sp.get('utm_medium')?.slice(0, 120) || null;
    const utmCampaign = sp.get('utm_campaign')?.slice(0, 120) || null;
    const utmTerm = sp.get('utm_term')?.slice(0, 120) || null;
    const utmContent = sp.get('utm_content')?.slice(0, 120) || null;

    return {
      urlPath: parsed.pathname || '/',
      urlQuery: parsed.search ? parsed.search.slice(1, 500) : null,
      utmSource,
      utmMedium,
      utmCampaign,
      utmTerm,
      utmContent,
    };
  } catch {
    return {
      urlPath: '/',
      urlQuery: null,
      utmSource: null,
      utmMedium: null,
      utmCampaign: null,
      utmTerm: null,
      utmContent: null,
    };
  }
}

function parseReferrerParts(rawReferrer: string | undefined, websiteDomain: string) {
  if (!rawReferrer) return { referrerDomain: null, referrerPath: null };
  try {
    const parsed = new URL(rawReferrer);
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase();
    const own = websiteDomain.replace(/^www\./, '').toLowerCase();
    if (!host || host === own) {
      return { referrerDomain: null, referrerPath: null };
    }
    return {
      referrerDomain: host,
      referrerPath: parsed.pathname || '/',
    };
  } catch {
    return { referrerDomain: null, referrerPath: null };
  }
}

function detectDevice(uaDeviceType: string | undefined, screen: string | undefined): string {
  if (uaDeviceType) return uaDeviceType;
  if (screen) {
    const width = Number(screen.split('x')[0]);
    if (!Number.isNaN(width) && width > 0 && width <= 1440) return 'laptop';
  }
  return 'desktop';
}

export const collectRouter = new Hono<AppEnv>();

collectRouter.use(
  '*',
  cors({
    origin: (origin) => origin || '*',
    allowMethods: ['POST', 'OPTIONS'],
    allowHeaders: ['Content-Type'],
    credentials: true,
    maxAge: 86400,
  }),
);

collectRouter.post('/', async (c) => {
  const ua = c.req.header('User-Agent') || '';
  if (isbot(ua)) {
    return c.json({ ok: true, ignored: 'bot' });
  }

  let json: unknown;
  try {
    const raw = await c.req.text();
    json = JSON.parse(raw);
  } catch {
    return c.json({ error: 'Invalid JSON' }, 400);
  }

  const parsed = collectSchema.safeParse(json);
  if (!parsed.success) {
    return c.json({ error: 'Invalid payload' }, 400);
  }

  const payload = parsed.data;
  const db = getDb(c.env.DB);

  const site = await db
    .select({ id: websites.id, domain: websites.domain })
    .from(websites)
    .where(eq(websites.id, payload.websiteId))
    .get();

  if (!site) {
    return c.json({ error: 'Website not found' }, 404);
  }

  const now = Date.now();
  const ip =
    c.req.header('cf-connecting-ip') ||
    c.req.header('x-forwarded-for')?.split(',')[0]?.trim() ||
    '0.0.0.0';
  const dayBucket = Math.floor(now / DAY_MS);
  const visitorHash = await sha256Hex(`${site.id}:${ip}:${ua}:${dayBucket}`);

  const cf = (c.req.raw as Request & { cf?: Record<string, unknown> }).cf;
  const country =
    (typeof cf?.country === 'string' ? cf.country : null) ||
    c.req.header('cf-ipcountry') ||
    null;
  const region =
    (typeof cf?.regionCode === 'string' ? cf.regionCode : null) ||
    c.req.header('cf-region-code') ||
    null;
  const city =
    (typeof cf?.city === 'string' ? cf.city : null) ||
    c.req.header('cf-ipcity') ||
    null;

  const uaParsed = UAParser(ua);
  const browser = uaParsed.browser.name || null;
  const os = uaParsed.os.name || null;
  const device = detectDevice(uaParsed.device.type, payload.screen);

  // Reuse session from today if present
  let session = await db
    .select()
    .from(sessions)
    .where(
      and(
        eq(sessions.websiteId, site.id),
        eq(sessions.visitorHash, visitorHash),
        gte(sessions.createdAt, now - DAY_MS),
      ),
    )
    .orderBy(desc(sessions.createdAt))
    .get();

  let visitId: string;

  if (!session) {
    const sessionId = crypto.randomUUID();
    visitId = crypto.randomUUID();
    await db.insert(sessions).values({
      id: sessionId,
      websiteId: site.id,
      visitorHash,
      country,
      region,
      city,
      browser,
      os,
      device,
      screen: payload.screen || null,
      language: payload.language?.split(',')[0] || null,
      createdAt: now,
      lastSeenAt: now,
    });
    session = {
      id: sessionId,
      websiteId: site.id,
      visitorHash,
      country,
      region,
      city,
      browser,
      os,
      device,
      screen: payload.screen || null,
      language: payload.language?.split(',')[0] || null,
      createdAt: now,
      lastSeenAt: now,
    };
  } else {
    const isSameVisit = now - session.lastSeenAt <= VISIT_TIMEOUT_MS;
    if (isSameVisit) {
      const lastEvent = await db
        .select({ visitId: events.visitId })
        .from(events)
        .where(eq(events.sessionId, session.id))
        .orderBy(desc(events.createdAt))
        .get();
      visitId = lastEvent?.visitId || crypto.randomUUID();
    } else {
      visitId = crypto.randomUUID();
    }

    await db
      .update(sessions)
      .set({ lastSeenAt: now })
      .where(eq(sessions.id, session.id));
  }

  const urlParts = parseUrlParts(payload.url);
  const refParts = parseReferrerParts(payload.referrer, site.domain);
  const eventId = crypto.randomUUID();

  await db.insert(events).values({
    id: eventId,
    websiteId: site.id,
    sessionId: session.id,
    visitId,
    eventType: payload.type,
    eventName: payload.type === 'custom' ? payload.eventName || 'event' : null,
    urlPath: urlParts.urlPath,
    urlQuery: urlParts.urlQuery,
    pageTitle: payload.title || null,
    referrerDomain: refParts.referrerDomain,
    referrerPath: refParts.referrerPath,
    utmSource: urlParts.utmSource,
    utmMedium: urlParts.utmMedium,
    utmCampaign: urlParts.utmCampaign,
    utmTerm: urlParts.utmTerm,
    utmContent: urlParts.utmContent,
    createdAt: now,
  });

  if (payload.data && Object.keys(payload.data).length > 0) {
    const rows = Object.entries(payload.data)
      .slice(0, 20)
      .map(([key, value]) => ({
        id: crypto.randomUUID(),
        eventId,
        websiteId: site.id,
        key: key.slice(0, 100),
        value: String(value).slice(0, 500),
        createdAt: now,
      }));
    if (rows.length > 0) {
      await db.insert(eventData).values(rows);
    }
  }

  return c.json({ ok: true, id: eventId });
});
