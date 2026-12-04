import { and, desc, eq, gte, inArray, lte, sql, type SQL } from 'drizzle-orm';
import { getDb } from '../db';
import { eventData, events, goals, sessions, websites } from '../db/schema';

export type DateRangeKey = '24h' | '7d' | '30d' | '90d';

export interface AnalyticsFilter {
  userId: string;
  websiteId: string | 'all';
  range: DateRangeKey;
  country?: string;
  browser?: string;
  os?: string;
  device?: string;
  urlPath?: string;
  referrerDomain?: string;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
}

const RANGE_MS: Record<DateRangeKey, number> = {
  '24h': 24 * 60 * 60 * 1000,
  '7d': 7 * 24 * 60 * 60 * 1000,
  '30d': 30 * 24 * 60 * 60 * 1000,
  '90d': 90 * 24 * 60 * 60 * 1000,
};

export function parseRangeKey(raw: string | undefined): DateRangeKey {
  if (raw === '24h' || raw === '7d' || raw === '30d' || raw === '90d') {
    return raw;
  }
  return '30d';
}

function getBounds(range: DateRangeKey, now = Date.now()) {
  const duration = RANGE_MS[range];
  const start = now - duration;
  const prevStart = start - duration;
  return { start, end: now, prevStart, prevEnd: start };
}

async function resolveAllowedWebsiteIds(
  d1: D1Database,
  userId: string,
  websiteId: string | 'all',
): Promise<string[]> {
  if (userId === '__share__' && websiteId !== 'all') {
    return [websiteId];
  }
  const db = getDb(d1);
  if (websiteId === 'all') {
    const rows = await db
      .select({ id: websites.id })
      .from(websites)
      .where(eq(websites.userId, userId));
    return rows.map((r) => r.id);
  }
  const site = await db
    .select({ id: websites.id })
    .from(websites)
    .where(and(eq(websites.id, websiteId), eq(websites.userId, userId)))
    .get();
  return site ? [site.id] : [];
}

function buildEventWhere(
  filter: AnalyticsFilter,
  allowedIds: string[],
  start: number,
  end: number,
): SQL[] {
  const conds: SQL[] = [
    inArray(events.websiteId, allowedIds),
    gte(events.createdAt, start),
    lte(events.createdAt, end),
  ];
  if (filter.urlPath) conds.push(eq(events.urlPath, filter.urlPath));
  if (filter.referrerDomain) conds.push(eq(events.referrerDomain, filter.referrerDomain));
  if (filter.utmSource) conds.push(eq(events.utmSource, filter.utmSource));
  if (filter.utmMedium) conds.push(eq(events.utmMedium, filter.utmMedium));
  if (filter.utmCampaign) conds.push(eq(events.utmCampaign, filter.utmCampaign));
  if (filter.country) conds.push(eq(sessions.country, filter.country));
  if (filter.browser) conds.push(eq(sessions.browser, filter.browser));
  if (filter.os) conds.push(eq(sessions.os, filter.os));
  if (filter.device) conds.push(eq(sessions.device, filter.device));
  return conds;
}

function needsSessionJoin(filter: AnalyticsFilter): boolean {
  return Boolean(filter.country || filter.browser || filter.os || filter.device);
}

async function computePeriodKpis(
  d1: D1Database,
  filter: AnalyticsFilter,
  allowedIds: string[],
  start: number,
  end: number,
) {
  if (allowedIds.length === 0) {
    return { pageviews: 0, visitors: 0, visits: 0, bounces: 0, bounceRate: 0, avgDurationSec: 0 };
  }
  const db = getDb(d1);
  const conds = buildEventWhere(filter, allowedIds, start, end);
  conds.push(eq(events.eventType, 'pageview'));

  const baseQuery = db
    .select({
      pageviews: sql<number>`count(*)`,
      visitors: sql<number>`count(distinct ${events.sessionId})`,
      visits: sql<number>`count(distinct ${events.visitId})`,
    })
    .from(events);

  const row = needsSessionJoin(filter)
    ? await baseQuery
        .innerJoin(sessions, eq(events.sessionId, sessions.id))
        .where(and(...conds))
        .get()
    : await baseQuery.where(and(...conds)).get();

  // Compute bounces & avg visit duration from visit aggregates
  const visitStatsQuery = db
    .select({
      visitId: events.visitId,
      cnt: sql<number>`count(*)`,
      minT: sql<number>`min(${events.createdAt})`,
      maxT: sql<number>`max(${events.createdAt})`,
    })
    .from(events);

  const visitRows = needsSessionJoin(filter)
    ? await visitStatsQuery
        .innerJoin(sessions, eq(events.sessionId, sessions.id))
        .where(and(...conds))
        .groupBy(events.visitId)
    : await visitStatsQuery.where(and(...conds)).groupBy(events.visitId);

  let bounces = 0;
  let totalDurationMs = 0;
  for (const v of visitRows) {
    if (Number(v.cnt) === 1) bounces += 1;
    totalDurationMs += Math.max(0, Number(v.maxT) - Number(v.minT));
  }

  const visits = Number(row?.visits || 0);
  const bounceRate = visits > 0 ? Math.round((bounces / visits) * 100) : 0;
  const avgDurationSec = visits > 0 ? Math.round(totalDurationMs / visits / 1000) : 0;

  return {
    pageviews: Number(row?.pageviews || 0),
    visitors: Number(row?.visitors || 0),
    visits,
    bounces,
    bounceRate,
    avgDurationSec,
  };
}

function pctDelta(current: number, previous: number): number {
  if (previous === 0) return current > 0 ? 100 : 0;
  return Math.round(((current - previous) / previous) * 1000) / 10;
}

export async function getOverviewAnalytics(d1: D1Database, filter: AnalyticsFilter) {
  const allowedIds = await resolveAllowedWebsiteIds(d1, filter.userId, filter.websiteId);
  const { start, end, prevStart, prevEnd } = getBounds(filter.range);
  const [current, previous] = await Promise.all([
    computePeriodKpis(d1, filter, allowedIds, start, end),
    computePeriodKpis(d1, filter, allowedIds, prevStart, prevEnd),
  ]);

  if (allowedIds.length === 0) {
    return {
      range: filter.range,
      kpis: {
        ...current,
        deltas: { pageviews: 0, visitors: 0, visits: 0, bounceRate: 0, avgDurationSec: 0 },
      },
      series: [],
    };
  }

  const db = getDb(d1);
  const conds = buildEventWhere(filter, allowedIds, start, end);
  conds.push(eq(events.eventType, 'pageview'));

  const bucketExpr =
    filter.range === '24h'
      ? sql<string>`strftime('%Y-%m-%d %H:00', ${events.createdAt} / 1000, 'unixepoch')`
      : sql<string>`strftime('%Y-%m-%d', ${events.createdAt} / 1000, 'unixepoch')`;

  const tsQuery = db
    .select({
      bucket: bucketExpr,
      pageviews: sql<number>`count(*)`,
      visitors: sql<number>`count(distinct ${events.sessionId})`,
    })
    .from(events);

  const series = needsSessionJoin(filter)
    ? await tsQuery
        .innerJoin(sessions, eq(events.sessionId, sessions.id))
        .where(and(...conds))
        .groupBy(bucketExpr)
        .orderBy(bucketExpr)
    : await tsQuery.where(and(...conds)).groupBy(bucketExpr).orderBy(bucketExpr);

  return {
    range: filter.range,
    kpis: {
      ...current,
      deltas: {
        pageviews: pctDelta(current.pageviews, previous.pageviews),
        visitors: pctDelta(current.visitors, previous.visitors),
        visits: pctDelta(current.visits, previous.visits),
        bounceRate: pctDelta(current.bounceRate, previous.bounceRate),
        avgDurationSec: pctDelta(current.avgDurationSec, previous.avgDurationSec),
      },
    },
    series: series.map((s) => ({
      date: s.bucket,
      pageviews: Number(s.pageviews),
      visitors: Number(s.visitors),
    })),
  };
}

export interface BreakdownItem {
  value: string;
  count: number;
  visitors: number;
}

async function queryEventBreakdown(
  d1: D1Database,
  filter: AnalyticsFilter,
  column:
    | typeof events.urlPath
    | typeof events.referrerDomain
    | typeof events.utmSource
    | typeof events.utmMedium
    | typeof events.utmCampaign
    | typeof events.utmTerm
    | typeof events.utmContent,
  limit = 15,
): Promise<BreakdownItem[]> {
  const allowedIds = await resolveAllowedWebsiteIds(d1, filter.userId, filter.websiteId);
  if (allowedIds.length === 0) return [];
  const { start, end } = getBounds(filter.range);
  const db = getDb(d1);
  const conds = buildEventWhere(filter, allowedIds, start, end);
  conds.push(eq(events.eventType, 'pageview'));
  conds.push(sql`${column} is not null and ${column} != ''`);

  const base = db
    .select({
      value: sql<string>`${column}`,
      count: sql<number>`count(*)`,
      visitors: sql<number>`count(distinct ${events.sessionId})`,
    })
    .from(events);

  const rows = needsSessionJoin(filter)
    ? await base
        .innerJoin(sessions, eq(events.sessionId, sessions.id))
        .where(and(...conds))
        .groupBy(column)
        .orderBy(desc(sql`count(*)`))
        .limit(limit)
    : await base
        .where(and(...conds))
        .groupBy(column)
        .orderBy(desc(sql`count(*)`))
        .limit(limit);

  return rows.map((r) => ({
    value: r.value,
    count: Number(r.count),
    visitors: Number(r.visitors),
  }));
}

async function querySessionBreakdown(
  d1: D1Database,
  filter: AnalyticsFilter,
  column:
    | typeof sessions.country
    | typeof sessions.city
    | typeof sessions.browser
    | typeof sessions.os
    | typeof sessions.device
    | typeof sessions.language
    | typeof sessions.screen,
  limit = 15,
): Promise<BreakdownItem[]> {
  const allowedIds = await resolveAllowedWebsiteIds(d1, filter.userId, filter.websiteId);
  if (allowedIds.length === 0) return [];
  const { start, end } = getBounds(filter.range);
  const db = getDb(d1);
  const conds = buildEventWhere(filter, allowedIds, start, end);
  conds.push(eq(events.eventType, 'pageview'));
  conds.push(sql`${column} is not null and ${column} != ''`);

  const rows = await db
    .select({
      value: sql<string>`${column}`,
      count: sql<number>`count(*)`,
      visitors: sql<number>`count(distinct ${events.sessionId})`,
    })
    .from(events)
    .innerJoin(sessions, eq(events.sessionId, sessions.id))
    .where(and(...conds))
    .groupBy(column)
    .orderBy(desc(sql`count(distinct ${events.sessionId})`))
    .limit(limit);

  return rows.map((r) => ({
    value: r.value,
    count: Number(r.count),
    visitors: Number(r.visitors),
  }));
}

export async function getTrafficAnalytics(d1: D1Database, filter: AnalyticsFilter) {
  const [pages, referrers, utmSources, utmMediums, utmCampaigns, utmTerms, utmContents] =
    await Promise.all([
      queryEventBreakdown(d1, filter, events.urlPath, 20),
      queryEventBreakdown(d1, filter, events.referrerDomain, 20),
      queryEventBreakdown(d1, filter, events.utmSource, 20),
      queryEventBreakdown(d1, filter, events.utmMedium, 20),
      queryEventBreakdown(d1, filter, events.utmCampaign, 20),
      queryEventBreakdown(d1, filter, events.utmTerm, 20),
      queryEventBreakdown(d1, filter, events.utmContent, 20),
    ]);

  return {
    pages,
    referrers,
    utmSources,
    utmMediums,
    utmCampaigns,
    utmTerms,
    utmContents,
  };
}

export async function getAudienceAnalytics(d1: D1Database, filter: AnalyticsFilter) {
  const [countries, cities, browsers, os, devices, languages, screens] = await Promise.all([
    querySessionBreakdown(d1, filter, sessions.country, 20),
    querySessionBreakdown(d1, filter, sessions.city, 20),
    querySessionBreakdown(d1, filter, sessions.browser, 15),
    querySessionBreakdown(d1, filter, sessions.os, 15),
    querySessionBreakdown(d1, filter, sessions.device, 10),
    querySessionBreakdown(d1, filter, sessions.language, 15),
    querySessionBreakdown(d1, filter, sessions.screen, 15),
  ]);

  return { countries, cities, browsers, os, devices, languages, screens };
}

export async function getRealtimeAnalytics(
  d1: D1Database,
  userId: string,
  websiteId: string | 'all',
) {
  const allowedIds = await resolveAllowedWebsiteIds(d1, userId, websiteId);
  if (allowedIds.length === 0) {
    return { activeVisitors: 0, events: [] };
  }
  const db = getDb(d1);
  const cutoff = Date.now() - 5 * 60 * 1000;

  const conds: SQL[] = [inArray(events.websiteId, allowedIds), gte(events.createdAt, cutoff)];

  const [activeRow, recentEvents] = await Promise.all([
    db
      .select({ activeVisitors: sql<number>`count(distinct ${events.sessionId})` })
      .from(events)
      .where(and(...conds))
      .get(),
    db
      .select({
        id: events.id,
        websiteId: events.websiteId,
        websiteName: websites.name,
        eventType: events.eventType,
        eventName: events.eventName,
        urlPath: events.urlPath,
        utmSource: events.utmSource,
        utmCampaign: events.utmCampaign,
        country: sessions.country,
        browser: sessions.browser,
        device: sessions.device,
        createdAt: events.createdAt,
      })
      .from(events)
      .innerJoin(sessions, eq(events.sessionId, sessions.id))
      .innerJoin(websites, eq(events.websiteId, websites.id))
      .where(and(...conds))
      .orderBy(desc(events.createdAt))
      .limit(30),
  ]);

  return {
    activeVisitors: Number(activeRow?.activeVisitors || 0),
    events: recentEvents,
  };
}

export interface EventsPaginationOptions {
  eventsPage?: number;
  eventsLimit?: number;
  propsPage?: number;
  propsLimit?: number;
}

export async function getEventsAndGoalsAnalytics(
  d1: D1Database,
  filter: AnalyticsFilter,
  pagination: EventsPaginationOptions = {},
) {
  const eventsPage = Math.max(1, pagination.eventsPage ?? 1);
  const eventsLimit = Math.min(100, Math.max(1, pagination.eventsLimit ?? 20));
  const propsPage = Math.max(1, pagination.propsPage ?? 1);
  const propsLimit = Math.min(100, Math.max(1, pagination.propsLimit ?? 20));

  const allowedIds = await resolveAllowedWebsiteIds(d1, filter.userId, filter.websiteId);
  if (allowedIds.length === 0) {
    return {
      customEvents: [],
      customEventsPagination: { page: eventsPage, limit: eventsLimit, total: 0, totalPages: 1 },
      recentProps: [],
      recentPropsPagination: { page: propsPage, limit: propsLimit, total: 0, totalPages: 1 },
      goals: [],
    };
  }
  const { start, end } = getBounds(filter.range);
  const db = getDb(d1);

  const customConds = buildEventWhere(filter, allowedIds, start, end);
  customConds.push(eq(events.eventType, 'custom'));

  const [customEventsTotalRow, customEvents, propsTotalRow, recentProps, goalsList] =
    await Promise.all([
      db
        .select({ total: sql<number>`count(distinct coalesce(${events.eventName}, 'event'))` })
        .from(events)
        .where(and(...customConds))
        .get(),
      db
        .select({
          name: sql<string>`coalesce(${events.eventName}, 'event')`,
          count: sql<number>`count(*)`,
          visitors: sql<number>`count(distinct ${events.sessionId})`,
        })
        .from(events)
        .where(and(...customConds))
        .groupBy(events.eventName)
        .orderBy(desc(sql`count(*)`))
        .limit(eventsLimit)
        .offset((eventsPage - 1) * eventsLimit),
      db
        .select({ total: sql<number>`count(*)` })
        .from(eventData)
        .where(
          and(
            inArray(eventData.websiteId, allowedIds),
            gte(eventData.createdAt, start),
            lte(eventData.createdAt, end),
          ),
        )
        .get(),
      db
        .select({
          id: eventData.id,
          key: eventData.key,
          value: eventData.value,
          createdAt: eventData.createdAt,
        })
        .from(eventData)
        .where(
          and(
            inArray(eventData.websiteId, allowedIds),
            gte(eventData.createdAt, start),
            lte(eventData.createdAt, end),
          ),
        )
        .orderBy(desc(eventData.createdAt))
        .limit(propsLimit)
        .offset((propsPage - 1) * propsLimit),
      db
        .select()
        .from(goals)
        .where(inArray(goals.websiteId, allowedIds))
        .orderBy(desc(goals.createdAt)),
    ]);

  const eventsTotal = Number(customEventsTotalRow?.total || 0);
  const propsTotal = Number(propsTotalRow?.total || 0);

  const goalsWithCounts = await Promise.all(
    goalsList.map(async (g) => {
      const gConds: SQL[] = [
        eq(events.websiteId, g.websiteId),
        gte(events.createdAt, start),
        lte(events.createdAt, end),
      ];
      if (g.type === 'url') {
        gConds.push(eq(events.eventType, 'pageview'), eq(events.urlPath, g.matchValue));
      } else {
        gConds.push(eq(events.eventType, 'custom'), eq(events.eventName, g.matchValue));
      }
      const res = await db
        .select({
          conversions: sql<number>`count(*)`,
          visitors: sql<number>`count(distinct ${events.sessionId})`,
        })
        .from(events)
        .where(and(...gConds))
        .get();

      return {
        ...g,
        conversions: Number(res?.conversions || 0),
        visitors: Number(res?.visitors || 0),
      };
    }),
  );

  return {
    customEvents: customEvents.map((e) => ({
      name: e.name,
      count: Number(e.count),
      visitors: Number(e.visitors),
    })),
    customEventsPagination: {
      page: eventsPage,
      limit: eventsLimit,
      total: eventsTotal,
      totalPages: Math.max(1, Math.ceil(eventsTotal / eventsLimit)),
    },
    recentProps,
    recentPropsPagination: {
      page: propsPage,
      limit: propsLimit,
      total: propsTotal,
      totalPages: Math.max(1, Math.ceil(propsTotal / propsLimit)),
    },
    goals: goalsWithCounts,
  };
}
