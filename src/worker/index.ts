import { Hono } from 'hono';
import { type AppEnv, requireAuth } from './lib/auth';
import { mcpRouter } from './mcp';
import { analyticsRouter } from './routes/analytics';
import { apiKeysRouter } from './routes/api-keys';
import { authRouter } from './routes/auth';
import { collectRouter } from './routes/collect';
import { goalsRouter } from './routes/goals';
import { goRouter, linksRouter } from './routes/links';
import { openApiRouter } from './routes/openapi';
import { sharesRouter } from './routes/shares';
import { websitesRouter } from './routes/websites';

const app = new Hono<AppEnv>();
const v1 = new Hono<AppEnv>();

// Public endpoints
v1.get('/health', async (c) => {
  let dbStatus: 'ok' | 'error' = 'ok';
  try {
    await c.env.DB.prepare('SELECT 1').first();
  } catch {
    dbStatus = 'error';
  }

  return c.json({
    app: 'numo',
    version: 'v1',
    status: 'ok',
    db: dbStatus,
    timestamp: new Date().toISOString(),
  });
});

v1.route('/collect', collectRouter);
v1.route('/auth', authRouter);
v1.route('/share', sharesRouter);
v1.route('/openapi.json', openApiRouter);

// Protected /v1/* endpoints
v1.use('/websites/*', requireAuth);
v1.use('/websites', requireAuth);
v1.use('/analytics/*', requireAuth);
v1.use('/goals/*', requireAuth);
v1.use('/goals', requireAuth);
v1.use('/links/*', requireAuth);
v1.use('/links', requireAuth);
v1.use('/api-keys/*', requireAuth);
v1.use('/api-keys', requireAuth);

v1.route('/websites', websitesRouter);
v1.route('/analytics', analyticsRouter);
v1.route('/goals', goalsRouter);
v1.route('/links', linksRouter);
v1.route('/api-keys', apiKeysRouter);

app.route('/v1', v1);
app.route('/mcp', mcpRouter);
app.route('/go', goRouter);

export default app;
