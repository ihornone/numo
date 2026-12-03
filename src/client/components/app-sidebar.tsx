import { UserButton } from '@clerk/react';
import {
  Activity,
  BookOpen,
  Check,
  ChevronsUpDown,
  ExternalLink,
  FileCode,
  Globe,
  KeyRound,
  Layers,
  LayoutDashboard,
  Link2,
  Plus,
  Radio,
  Settings,
  Share2,
  Sparkles,
  TrendingUp,
  Users,
  Zap,
} from 'lucide-react';
import * as React from 'react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarSeparator,
} from '@/components/ui/sidebar';
import { SidebarPreferences } from '@/components/sidebar-preferences';
import { Skeleton } from '@/components/ui/skeleton';
import { usePreferences } from '@/lib/preferences';
import { buildPageHref } from '@/lib/router';

export type NavPageId =
  | 'overview'
  | 'realtime'
  | 'traffic'
  | 'audience'
  | 'events'
  | 'websites'
  | 'links'
  | 'shares'
  | 'docs'
  | 'mcp'
  | 'api-keys'
  | 'settings'
  | 'privacy';

export interface WebsiteOption {
  id: string;
  name: string;
  domain: string;
}

export interface SidebarUserInfo {
  name: string;
  email: string;
  clerkEnabled: boolean;
}

interface NavItem {
  id: NavPageId;
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: React.ReactNode;
  separated?: boolean;
}

export const PAGE_TITLES: Record<NavPageId, string> = {
  overview: 'Огляд',
  realtime: 'Realtime',
  traffic: 'Трафік та UTM',
  audience: 'Аудиторія та Гео',
  events: 'Події та Цілі',
  websites: 'Сайти та код',
  links: 'Короткі лінки',
  shares: 'Публічний доступ',
  docs: 'Документація API',
  mcp: 'MCP Сервер',
  'api-keys': 'Профіль та API Токени',
  settings: 'Налаштування',
  privacy: 'Політика конфіденційності',
};

interface AppSidebarProps extends React.ComponentProps<typeof Sidebar> {
  activePage: NavPageId;
  onNavigate: (page: NavPageId) => void;
  websites: WebsiteOption[];
  loadingWebsites: boolean;
  isLoaded: boolean;
  isAuthenticated: boolean;
  selectedWebsiteId: string | 'all';
  onSelectWebsite: (id: string | 'all') => void;
  onOpenCreateWebsite: () => void;
  user: SidebarUserInfo;
}

export function AppSidebar({
  activePage,
  onNavigate,
  websites,
  loadingWebsites,
  isLoaded,
  isAuthenticated,
  selectedWebsiteId,
  onSelectWebsite,
  onOpenCreateWebsite,
  user,
  ...props
}: AppSidebarProps) {
  const { t } = usePreferences();
  const hasWebsites = websites.length > 0;
  const selectedWebsite =
    selectedWebsiteId === 'all' ? null : websites.find((w) => w.id === selectedWebsiteId) ?? null;

  const navItems: NavItem[] = [
    { id: 'overview', title: t.overview, icon: LayoutDashboard },
    { id: 'realtime', title: t.realtime, icon: Radio },
    { id: 'traffic', title: t.traffic, icon: TrendingUp },
    { id: 'audience', title: t.audience, icon: Users },
    { id: 'events', title: t.events, icon: Zap },
    ...(hasWebsites && isAuthenticated
      ? [
          { id: 'links' as const, title: t.links, icon: Link2, separated: true },
          { id: 'shares' as const, title: t.shares, icon: Share2 },
          { id: 'websites' as const, title: t.websites, icon: Globe },
          { id: 'settings' as const, title: t.settings, icon: Settings },
        ]
      : []),
  ];

  return (
    <Sidebar collapsible="icon" variant="inset" {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            {!isLoaded || (loadingWebsites && !hasWebsites) ? (
              <div className="flex items-center gap-2 p-1.5">
                <Skeleton className="size-8 rounded-lg" />
                <div className="flex-1 space-y-1">
                  <Skeleton className="h-3.5 w-24" />
                  <Skeleton className="h-2.5 w-16" />
                </div>
              </div>
            ) : !hasWebsites ? (
              <SidebarMenuButton
                size="lg"
                onClick={onOpenCreateWebsite}
                className="hover:bg-sidebar-accent hover:text-sidebar-accent-foreground cursor-pointer"
              >
                <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                  <Plus className="size-4" />
                </div>
                <div className="grid flex-1 text-left text-sm leading-tight">
                  <span className="truncate font-semibold">{t.addSite}</span>
                  <span className="truncate text-xs text-muted-foreground">numo Analytics</span>
                </div>
              </SidebarMenuButton>
            ) : (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <SidebarMenuButton
                    size="lg"
                    className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground cursor-pointer"
                  >
                    <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                      {selectedWebsite ? (
                        <Globe className="size-4" />
                      ) : (
                        <Activity className="size-4" />
                      )}
                    </div>
                    <div className="grid flex-1 text-left text-sm leading-tight">
                      <span className="truncate font-semibold text-foreground">
                        {selectedWebsite ? selectedWebsite.name : t.allSites}
                      </span>
                      <span className="truncate font-mono text-[11px] text-muted-foreground">
                        {selectedWebsite ? selectedWebsite.domain : 'numo Analytics'}
                      </span>
                    </div>
                    <ChevronsUpDown className="ml-auto size-4 opacity-70" />
                  </SidebarMenuButton>
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  className="w-(--radix-dropdown-menu-trigger-width) min-w-56 rounded-lg"
                  align="start"
                  side="bottom"
                  sideOffset={4}
                >
                  <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">
                    {t.yourSites}
                  </DropdownMenuLabel>
                  <DropdownMenuItem
                    onClick={() => onSelectWebsite('all')}
                    className="cursor-pointer gap-2 p-2 text-xs"
                  >
                    <div className="flex size-6 items-center justify-center rounded-sm border bg-background">
                      <Layers className="size-3.5 shrink-0 text-primary" />
                    </div>
                    <span className="flex-1 truncate font-medium">{t.allSites}</span>
                    {selectedWebsiteId === 'all' && (
                      <Check className="ml-auto size-3.5 text-primary" />
                    )}
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  {websites.map((site) => (
                    <DropdownMenuItem
                      key={site.id}
                      onClick={() => onSelectWebsite(site.id)}
                      className="cursor-pointer gap-2 p-2 text-xs"
                    >
                      <div className="flex size-6 items-center justify-center rounded-sm border bg-background">
                        <Globe className="size-3.5 shrink-0 text-primary" />
                      </div>
                      <div className="flex flex-1 flex-col truncate">
                        <span className="truncate font-medium">{site.name}</span>
                        <span className="truncate font-mono text-[10px] text-muted-foreground">
                          {site.domain}
                        </span>
                      </div>
                      {selectedWebsiteId === site.id && (
                        <Check className="ml-auto size-3.5 text-primary" />
                      )}
                    </DropdownMenuItem>
                  ))}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={onOpenCreateWebsite}
                    className="cursor-pointer gap-2 p-2 text-xs font-medium text-primary"
                  >
                    <div className="flex size-6 items-center justify-center rounded-md border border-dashed bg-background">
                      <Plus className="size-3.5" />
                    </div>
                    <span>{t.addNewSite}</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>{t.dashboard}</SidebarGroupLabel>
          <SidebarMenu>
            {navItems.map((item) => (
              <React.Fragment key={item.id}>
                {item.separated && <SidebarSeparator className="mx-1 my-1.5 opacity-60" />}
                <SidebarMenuItem>
                  <SidebarMenuButton
                    asChild
                    tooltip={item.title}
                    isActive={activePage === item.id}
                  >
                    <a
                      href={buildPageHref(item.id, selectedWebsiteId)}
                      onClick={(e) => {
                        e.preventDefault();
                        onNavigate(item.id);
                      }}
                    >
                      <item.icon className="size-4 shrink-0" />
                      <span>{item.title}</span>
                    </a>
                  </SidebarMenuButton>
                  {item.badge && (
                    <SidebarMenuBadge className="font-mono text-[10px]">
                      {item.badge}
                    </SidebarMenuBadge>
                  )}
                </SidebarMenuItem>
              </React.Fragment>
            ))}
          </SidebarMenu>
        </SidebarGroup>

        <SidebarGroup className="mt-auto">
          <SidebarPreferences />
          <SidebarGroupContent>
            <SidebarMenu>
              {isAuthenticated && (
                <SidebarMenuItem>
                  <SidebarMenuButton
                    asChild
                    tooltip={t.mcp}
                    isActive={activePage === 'mcp'}
                  >
                    <a
                      href={buildPageHref('mcp')}
                      onClick={(e) => {
                        e.preventDefault();
                        onNavigate('mcp');
                      }}
                    >
                      <Sparkles className="size-4 shrink-0" />
                      <span>{t.mcp}</span>
                    </a>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              )}
              <SidebarMenuItem>
                <SidebarMenuButton
                  asChild
                  tooltip={t.docs}
                  isActive={activePage === 'docs'}
                >
                  <a
                    href={buildPageHref('docs')}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate('docs');
                    }}
                  >
                    <BookOpen className="size-4 shrink-0" />
                    <span>{t.docs}</span>
                  </a>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton tooltip={t.openapi} asChild>
                  <a href="/v1/openapi.json" target="_blank" rel="noreferrer">
                    <FileCode className="size-4 shrink-0" />
                    <span>{t.openapi}</span>
                    <ExternalLink className="ml-auto size-3 opacity-60" />
                  </a>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      {isAuthenticated && (
        <SidebarFooter>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton
                size="lg"
                asChild
                className="hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
              >
                <div className="flex w-full items-center justify-between">
                  <div className="flex min-w-0 items-center gap-2.5">
                    {user.clerkEnabled ? (
                      <UserButton
                        appearance={{
                          elements: { avatarBox: 'size-8' },
                        }}
                      />
                    ) : (
                      <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/15 text-xs font-semibold text-primary">
                        N
                      </div>
                    )}
                    <div className="grid flex-1 text-left text-xs leading-tight group-data-[collapsible=icon]:hidden">
                      <span className="truncate font-medium text-foreground">{user.name}</span>
                      <span className="truncate text-[10px] text-muted-foreground">{user.email}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    title={t.apiKeys}
                    onClick={() => onNavigate('api-keys')}
                    className="shrink-0 rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-background/80 hover:text-foreground group-data-[collapsible=icon]:hidden cursor-pointer"
                  >
                    <KeyRound className="size-4" />
                  </button>
                </div>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarFooter>
      )}
    </Sidebar>
  );
}
