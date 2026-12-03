import { and, desc, eq } from 'drizzle-orm';
import { Hono } from 'hono';
import { z } from 'zod';
import { getDb } from '../db';
import { websites } from '../db/schema';
import type { AppEnv } from '../lib/auth';
import { randomSlug } from '../lib/crypto';

export const websitesRouter = new Hono<AppEnv>();

const createWebsiteSchema = z.object({
  name: z.string().trim().min(1).max(100),
  domain: z
    .string()
    .trim()
    .min(1)
    .max(255)
    .transform((v) => v.replace(/^https?:\/\//i, '').replace(/\/+$/, '').toLowerCase()),
});

websitesRouter.get('/', async (c) => {
  const userId = c.get('userId');
  const db = getDb(c.env.DB);
  const list = await db
    .select()
    .from(websites)
    .where(eq(websites.userId, userId))
    .orderBy(desc(websites.createdAt));
  return c.json({ websites: list });
});

websitesRouter.post('/', async (c) => {
  const userId = c.get('userId');
  const body = await c.req.json().catch(() => null);
  const parsed = createWebsiteSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: 'Invalid website data' }, 400);
  }

  const db = getDb(c.env.DB);
  const item = {
    id: crypto.randomUUID(),
    userId,
    name: parsed.data.name,
    domain: parsed.data.domain,
    shareSlug: null,
    createdAt: Date.now(),
  };

  await db.insert(websites).values(item);
  return c.json({ website: item }, 201);
});

websitesRouter.post('/:id/share', async (c) => {
  const userId = c.get('userId');
  const id = c.req.param('id');
  const db = getDb(c.env.DB);
  const existing = await db
    .select()
    .from(websites)
    .where(and(eq(websites.id, id), eq(websites.userId, userId)))
    .get();
  if (!existing) return c.json({ error: 'Not found' }, 404);

  const nextSlug = existing.shareSlug ? null : randomSlug(10);
  await db
    .update(websites)
    .set({ shareSlug: nextSlug })
    .where(and(eq(websites.id, id), eq(websites.userId, userId)));
  return c.json({ website: { ...existing, shareSlug: nextSlug } });
});

websitesRouter.delete('/:id', async (c) => {
  const userId = c.get('userId');
  const id = c.req.param('id');
  const db = getDb(c.env.DB);
  await db.delete(websites).where(and(eq(websites.id, id), eq(websites.userId, userId)));
  return c.json({ ok: true });
});
