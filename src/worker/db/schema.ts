import { index, integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';

export const websites = sqliteTable(
  'websites',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').notNull().default('dev-owner'),
    name: text('name').notNull(),
    domain: text('domain').notNull(),
    shareSlug: text('share_slug').unique(),
    createdAt: integer('created_at').notNull(),
  },
  (table) => [index('websites_user_idx').on(table.userId)],
);

export const sessions = sqliteTable(
  'sessions',
  {
    id: text('id').primaryKey(),
    websiteId: text('website_id')
      .notNull()
      .references(() => websites.id, { onDelete: 'cascade' }),
    visitorHash: text('visitor_hash').notNull(),
    country: text('country'),
    region: text('region'),
    city: text('city'),
    browser: text('browser'),
    os: text('os'),
    device: text('device'),
    screen: text('screen'),
    language: text('language'),
    createdAt: integer('created_at').notNull(),
    lastSeenAt: integer('last_seen_at').notNull(),
  },
  (table) => [
    index('sessions_website_created_idx').on(table.websiteId, table.createdAt),
    index('sessions_website_hash_idx').on(table.websiteId, table.visitorHash),
  ],
);

export const events = sqliteTable(
  'events',
  {
    id: text('id').primaryKey(),
    websiteId: text('website_id')
      .notNull()
      .references(() => websites.id, { onDelete: 'cascade' }),
    sessionId: text('session_id')
      .notNull()
      .references(() => sessions.id, { onDelete: 'cascade' }),
    visitId: text('visit_id').notNull(),
    eventType: text('event_type', { enum: ['pageview', 'custom'] }).notNull(),
    eventName: text('event_name'),
    urlPath: text('url_path').notNull(),
    urlQuery: text('url_query'),
    pageTitle: text('page_title'),
    referrerDomain: text('referrer_domain'),
    referrerPath: text('referrer_path'),
    utmSource: text('utm_source'),
    utmMedium: text('utm_medium'),
    utmCampaign: text('utm_campaign'),
    utmTerm: text('utm_term'),
    utmContent: text('utm_content'),
    createdAt: integer('created_at').notNull(),
  },
  (table) => [
    index('events_website_created_idx').on(table.websiteId, table.createdAt),
    index('events_session_idx').on(table.sessionId, table.createdAt),
    index('events_utm_campaign_idx').on(table.websiteId, table.utmCampaign),
  ],
);

export const eventData = sqliteTable(
  'event_data',
  {
    id: text('id').primaryKey(),
    eventId: text('event_id')
      .notNull()
      .references(() => events.id, { onDelete: 'cascade' }),
    websiteId: text('website_id')
      .notNull()
      .references(() => websites.id, { onDelete: 'cascade' }),
    key: text('key').notNull(),
    value: text('value').notNull(),
    createdAt: integer('created_at').notNull(),
  },
  (table) => [
    index('event_data_website_key_idx').on(table.websiteId, table.key),
    index('event_data_event_idx').on(table.eventId),
  ],
);

export const goals = sqliteTable(
  'goals',
  {
    id: text('id').primaryKey(),
    websiteId: text('website_id')
      .notNull()
      .references(() => websites.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    type: text('type', { enum: ['url', 'event'] }).notNull(),
    matchValue: text('match_value').notNull(),
    createdAt: integer('created_at').notNull(),
  },
  (table) => [index('goals_website_idx').on(table.websiteId)],
);

export const links = sqliteTable(
  'links',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').notNull().default('dev-owner'),
    slug: text('slug').notNull().unique(),
    targetUrl: text('target_url').notNull(),
    title: text('title').notNull(),
    clicks: integer('clicks').notNull().default(0),
    createdAt: integer('created_at').notNull(),
  },
  (table) => [index('links_user_idx').on(table.userId)],
);

export const apiKeys = sqliteTable(
  'api_keys',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').notNull().default('dev-owner'),
    name: text('name').notNull(),
    keyHash: text('key_hash').notNull().unique(),
    keyPrefix: text('key_prefix').notNull(),
    lastUsedAt: integer('last_used_at'),
    createdAt: integer('created_at').notNull(),
  },
  (table) => [index('api_keys_user_idx').on(table.userId)],
);
