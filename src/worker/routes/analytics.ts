import type { Context } from 'hono';
import { Hono } from 'hono';
import { z } from 'zod';
import {
  type AnalyticsFilter,
  getAudienceAnalytics,
  getEventsAndGoalsAnalytics,
  getOverviewAnalytics,
  getRealtimeAnalytics,
  getTrafficAnalytics,
} from '../lib/analytics-service';
import type { AppEnv } from '../lib/auth';

export const analyticsRouter = new Hono<AppEnv>();

const analyticsQuerySchema = z.object({
  websiteId: z.string().min(1).max(100).default('all'),
  range: z.enum(['24h', '7d', '30d', '90d']).default('30d'),
  country: z.string().max(10).optional(),
  browser: z.string().max(64).optional(),
  os: z.string().max(64).optional(),
  device: z.string().max(32).optional(),
  urlPath: z.string().max(500).optional(),
  referrerDomain: z.string().max(255).optional(),
  utmSource: z.string().max(120).optional(),
  utmMedium: z.string().max(120).optional(),
  utmCampaign: z.string().max(120).optional(),
});

const realtimeQuerySchema = z.object({
  websiteId: z.string().min(1).max(100).default('all'),
});

function parseFilter(c: Context<AppEnv>): { ok: true; data: AnalyticsFilter } | { ok: false } {
  const raw = c.req.query();
  const parsed = analyticsQuerySchema.safeParse(raw);
  if (!parsed.success) return { ok: false };
  return {
    ok: true,
    data: {
      userId: c.get('userId'),
      ...parsed.data,
    },
  };
}

analyticsRouter.get('/overview', async (c) => {
  const filter = parseFilter(c);
  if (!filter.ok) return c.json({ error: 'Invalid query parameters' }, 400);
  return c.json(await getOverviewAnalytics(c.env.DB, filter.data));
});

analyticsRouter.get('/traffic', async (c) => {
  const filter = parseFilter(c);
  if (!filter.ok) return c.json({ error: 'Invalid query parameters' }, 400);
  return c.json(await getTrafficAnalytics(c.env.DB, filter.data));
});

analyticsRouter.get('/audience', async (c) => {
  const filter = parseFilter(c);
  if (!filter.ok) return c.json({ error: 'Invalid query parameters' }, 400);
  return c.json(await getAudienceAnalytics(c.env.DB, filter.data));
});

analyticsRouter.get('/realtime', async (c) => {
  const parsed = realtimeQuerySchema.safeParse(c.req.query());
  if (!parsed.success) return c.json({ error: 'Invalid query parameters' }, 400);
  return c.json(await getRealtimeAnalytics(c.env.DB, c.get('userId'), parsed.data.websiteId));
});

const eventsQuerySchema = analyticsQuerySchema.extend({
  eventsPage: z.coerce.number().int().min(1).default(1),
  eventsLimit: z.coerce.number().int().min(1).max(100).default(20),
  propsPage: z.coerce.number().int().min(1).default(1),
  propsLimit: z.coerce.number().int().min(1).max(100).default(20),
});

analyticsRouter.get('/events', async (c) => {
  const parsed = eventsQuerySchema.safeParse(c.req.query());
  if (!parsed.success) return c.json({ error: 'Invalid query parameters' }, 400);
  const { eventsPage, eventsLimit, propsPage, propsLimit, ...rest } = parsed.data;
  return c.json(
    await getEventsAndGoalsAnalytics(
      c.env.DB,
      { userId: c.get('userId'), ...rest },
      { eventsPage, eventsLimit, propsPage, propsLimit },
    ),
  );
});
