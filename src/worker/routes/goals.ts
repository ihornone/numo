import { and, desc, eq, inArray } from 'drizzle-orm';
import { Hono } from 'hono';
import { z } from 'zod';
import { getDb } from '../db';
import { goals, websites } from '../db/schema';
import type { AppEnv } from '../lib/auth';

export const goalsRouter = new Hono<AppEnv>();

const createGoalSchema = z.object({
  websiteId: z.string().min(1),
  name: z.string().trim().min(1).max(100),
  type: z.enum(['url', 'event']),
  matchValue: z.string().trim().min(1).max(255),
});

goalsRouter.get('/', async (c) => {
  const userId = c.get('userId');
  const websiteId = c.req.query('websiteId');
  const db = getDb(c.env.DB);
  const userSites = await db
    .select({ id: websites.id })
    .from(websites)
    .where(eq(websites.userId, userId));
  const ids = userSites.map((s) => s.id);
  if (ids.length === 0) return c.json({ goals: [] });

  const list =
    websiteId && websiteId !== 'all'
      ? ids.includes(websiteId)
        ? await db
            .select()
            .from(goals)
            .where(eq(goals.websiteId, websiteId))
            .orderBy(desc(goals.createdAt))
        : []
      : await db
          .select()
          .from(goals)
          .where(inArray(goals.websiteId, ids))
          .orderBy(desc(goals.createdAt));

  return c.json({ goals: list });
});

goalsRouter.post('/', async (c) => {
  const userId = c.get('userId');
  const body = await c.req.json().catch(() => null);
  const parsed = createGoalSchema.safeParse(body);
  if (!parsed.success) return c.json({ error: 'Invalid goal' }, 400);

  const db = getDb(c.env.DB);
  const owned = await db
    .select({ id: websites.id })
    .from(websites)
    .where(and(eq(websites.id, parsed.data.websiteId), eq(websites.userId, userId)))
    .get();
  if (!owned) return c.json({ error: 'Website not found' }, 404);

  const item = {
    id: crypto.randomUUID(),
    websiteId: parsed.data.websiteId,
    name: parsed.data.name,
    type: parsed.data.type,
    matchValue: parsed.data.matchValue,
    createdAt: Date.now(),
  };

  await db.insert(goals).values(item);
  return c.json({ goal: item }, 201);
});

goalsRouter.delete('/:id', async (c) => {
  const userId = c.get('userId');
  const id = c.req.param('id');
  const db = getDb(c.env.DB);
  const goal = await db.select().from(goals).where(eq(goals.id, id)).get();
  if (!goal) return c.json({ ok: true });

  const owned = await db
    .select({ id: websites.id })
    .from(websites)
    .where(and(eq(websites.id, goal.websiteId), eq(websites.userId, userId)))
    .get();
  if (!owned) return c.json({ error: 'Forbidden' }, 403);

  await db.delete(goals).where(eq(goals.id, id));
  return c.json({ ok: true });
});
