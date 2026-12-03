import { ClerkProvider, SignInButton, useAuth, useUser } from '@clerk/react';
import { enUS, ukUA } from '@clerk/localizations';
import { dark } from '@clerk/themes';
import { Activity, Globe, Plus, X } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import {
  AppSidebar,
  type NavPageId,
  PAGE_TITLES,
  type SidebarUserInfo,
} from '@/components/app-sidebar';
import { Badge } from '@/components/ui/badge';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
import { Button } from '@/components/ui/button';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { SidebarInset, SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar';
import { Skeleton } from '@/components/ui/skeleton';
import { TooltipProvider } from '@/components/ui/tooltip';
import {
  type ActiveFilters,
  apiFetch,
  type DateRangeKey,
  type OverviewResponse,
  setAuthTokenProvider,
  type TrafficResponse,
  type WebsiteItem,
} from '@/lib/api';
import { usePreferences } from '@/lib/preferences';
import { buildPageHref, useAppRoute } from '@/lib/router';
import { DOCS_ARTICLES } from '@/features/docs/articles';
import { DocsSidebar } from '@/features/docs/docs-sidebar';
import { ApiKeysPage } from '@/pages/api-keys-page';
import { AudiencePage } from '@/pages/audience-page';
import { DocsPage } from '@/pages/docs-page';
import { EventsPage } from '@/pages/events-page';
import { LinksPage } from '@/pages/links-page';
import { McpPage } from '@/pages/mcp-page';
import { OverviewPage } from '@/pages/overview-page';
import { PrivacyPage } from '@/pages/privacy-page';
import { RealtimePage } from '@/pages/realtime-page';
import { SettingsPage } from '@/pages/settings-page';
import { SharesPage } from '@/pages/shares-page';
import { TrafficPage } from '@/pages/traffic-page';
import { WebsitesPage } from '@/pages/websites-page';

const CLERK_PUBLISHABLE_KEY = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY as string | undefined;

function PublicShareView({ slug }: { slug: string }) {
  const [data, setData] = useState<{
    website: { id: string; name: string; domain: string };
    overview: OverviewResponse;
    traffic: TrafficResponse;
  } | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    apiFetch<{
      website: { id: string; name: string; domain: string };
      overview: OverviewResponse;
      traffic: TrafficResponse;
    }>(`/v1/share/${slug}?range=30d`)
      .then(setData)
      .catch(() => setError(true));
  }, [slug]);

  if (error) {
    return (
      <main className="flex min-h-screen items-center justify-center p-4">
        <Card className="w-full max-w-sm">
          <CardHeader>
            <CardTitle className="text-base">Посилання не знайдено</CardTitle>
            <CardDescription>Публічний доступ до цього сайту вимкнено або невірний.</CardDescription>
          </CardHeader>
        </Card>
      </main>
    );
  }

  if (!data) {
    return (
      <main className="flex min-h-screen items-center justify-center p-4 text-xs text-muted-foreground">
        Завантаження публічної статистики...
      </main>
    );
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-5xl flex-col gap-3 p-4">
      <div className="flex items-center justify-between border-b pb-3">
        <div className="flex items-center gap-2">
          <Activity className="size-4" />
          <span className="font-semibold">{data.website.name}</span>
          <Badge variant="outline" className="font-mono text-xs">
            {data.website.domain}
          </Badge>
        </div>
        <Badge variant="secondary" className="text-xs">
          Останні 30 днів
        </Badge>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Card>
          <CardHeader className="p-4">
            <CardDescription className="text-xs">Перегляди</CardDescription>
            <CardTitle className="text-2xl">{data.overview.kpis.pageviews}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="p-4">
            <CardDescription className="text-xs">Відвідувачі</CardDescription>
            <CardTitle className="text-2xl">{data.overview.kpis.visitors}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="p-4">
            <CardDescription className="text-xs">Візити</CardDescription>
            <CardTitle className="text-2xl">{data.overview.kpis.visits}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="p-4">
            <CardDescription className="text-xs">Відмови</CardDescription>
            <CardTitle className="text-2xl">{data.overview.kpis.bounceRate}%</CardTitle>
          </CardHeader>
        </Card>
      </div>
    </main>
  );
}

export default function App() {
  const shareMatch = window.location.pathname.match(/^\/share\/([a-zA-Z0-9_-]+)$/);
  if (shareMatch) {
    return <PublicShareView slug={shareMatch[1]} />;
  }

  const { theme, lang } = usePreferences();

  if (CLERK_PUBLISHABLE_KEY) {
    return (
      <ClerkProvider
        publishableKey={CLERK_PUBLISHABLE_KEY}
        localization={
          lang === 'en'
            ? {
                ...enUS,
                socialButtonsBlockButtonManyInView: 'Continue with {{provider|titleize}}',
              }
            : {
                ...ukUA,
                socialButtonsBlockButtonManyInView: 'Продовжити за допомогою {{provider|titleize}}',
              }
        }
        appearance={
          theme === 'dark'
            ? {
                ...dark,
                options: {
                  socialButtonsVariant: 'blockButton',
                },
                variables: {
                  ...dark.variables,
                  colorBackground: '#1d1d1d',
                  colorPrimary: '#3b82f6',
                  colorForeground: '#f4f4f5',
                  colorMutedForeground: '#a1a1aa',
                  colorNeutral: '#ffffff',
                  borderRadius: '0.625rem',
                },
                elements: {
                  ...dark.elements,
                  card: 'bg-[#1d1d1d] border border-[#2e2e2e] shadow-2xl text-[#f4f4f5]',
                  navbar: 'bg-[#1d1d1d] border-b border-[#2e2e2e]',
                  userButtonPopoverCard:
                    'bg-[#1d1d1d] border border-[#2e2e2e] shadow-2xl text-[#f4f4f5] rounded-xl overflow-hidden',
                  userButtonPopoverActionButton:
                    'text-[#f4f4f5] hover:bg-[#292929] transition-colors duration-150',
                  userButtonPopoverActionButtonIcon: 'text-[#a1a1aa]',
                  userButtonPopoverActionButtonText: 'text-[#f4f4f5] font-medium text-xs',
                  userButtonPopoverCustomItemButton: 'text-[#f4f4f5] hover:bg-[#292929]',
                  userButtonPopoverFooter: 'border-t border-[#2e2e2e] bg-[#151515]',
                  userPreviewMainIdentifier: 'text-[#f4f4f5] font-semibold text-xs',
                  userPreviewSecondaryIdentifier: 'text-[#a1a1aa] text-[11px]',
                  userButtonAvatarBox: 'h-8 w-8 rounded-full ring-1 ring-[#2e2e2e]',
                },
              }
            : {
                options: {
                  socialButtonsVariant: 'blockButton',
                },
              }
        }
      >
        <ClerkDashboardGate />
      </ClerkProvider>
    );
  }

  return (
    <DashboardShell
      isLoaded
      isAuthenticated
      user={{
        name: 'Local Owner',
        email: 'dev-owner (без Clerk)',
        clerkEnabled: false,
      }}
    />
  );
}

function ClerkDashboardGate() {
  const { isLoaded, isSignedIn, getToken } = useAuth();
  const { user } = useUser();

  useEffect(() => {
    setAuthTokenProvider(() => getToken());
    return () => setAuthTokenProvider(null);
  }, [getToken]);

  return (
    <DashboardShell
      isLoaded={isLoaded}
      isAuthenticated={Boolean(isSignedIn)}
      user={{
        name: user?.fullName || user?.username || 'Користувач',
        email: user?.primaryEmailAddress?.emailAddress || '',
        clerkEnabled: true,
      }}
    />
  );
}

function DashboardShell({
  isLoaded,
  isAuthenticated,
  user,
}: {
  isLoaded: boolean;
  isAuthenticated: boolean;
  user: SidebarUserInfo;
}) {
  const { lang, t } = usePreferences();
  const { pathname, activePage, queryWebsiteId, navigateUrl } = useAppRoute();
  const [websites, setWebsites] = useState<WebsiteItem[]>([]);
  const [loadingWebsites, setLoadingWebsites] = useState(true);
  const [selectedWebsiteId, setSelectedWebsiteId] = useState<string | 'all'>(queryWebsiteId);
  const [range, setRange] = useState<DateRangeKey>('30d');
  const [filters, setFilters] = useState<ActiveFilters>({});

  useEffect(() => {
    setSelectedWebsiteId(queryWebsiteId);
  }, [queryWebsiteId]);

  const navigatePage = useCallback(
    (page: NavPageId, siteId = selectedWebsiteId) => {
      navigateUrl(buildPageHref(page, siteId));
    },
    [navigateUrl, selectedWebsiteId],
  );

  const selectWebsite = useCallback(
    (id: string | 'all') => {
      setSelectedWebsiteId(id);
      navigateUrl(buildPageHref(activePage, id));
    },
    [activePage, navigateUrl],
  );

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDomain, setNewDomain] = useState('');
  const [creating, setCreating] = useState(false);

  const loadWebsites = useCallback(() => {
    if (!isAuthenticated) {
      setLoadingWebsites(false);
      return;
    }
    setLoadingWebsites(true);
    apiFetch<{ websites: WebsiteItem[] }>('/v1/websites')
      .then((res) => setWebsites(res.websites))
      .catch(() => {})
      .finally(() => setLoadingWebsites(false));
  }, [isAuthenticated]);

  useEffect(() => {
    if (isLoaded) loadWebsites();
  }, [isLoaded, loadWebsites]);

  const handleCreateWebsite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newDomain.trim()) return;
    setCreating(true);
    try {
      const res = await apiFetch<{ website: WebsiteItem }>('/v1/websites', {
        method: 'POST',
        body: JSON.stringify({ name: newName.trim(), domain: newDomain.trim() }),
      });
      setNewName('');
      setNewDomain('');
      setIsCreateOpen(false);
      await loadWebsites();
      setSelectedWebsiteId(res.website.id);
      navigateUrl(buildPageHref('websites', res.website.id));
    } finally {
      setCreating(false);
    }
  };

  const toggleFilter = (key: keyof ActiveFilters, value: string) => {
    setFilters((prev) => ({
      ...prev,
      [key]: prev[key] === value ? undefined : value,
    }));
  };

  const activeFilterEntries = Object.entries(filters).filter(([, v]) => Boolean(v)) as Array<
    [keyof ActiveFilters, string]
  >;

  const showAnalyticsControls =
    activePage === 'overview' ||
    activePage === 'traffic' ||
    activePage === 'audience' ||
    activePage === 'events';

  const selectedWebsite =
    selectedWebsiteId === 'all' ? null : websites.find((w) => w.id === selectedWebsiteId) ?? null;

  const isGlobalPage =
    activePage === 'docs' ||
    activePage === 'mcp' ||
    activePage === 'api-keys' ||
    activePage === 'links' ||
    activePage === 'settings' ||
    activePage === 'privacy';

  const docSlug = pathname.match(/^\/docs\/([^/]+)$/)?.[1] || DOCS_ARTICLES[0].slug;
  const currentDoc = DOCS_ARTICLES.find((a) => a.slug === docSlug) || DOCS_ARTICLES[0];
  const selectDocSlug = useCallback(
    (slug: string) => navigateUrl(`/docs/${slug}`),
    [navigateUrl],
  );

  if (activePage === 'privacy') {
    return <PrivacyPage onBack={() => navigatePage('overview')} />;
  }

  return (
    <TooltipProvider>
      <SidebarProvider>
        <div className="flex min-h-svh w-full flex-col">
          <div className="flex flex-1">
            {activePage === 'docs' ? (
              <DocsSidebar slug={currentDoc.slug} onSelectSlug={selectDocSlug} />
            ) : (
              <AppSidebar
                activePage={activePage}
                onNavigate={(page) => navigatePage(page)}
                websites={websites}
                loadingWebsites={loadingWebsites}
                isLoaded={isLoaded}
                isAuthenticated={isAuthenticated}
                selectedWebsiteId={selectedWebsiteId}
                onSelectWebsite={selectWebsite}
                onOpenCreateWebsite={() => setIsCreateOpen(true)}
                user={user}
              />
            )}
            <SidebarInset>
          <header className="group-has-data-[collapsible=icon]/sidebar-wrapper:h-12 flex h-14 shrink-0 items-center justify-between border-b border-border/60 bg-background/95 px-4 backdrop-blur transition-[width,height] ease-linear lg:px-6">
            <div className="flex items-center gap-2">
              <SidebarTrigger className="-ml-1 text-muted-foreground hover:text-foreground" />
              <Separator orientation="vertical" className="mx-1 h-4 bg-border/80" />
              <Breadcrumb>
                <BreadcrumbList className="text-xs">
                  <BreadcrumbItem className="hidden sm:inline-flex">
                    <BreadcrumbLink asChild>
                      <button
                        type="button"
                        onClick={() => navigatePage('overview')}
                        className="text-muted-foreground hover:text-foreground cursor-pointer"
                      >
                        {t.dashboard}
                      </button>
                    </BreadcrumbLink>
                  </BreadcrumbItem>

                  {activePage === 'docs' ? (
                    <>
                      <BreadcrumbSeparator className="hidden text-muted-foreground/40 sm:inline-flex" />
                      <BreadcrumbItem className="hidden sm:inline-flex">
                        <BreadcrumbLink asChild>
                          <a
                            href="/docs/overview"
                            onClick={(e) => {
                              e.preventDefault();
                              selectDocSlug('overview');
                            }}
                            className="text-muted-foreground hover:text-foreground"
                          >
                            {t.docs}
                          </a>
                        </BreadcrumbLink>
                      </BreadcrumbItem>
                      <BreadcrumbSeparator className="hidden text-muted-foreground/40 md:inline-flex" />
                      <BreadcrumbItem className="hidden md:inline-flex">
                        <span className="font-normal text-muted-foreground/80">
                          {currentDoc.category}
                        </span>
                      </BreadcrumbItem>
                      <BreadcrumbSeparator className="text-muted-foreground/40" />
                      <BreadcrumbItem>
                        <BreadcrumbPage className="max-w-[240px] truncate font-semibold text-primary">
                          {currentDoc.title}
                        </BreadcrumbPage>
                      </BreadcrumbItem>
                    </>
                  ) : (
                    <>
                      {selectedWebsite && !isGlobalPage && isAuthenticated && (
                        <>
                          <BreadcrumbSeparator className="hidden text-muted-foreground/40 sm:inline-flex" />
                          <BreadcrumbItem>
                            <span className="max-w-[160px] truncate font-medium text-foreground">
                              {selectedWebsite.name}
                            </span>
                          </BreadcrumbItem>
                        </>
                      )}

                      <BreadcrumbSeparator className="text-muted-foreground/40" />
                      <BreadcrumbItem>
                        <BreadcrumbPage className="truncate font-semibold text-primary">
                          {t[activePage === 'api-keys' ? 'apiKeys' : activePage] ??
                            PAGE_TITLES[activePage]}
                        </BreadcrumbPage>
                      </BreadcrumbItem>
                    </>
                  )}
                </BreadcrumbList>
              </Breadcrumb>
            </div>

            {isAuthenticated && showAnalyticsControls && websites.length > 0 && (
              <Select value={range} onValueChange={(v) => setRange(v as DateRangeKey)}>
                <SelectTrigger className="h-8 w-[145px] text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="24h">{t.range24h}</SelectItem>
                  <SelectItem value="7d">{t.range7d}</SelectItem>
                  <SelectItem value="30d">{t.range30d}</SelectItem>
                  <SelectItem value="90d">{t.range90d}</SelectItem>
                </SelectContent>
              </Select>
            )}
          </header>

          <div
            className={
              activePage === 'docs'
                ? '@container/main flex flex-1 flex-col gap-2'
                : '@container/main flex flex-1 flex-col gap-4 px-4 py-4 md:gap-6 md:py-6 lg:px-6'
            }
          >
            {!isLoaded || (loadingWebsites && websites.length === 0 && isAuthenticated) ? (
              <div className="flex flex-col gap-4 animate-pulse">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <Skeleton className="h-28 w-full rounded-xl" />
                  <Skeleton className="h-28 w-full rounded-xl" />
                  <Skeleton className="h-28 w-full rounded-xl" />
                  <Skeleton className="h-28 w-full rounded-xl" />
                </div>
                <Skeleton className="h-72 w-full rounded-xl" />
              </div>
            ) : activePage === 'docs' ? (
              <DocsPage
                slug={currentDoc.slug}
                onSelectSlug={selectDocSlug}
                isAuthenticated={isAuthenticated}
                onGetToken={() => navigatePage('api-keys')}
              />
            ) : !isAuthenticated ? (
              <div className="my-auto flex min-h-[60vh] flex-col items-center justify-center space-y-4 p-6 text-center">
                <h2 className="text-base font-semibold tracking-tight text-foreground">
                  {t.signInTitle}
                </h2>
                <p className="max-w-sm text-xs text-muted-foreground">{t.signInDesc}</p>
                <SignInButton mode="modal">
                  <Button size="sm">{t.signInBtn}</Button>
                </SignInButton>
              </div>
            ) : websites.length === 0 && !isGlobalPage && activePage !== 'websites' ? (
              <div className="my-auto flex min-h-[60vh] flex-col items-center justify-center space-y-4 p-6 text-center">
                <div className="rounded-full bg-secondary p-4">
                  <Globe className="size-8 text-primary" />
                </div>
                <div className="max-w-md space-y-1">
                  <h2 className="text-base font-semibold tracking-tight text-foreground">
                    {t.noSitesTitle}
                  </h2>
                  <p className="text-xs text-muted-foreground">{t.noSitesDesc}</p>
                </div>
                <Button size="sm" onClick={() => setIsCreateOpen(true)}>
                  <Plus className="size-4" />
                  {t.addFirstSite}
                </Button>
              </div>
            ) : (
              <>
                {showAnalyticsControls && activeFilterEntries.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    {activeFilterEntries.map(([k, v]) => (
                      <Badge key={k} variant="secondary" className="gap-1 font-mono text-xs">
                        {k}: {v}
                        <button
                          type="button"
                          onClick={() => toggleFilter(k, v)}
                          className="ml-0.5 cursor-pointer hover:text-foreground"
                        >
                          <X className="size-3" />
                        </button>
                      </Badge>
                    ))}
                    <Button
                      size="xs"
                      variant="ghost"
                      onClick={() => setFilters({})}
                      className="text-xs text-muted-foreground"
                    >
                      Скинути фільтри
                    </Button>
                  </div>
                )}

                {activePage === 'overview' && (
                  <OverviewPage
                    websiteId={selectedWebsiteId}
                    range={range}
                    onRangeChange={setRange}
                    filters={filters}
                    onToggleFilter={toggleFilter}
                  />
                )}
                {activePage === 'realtime' && <RealtimePage websiteId={selectedWebsiteId} />}
                {activePage === 'traffic' && (
                  <TrafficPage
                    websiteId={selectedWebsiteId}
                    range={range}
                    filters={filters}
                    onToggleFilter={toggleFilter}
                  />
                )}
                {activePage === 'audience' && (
                  <AudiencePage
                    websiteId={selectedWebsiteId}
                    range={range}
                    filters={filters}
                    onToggleFilter={toggleFilter}
                  />
                )}
                {activePage === 'events' && (
                  <EventsPage
                    websiteId={selectedWebsiteId}
                    websites={websites}
                    range={range}
                    filters={filters}
                  />
                )}
                {activePage === 'websites' && (
                  <WebsitesPage
                    websites={websites}
                    onRefresh={loadWebsites}
                    onSelectWebsite={(id) => {
                      setSelectedWebsiteId(id);
                      navigatePage('overview', id);
                    }}
                  />
                )}
                {activePage === 'links' && <LinksPage />}
                {activePage === 'shares' && (
                  <SharesPage websites={websites} onRefresh={loadWebsites} />
                )}
                {activePage === 'mcp' && <McpPage />}
                {activePage === 'api-keys' && <ApiKeysPage />}
                {activePage === 'settings' && (
                  <SettingsPage authRequired={false} onLoggedOut={() => {}} />
                )}
              </>
            )}
          </div>
        </SidebarInset>
          </div>
          <footer className="shrink-0 px-4 pt-1 pb-3 sm:px-6">
            <div className="flex flex-wrap items-center justify-end gap-x-4 gap-y-1 text-xs text-muted-foreground">
              <a
                href="/privacy"
                onClick={(e) => {
                  e.preventDefault();
                  navigatePage('privacy');
                }}
                className="cursor-pointer transition-colors hover:text-foreground"
              >
                {lang === 'uk' ? 'Політика конфіденційності' : 'Privacy Policy'}
              </a>
              <span aria-hidden="true">·</span>
              <a
                href="mailto:support@ihornone.site"
                className="transition-colors hover:text-foreground"
              >
                support@ihornone.site
              </a>
              <span aria-hidden="true">·</span>
              <a
                href="https://github.com/ihornone/numo"
                target="_blank"
                rel="noopener noreferrer"
                className="transition-colors hover:text-foreground"
              >
                GitHub
              </a>
            </div>
          </footer>
        </div>
      </SidebarProvider>

      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent>
          <form onSubmit={handleCreateWebsite} className="space-y-4">
            <DialogHeader>
              <DialogTitle>Додати новий сайт</DialogTitle>
            </DialogHeader>
            <div className="space-y-3">
              <div className="space-y-1.5">
                <Label>Назва сайту</Label>
                <Input
                  placeholder="Мій блог"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label>Домен</Label>
                <Input
                  placeholder="example.com"
                  value={newDomain}
                  onChange={(e) => setNewDomain(e.target.value)}
                  required
                />
              </div>
            </div>
            <DialogFooter>
              <Button type="submit" disabled={creating}>
                {creating ? 'Створення...' : 'Створити сайт'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </TooltipProvider>
  );
}
