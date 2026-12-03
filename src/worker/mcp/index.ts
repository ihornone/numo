import { desc, eq } from 'drizzle-orm';
import { Hono } from 'hono';
import { z } from 'zod';
import { getDb } from '../db';
import { websites } from '../db/schema';
import {
  getEventsAndGoalsAnalytics,
  getOverviewAnalytics,
  getRealtimeAnalytics,
  getTrafficAnalytics,
  parseRangeKey,
} from '../lib/analytics-service';
import { type AppEnv, resolveAuthUserId } from '../lib/auth';

export const mcpRouter = new Hono<AppEnv>();

const MCP_TOOLS = [
  {
    name: 'list_websites',
    description: 'List all tracked websites owned by the authenticated user.',
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'get_overview',
    description: 'Get KPI overview (pageviews, visitors, visits, bounceRate, avgDurationSec) and time-series.',
    inputSchema: {
      type: 'object',
      properties: {
        websiteId: { type: 'string', description: 'Website ID or "all"' },
        range: { type: 'string', enum: ['24h', '7d', '30d', '90d'] },
      },
    },
  },
  {
    name: 'get_realtime',
    description: 'Get active visitors in the last 5 minutes and recent events.',
    inputSchema: {
      type: 'object',
      properties: {
        websiteId: { type: 'string', description: 'Website ID or "all"' },
      },
    },
  },
  {
    name: 'get_traffic_and_utm',
    description: 'Get top pages, referrers, and UTM breakdown (source, medium, campaign, term, content).',
    inputSchema: {
      type: 'object',
      properties: {
        websiteId: { type: 'string', description: 'Website ID or "all"' },
        range: { type: 'string', enum: ['24h', '7d', '30d', '90d'] },
      },
    },
  },
  {
    name: 'get_events',
    description: 'Get custom events and goal conversion counts.',
    inputSchema: {
      type: 'object',
      properties: {
        websiteId: { type: 'string', description: 'Website ID or "all"' },
        range: { type: 'string', enum: ['24h', '7d', '30d', '90d'] },
      },
    },
  },
];

mcpRouter.get('/', (c) => {
  return c.json({
    name: 'numo-mcp',
    protocol: '2024-11-05',
    status: 'ready',
    tools: MCP_TOOLS.map((t) => t.name),
  });
});

const mcpRpcSchema = z.object({
  jsonrpc: z.literal('2.0').optional(),
  id: z.union([z.string(), z.number(), z.null()]).optional().default(null),
  method: z.string().min(1),
  params: z.record(z.string(), z.unknown()).optional().default({}),
});

const mcpToolArgsSchema = z.object({
  websiteId: z.string().min(1).max(100).default('all'),
  range: z.enum(['24h', '7d', '30d', '90d']).default('30d'),
});

mcpRouter.post('/', async (c) => {
  const userId = await resolveAuthUserId(c);
  if (!userId) {
    return c.json(
      { jsonrpc: '2.0', id: null, error: { code: -32001, message: 'Unauthorized' } },
      401,
    );
  }

  const rawBody = await c.req.json().catch(() => null);
  const parsedReq = mcpRpcSchema.safeParse(rawBody);
  if (!parsedReq.success) {
    return c.json(
      { jsonrpc: '2.0', id: null, error: { code: -32600, message: 'Invalid JSON-RPC request' } },
      400,
    );
  }

  const { id, method, params } = parsedReq.data;

  if (method === 'initialize') {
    return c.json({
      jsonrpc: '2.0',
      id,
      result: {
        protocolVersion: '2024-11-05',
        capabilities: { tools: {} },
        serverInfo: { name: 'numo-mcp', version: '0.1.0' },
      },
    });
  }

  if (method === 'notifications/initialized') {
    return c.body(null, 204);
  }

  if (method === 'tools/list') {
    return c.json({
      jsonrpc: '2.0',
      id,
      result: { tools: MCP_TOOLS },
    });
  }

  if (method === 'tools/call') {
    const toolName = String(params.name || '');
    const parsedArgs = mcpToolArgsSchema.safeParse(params.arguments ?? {});
    if (!parsedArgs.success) {
      return c.json({
        jsonrpc: '2.0',
        id,
        error: { code: -32602, message: 'Invalid tool arguments' },
      });
    }
    const { websiteId, range } = parsedArgs.data;

    let data: unknown;
    switch (toolName) {
      case 'list_websites': {
        const db = getDb(c.env.DB);
        data = await db
          .select()
          .from(websites)
          .where(eq(websites.userId, userId))
          .orderBy(desc(websites.createdAt));
        break;
      }
      case 'get_overview':
        data = await getOverviewAnalytics(c.env.DB, { userId, websiteId, range });
        break;
      case 'get_realtime':
        data = await getRealtimeAnalytics(c.env.DB, userId, websiteId);
        break;
      case 'get_traffic_and_utm':
        data = await getTrafficAnalytics(c.env.DB, { userId, websiteId, range });
        break;
      case 'get_events':
        data = await getEventsAndGoalsAnalytics(c.env.DB, { userId, websiteId, range });
        break;
      default:
        return c.json({
          jsonrpc: '2.0',
          id,
          error: { code: -32601, message: `Unknown tool: ${toolName}` },
        });
    }

    return c.json({
      jsonrpc: '2.0',
      id,
      result: {
        content: [{ type: 'text', text: JSON.stringify(data, null, 2) }],
      },
    });
  }

  return c.json({
    jsonrpc: '2.0',
    id,
    error: { code: -32601, message: `Method not found: ${String(method)}` },
  });
});
