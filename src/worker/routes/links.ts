import { and, desc, eq, sql } from 'drizzle-orm';
import { Hono } from 'hono';
import { z } from 'zod';
import { getDb } from '../db';
import { links } from '../db/schema';
import type { AppEnv } from '../lib/auth';
import { randomSlug } from '../lib/crypto';

export const linksRouter = new Hono<AppEnv>();
export const goRouter = new Hono<AppEnv>();

const createLinkSchema = z.object({
  title: z.string().trim().min(1).max(100),
  targetUrl: z.string().trim().url(),
  slug: z
    .string()
    .trim()
    .regex(/^[a-zA-Z0-9_-]{2,40}$/)
    .optional(),
});

linksRouter.get('/', async (c) => {
  const userId = c.get('userId');
  const db = getDb(c.env.DB);
  const list = await db
    .select()
    .from(links)
    .where(eq(links.userId, userId))
    .orderBy(desc(links.createdAt));
  return c.json({ links: list });
});

linksRouter.post('/', async (c) => {
  const userId = c.get('userId');
  const body = await c.req.json().catch(() => null);
  const parsed = createLinkSchema.safeParse(body);
  if (!parsed.success) return c.json({ error: 'Invalid link data' }, 400);

  const db = getDb(c.env.DB);
  const slug = parsed.data.slug || randomSlug(6);
  const item = {
    id: crypto.randomUUID(),
    userId,
    slug,
    targetUrl: parsed.data.targetUrl,
    title: parsed.data.title,
    clicks: 0,
    createdAt: Date.now(),
  };

  try {
    await db.insert(links).values(item);
  } catch {
    return c.json({ error: 'Slug already exists' }, 409);
  }

  return c.json({ link: item }, 201);
});

linksRouter.delete('/:id', async (c) => {
  const userId = c.get('userId');
  const id = c.req.param('id');
  const db = getDb(c.env.DB);
  await db.delete(links).where(and(eq(links.id, id), eq(links.userId, userId)));
  return c.json({ ok: true });
});

goRouter.get('/:slug', async (c) => {
  const slug = c.req.param('slug');
  const db = getDb(c.env.DB);
  const found = await db.select().from(links).where(eq(links.slug, slug)).get();
  if (!found) {
    return c.notFound();
  }

  await db
    .update(links)
    .set({ clicks: sql`${links.clicks} + 1` })
    .where(eq(links.id, found.id));

  return c.redirect(found.targetUrl, 302);
});
