import { Hono } from 'hono';
import { type AppEnv, getClerkPublishableKey, resolveAuthUserId } from '../lib/auth';

export const authRouter = new Hono<AppEnv>();

authRouter.get('/status', async (c) => {
  const clerkEnabled = Boolean(getClerkPublishableKey(c.env));
  const userId = await resolveAuthUserId(c);
  return c.json({
    clerkEnabled,
    authenticated: Boolean(userId),
    userId,
  });
});
