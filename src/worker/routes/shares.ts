import { eq } from 'drizzle-orm';
import { Hono } from 'hono';
import { getDb } from '../db';
import { websites } from '../db/schema';
import {
  getOverviewAnalytics,
  getTrafficAnalytics,
  parseRangeKey,
} from '../lib/analytics-service';
import type { AppEnv } from '../lib/auth';

export const sharesRouter = new Hono<AppEnv>();

sharesRouter.get('/:slug', async (c) => {
  const slug = c.req.param('slug');
  const range = parseRangeKey(c.req.query('range'));
  const db = getDb(c.env.DB);

  const site = await db.select().from(websites).where(eq(websites.shareSlug, slug)).get();
  if (!site) return c.json({ error: 'Share not found' }, 404);

  const [overview, traffic] = await Promise.all([
    getOverviewAnalytics(c.env.DB, { userId: '__share__', websiteId: site.id, range }),
    getTrafficAnalytics(c.env.DB, { userId: '__share__', websiteId: site.id, range }),
  ]);

  return c.json({
    website: { id: site.id, name: site.name, domain: site.domain },
    overview,
    traffic,
  });
});
