import { useCallback, useEffect, useState } from 'react';
import type { NavPageId } from '@/components/app-sidebar';

export const PAGE_PATHS: Record<NavPageId, string> = {
  overview: '/',
  realtime: '/realtime',
  traffic: '/traffic',
  audience: '/audience',
  events: '/events',
  websites: '/websites',
  links: '/links',
  shares: '/shares',
  docs: '/docs',
  mcp: '/mcp-server',
  'api-keys': '/profile',
  settings: '/settings',
  privacy: '/privacy',
};

export function pathToPage(pathname: string): NavPageId {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/docs' || clean.startsWith('/docs/')) return 'docs';
  for (const [page, path] of Object.entries(PAGE_PATHS)) {
    if (path === clean) return page as NavPageId;
  }
  return 'overview';
}

export function buildPageHref(page: NavPageId, websiteId?: string | 'all'): string {
  const base = PAGE_PATHS[page] || '/';
  const isGlobal =
    page === 'docs' ||
    page === 'mcp' ||
    page === 'api-keys' ||
    page === 'links' ||
    page === 'settings' ||
    page === 'privacy';
  if (!isGlobal && websiteId && websiteId !== 'all') {
    return `${base}?websiteId=${encodeURIComponent(websiteId)}`;
  }
  return base;
}

export function useAppRoute() {
  const [pathname, setPathname] = useState(() => window.location.pathname);
  const [search, setSearch] = useState(() => window.location.search);

  useEffect(() => {
    const onPop = () => {
      setPathname(window.location.pathname);
      setSearch(window.location.search);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const navigateUrl = useCallback((url: string) => {
    if (url === window.location.pathname + window.location.search) return;
    window.history.pushState(null, '', url);
    setPathname(window.location.pathname);
    setSearch(window.location.search);
  }, []);

  const activePage = pathToPage(pathname);
  const queryWebsiteId = new URLSearchParams(search).get('websiteId') || 'all';

  return { pathname, activePage, queryWebsiteId, navigateUrl };
}
