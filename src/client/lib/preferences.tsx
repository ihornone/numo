import type * as React from 'react';
import { createContext, useContext, useEffect, useState } from 'react';

export type ThemeMode = 'dark' | 'light';
export type LangCode = 'uk' | 'en';

const DICT = {
  uk: {
    dashboard: 'Панель керування',
    overview: 'Огляд',
    realtime: 'Realtime',
    traffic: 'Трафік та UTM',
    audience: 'Аудиторія та Гео',
    events: 'Події та Цілі',
    links: 'Короткі лінки',
    shares: 'Публічний доступ',
    websites: 'Сайти та код',
    settings: 'Налаштування',
    mcp: 'MCP Сервер',
    docs: 'Документація API',
    openapi: 'OpenAPI JSON',
    apiKeys: 'Профіль та API Токени',
    addSite: 'Додати сайт',
    addNewSite: 'Додати новий сайт',
    allSites: 'Усі сайти',
    yourSites: 'Ваші сайти',
    range24h: 'Останні 24 год',
    range7d: 'Останні 7 днів',
    range30d: 'Останні 30 днів',
    range90d: 'Останні 3 міс.',
    clearFilters: 'Скинути фільтри',
    noSitesTitle: 'У вас ще немає доданих сайтів',
    noSitesDesc:
      'Додайте свій перший сайт, щоб отримати скрипт трекера та почати збір переглядів і UTM-міток.',
    addFirstSite: 'Додати перший сайт',
    signInTitle: 'Потрібно увійти в акаунт',
    signInDesc:
      'Увійдіть через Clerk, щоб керувати сайтами, переглядати аналітику, UTM-мітки та MCP-токени.',
    signInBtn: 'Увійти в акаунт через Clerk',
    siteName: 'Назва сайту',
    domain: 'Домен',
    createSite: 'Створити сайт',
    creating: 'Створення...',
    totalPageviews: 'Перегляди',
    uniqueVisitors: 'Відвідувачі',
    bounceRate: 'Показник відмов',
    avgDuration: 'Середній час',
    pageviewsSub: 'Загальна кількість переглядів',
    visitsSuffix: 'візитів',
    singlePageVisits: 'Односторінкові візити',
    avgTimeSub: 'Середній час на сайті',
    trafficTrend: 'Відвідувачі та перегляди',
    trafficTrendSub: 'Динаміка трафіку за обраний період',
    noTraffic: 'За цей період трафіку ще немає',
    loadingChart: 'Завантаження графіка...',
    topPages: 'Топ сторінок',
    referrers: 'Джерела (Referrers)',
    utmCampaigns: 'UTM Кампанії',
    countries: 'Країни',
    noUtm: 'UTM-кампаній ще немає',
    themeLight: 'Світла тема',
    themeDark: 'Темна тема',
    guest: 'Гість',
  },
  en: {
    dashboard: 'Dashboard',
    overview: 'Overview',
    realtime: 'Realtime',
    traffic: 'Traffic & UTM',
    audience: 'Audience & Geo',
    events: 'Events & Goals',
    links: 'Short Links',
    shares: 'Public Shares',
    websites: 'Websites & Code',
    settings: 'Settings',
    mcp: 'MCP Server',
    docs: 'API Docs',
    openapi: 'OpenAPI JSON',
    apiKeys: 'Profile & API Keys',
    addSite: 'Add Website',
    addNewSite: 'Add new website',
    allSites: 'All Websites',
    yourSites: 'Your Websites',
    range24h: 'Last 24 hours',
    range7d: 'Last 7 days',
    range30d: 'Last 30 days',
    range90d: 'Last 3 months',
    clearFilters: 'Clear filters',
    noSitesTitle: 'No websites added yet',
    noSitesDesc:
      'Add your first website to get the tracker snippet and start collecting pageviews and UTM tags.',
    addFirstSite: 'Add first website',
    signInTitle: 'Sign in required',
    signInDesc:
      'Sign in with Clerk to manage websites, view analytics, UTM campaigns, and MCP tokens.',
    signInBtn: 'Sign in with Clerk',
    siteName: 'Website Name',
    domain: 'Domain',
    createSite: 'Create Website',
    creating: 'Creating...',
    totalPageviews: 'Total Pageviews',
    uniqueVisitors: 'Unique Visitors',
    bounceRate: 'Bounce Rate',
    avgDuration: 'Avg. Duration',
    pageviewsSub: 'Total page views in period',
    visitsSuffix: 'total visits',
    singlePageVisits: 'Single-page visits',
    avgTimeSub: 'Average time on site',
    trafficTrend: 'Visitors & Pageviews',
    trafficTrendSub: 'Traffic trend for the selected period',
    noTraffic: 'No traffic recorded in this period yet',
    loadingChart: 'Loading chart...',
    topPages: 'Top Pages',
    referrers: 'Referrers',
    utmCampaigns: 'UTM Campaigns',
    countries: 'Countries',
    noUtm: 'No UTM campaigns yet',
    themeLight: 'Light theme',
    themeDark: 'Dark theme',
    guest: 'Guest',
  },
} as const;

export type Translations = (typeof DICT)[LangCode];

interface PreferencesContextValue {
  theme: ThemeMode;
  toggleTheme: () => void;
  lang: LangCode;
  setLang: (lang: LangCode) => void;
  toggleLang: () => void;
  t: Translations;
}

const PreferencesContext = createContext<PreferencesContextValue | null>(null);

export function PreferencesProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<ThemeMode>(() => {
    try {
      return localStorage.getItem('numo.theme') === 'light' ? 'light' : 'dark';
    } catch {
      return 'dark';
    }
  });

  const [lang, setLangState] = useState<LangCode>(() => {
    try {
      return localStorage.getItem('numo.lang') === 'en' ? 'en' : 'uk';
    } catch {
      return 'uk';
    }
  });

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'dark');
    root.style.colorScheme = theme;
    try {
      localStorage.setItem('numo.theme', theme);
    } catch {
      // ignore
    }
  }, [theme]);

  useEffect(() => {
    document.documentElement.lang = lang;
    try {
      localStorage.setItem('numo.lang', lang);
    } catch {
      // ignore
    }
  }, [lang]);

  const toggleTheme = () => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  const setLang = (next: LangCode) => setLangState(next);
  const toggleLang = () => setLangState((prev) => (prev === 'uk' ? 'en' : 'uk'));

  return (
    <PreferencesContext.Provider
      value={{ theme, toggleTheme, lang, setLang, toggleLang, t: DICT[lang] }}
    >
      {children}
    </PreferencesContext.Provider>
  );
}

export function usePreferences() {
  const ctx = useContext(PreferencesContext);
  if (!ctx) throw new Error('usePreferences must be used within PreferencesProvider');
  return ctx;
}
