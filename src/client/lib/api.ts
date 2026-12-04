export type DateRangeKey = '24h' | '7d' | '30d' | '90d';

export interface ActiveFilters {
  country?: string;
  browser?: string;
  os?: string;
  device?: string;
  urlPath?: string;
  referrerDomain?: string;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
}

export interface WebsiteItem {
  id: string;
  name: string;
  domain: string;
  shareSlug: string | null;
  createdAt: number;
}

export interface OverviewResponse {
  range: DateRangeKey;
  kpis: {
    pageviews: number;
    visitors: number;
    visits: number;
    bounces: number;
    bounceRate: number;
    avgDurationSec: number;
    deltas: {
      pageviews: number;
      visitors: number;
      visits: number;
      bounceRate: number;
      avgDurationSec: number;
    };
  };
  series: Array<{ date: string; pageviews: number; visitors: number }>;
}

export interface BreakdownItem {
  value: string;
  count: number;
  visitors: number;
}

export interface TrafficResponse {
  pages: BreakdownItem[];
  referrers: BreakdownItem[];
  utmSources: BreakdownItem[];
  utmMediums: BreakdownItem[];
  utmCampaigns: BreakdownItem[];
  utmTerms: BreakdownItem[];
  utmContents: BreakdownItem[];
}

export interface AudienceResponse {
  countries: BreakdownItem[];
  cities: BreakdownItem[];
  browsers: BreakdownItem[];
  os: BreakdownItem[];
  devices: BreakdownItem[];
  languages: BreakdownItem[];
  screens: BreakdownItem[];
}

export interface RealtimeResponse {
  activeVisitors: number;
  events: Array<{
    id: string;
    websiteId: string;
    websiteName: string;
    eventType: 'pageview' | 'custom';
    eventName: string | null;
    urlPath: string;
    utmSource: string | null;
    utmCampaign: string | null;
    country: string | null;
    browser: string | null;
    device: string | null;
    createdAt: number;
  }>;
}

export interface GoalItem {
  id: string;
  websiteId: string;
  name: string;
  type: 'url' | 'event';
  matchValue: string;
  createdAt: number;
  conversions?: number;
  visitors?: number;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface EventsResponse {
  customEvents: Array<{ name: string; count: number; visitors: number }>;
  customEventsPagination?: PaginationMeta;
  recentProps: Array<{ id: string; key: string; value: string; createdAt: number }>;
  recentPropsPagination?: PaginationMeta;
  goals: GoalItem[];
}

export interface LinkItem {
  id: string;
  slug: string;
  targetUrl: string;
  title: string;
  clicks: number;
  createdAt: number;
}

export interface ApiKeyItem {
  id: string;
  name: string;
  keyPrefix: string;
  lastUsedAt: number | null;
  createdAt: number;
}

export function buildAnalyticsQuery(
  websiteId: string | 'all',
  range: DateRangeKey,
  filters: ActiveFilters = {},
): string {
  const params = new URLSearchParams({ websiteId, range });
  for (const [k, v] of Object.entries(filters)) {
    if (v) params.set(k, v);
  }
  return params.toString();
}

let tokenProvider: (() => Promise<string | null>) | null = null;

export function setAuthTokenProvider(provider: (() => Promise<string | null>) | null) {
  tokenProvider = provider;
}

export async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const token = tokenProvider ? await tokenProvider().catch(() => null) : null;
  const res = await fetch(path, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...init?.headers,
    },
  });
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(err.error || `HTTP ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export function formatDuration(seconds: number): string {
  if (seconds < 60) return `${seconds}s`;
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}m ${s}s`;
}
