import { and, desc, eq } from 'drizzle-orm';
import { Hono } from 'hono';
import { z } from 'zod';
import { getDb } from '../db';
import { apiKeys } from '../db/schema';
import type { AppEnv } from '../lib/auth';
import { generateApiKey, sha256Hex } from '../lib/crypto';

export const apiKeysRouter = new Hono<AppEnv>();

apiKeysRouter.get('/', async (c) => {
  const userId = c.get('userId');
  const db = getDb(c.env.DB);
  const list = await db
    .select({
      id: apiKeys.id,
      name: apiKeys.name,
      keyPrefix: apiKeys.keyPrefix,
      lastUsedAt: apiKeys.lastUsedAt,
      createdAt: apiKeys.createdAt,
    })
    .from(apiKeys)
    .where(eq(apiKeys.userId, userId))
    .orderBy(desc(apiKeys.createdAt));

  return c.json({ apiKeys: list });
});

apiKeysRouter.post('/', async (c) => {
  const userId = c.get('userId');
  const body = await c.req.json().catch(() => null);
  const parsed = z.object({ name: z.string().trim().min(1).max(100) }).safeParse(body);
  if (!parsed.success) return c.json({ error: 'Invalid name' }, 400);

  const { raw, prefix } = generateApiKey();
  const keyHash = await sha256Hex(raw);
  const db = getDb(c.env.DB);

  const item = {
    id: crypto.randomUUID(),
    userId,
    name: parsed.data.name,
    keyHash,
    keyPrefix: prefix,
    lastUsedAt: null,
    createdAt: Date.now(),
  };

  await db.insert(apiKeys).values(item);

  return c.json(
    {
      apiKey: {
        id: item.id,
        name: item.name,
        keyPrefix: item.keyPrefix,
        lastUsedAt: null,
        createdAt: item.createdAt,
      },
      rawKey: raw,
    },
    201,
  );
});

apiKeysRouter.delete('/:id', async (c) => {
  const userId = c.get('userId');
  const id = c.req.param('id');
  const db = getDb(c.env.DB);
  await db.delete(apiKeys).where(and(eq(apiKeys.id, id), eq(apiKeys.userId, userId)));
  return c.json({ ok: true });
});
