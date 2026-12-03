import { Hono } from 'hono';
import type { AppEnv } from '../lib/auth';

export const openApiRouter = new Hono<AppEnv>();

openApiRouter.get('/', (c) => {
  const origin = new URL(c.req.url).origin;

  return c.json({
    openapi: '3.1.0',
    info: {
      title: 'numo Analytics API',
      version: '1.0.0',
      description: 'Multi-tenant web analytics, UTM tracking, short links, and MCP API on Cloudflare Workers + D1.',
    },
    servers: [{ url: `${origin}/v1`, description: 'Primary /v1 API' }],
    components: {
      securitySchemes: {
        BearerAuth: {
          type: 'http',
          scheme: 'bearer',
          description: 'Clerk JWT or Personal Access Token (numo_...)',
        },
      },
    },
    paths: {
      '/health': {
        get: {
          tags: ['System'],
          summary: 'Health check',
          responses: { '200': { description: 'Service and D1 database status' } },
        },
      },
      '/collect': {
        post: {
          tags: ['Tracker'],
          summary: 'Collect pageview or custom event (supports UTM parameters)',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['websiteId'],
                  properties: {
                    websiteId: { type: 'string' },
                    type: { type: 'string', enum: ['pageview', 'custom'] },
                    eventName: { type: 'string' },
                    url: { type: 'string', example: '/pricing?utm_source=twitter&utm_campaign=launch' },
                    title: { type: 'string' },
                    referrer: { type: 'string' },
                    screen: { type: 'string' },
                    language: { type: 'string' },
                    data: { type: 'object', additionalProperties: true },
                  },
                },
              },
            },
          },
          responses: { '200': { description: 'Event recorded' } },
        },
      },
      '/websites': {
        get: {
          tags: ['Websites'],
          security: [{ BearerAuth: [] }],
          summary: 'List user websites',
          responses: { '200': { description: 'List of websites' } },
        },
        post: {
          tags: ['Websites'],
          security: [{ BearerAuth: [] }],
          summary: 'Create a website',
          responses: { '201': { description: 'Created website' } },
        },
      },
      '/analytics/overview': {
        get: {
          tags: ['Analytics'],
          security: [{ BearerAuth: [] }],
          summary: 'Get KPI overview and time-series',
          parameters: [
            { name: 'websiteId', in: 'query', schema: { type: 'string', default: 'all' } },
            { name: 'range', in: 'query', schema: { type: 'string', enum: ['24h', '7d', '30d', '90d'] } },
          ],
          responses: { '200': { description: 'KPIs and series' } },
        },
      },
      '/analytics/traffic': {
        get: {
          tags: ['Analytics'],
          security: [{ BearerAuth: [] }],
          summary: 'Get pages, referrers, and UTM breakdown',
          responses: { '200': { description: 'Traffic & UTM data' } },
        },
      },
      '/analytics/audience': {
        get: {
          tags: ['Analytics'],
          security: [{ BearerAuth: [] }],
          summary: 'Get geo, devices, browsers, and OS breakdown',
          responses: { '200': { description: 'Audience data' } },
        },
      },
      '/analytics/realtime': {
        get: {
          tags: ['Analytics'],
          security: [{ BearerAuth: [] }],
          summary: 'Get active visitors (5m) and live events',
          responses: { '200': { description: 'Realtime data' } },
        },
      },
      '/analytics/events': {
        get: {
          tags: ['Analytics'],
          security: [{ BearerAuth: [] }],
          summary: 'Get custom events and goal conversions',
          responses: { '200': { description: 'Events & goals data' } },
        },
      },
      '/links': {
        get: {
          tags: ['Links'],
          security: [{ BearerAuth: [] }],
          summary: 'List short links',
          responses: { '200': { description: 'List of short links' } },
        },
        post: {
          tags: ['Links'],
          security: [{ BearerAuth: [] }],
          summary: 'Create a short link',
          responses: { '201': { description: 'Created link' } },
        },
      },
      '/api-keys': {
        get: {
          tags: ['API Keys'],
          security: [{ BearerAuth: [] }],
          summary: 'List personal access tokens',
          responses: { '200': { description: 'List of API keys' } },
        },
        post: {
          tags: ['API Keys'],
          security: [{ BearerAuth: [] }],
          summary: 'Create a new personal access token',
          responses: { '201': { description: 'Created key (rawKey shown once)' } },
        },
      },
    },
  });
});
