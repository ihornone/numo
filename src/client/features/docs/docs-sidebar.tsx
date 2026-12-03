import { BookOpen, ExternalLink, FileCode } from 'lucide-react';
import { SidebarPreferences } from '@/components/sidebar-preferences';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from '@/components/ui/sidebar';
import { DOCS_ARTICLES, type DocArticle } from '@/features/docs/articles';
import { usePreferences } from '@/lib/preferences';
import { cn } from '@/lib/utils';

interface DocsSidebarProps {
  slug: string;
  onSelectSlug: (slug: string) => void;
}

export function DocsSidebar({ slug, onSelectSlug }: DocsSidebarProps) {
  const { lang } = usePreferences();

  const categories = DOCS_ARTICLES.reduce<Record<string, DocArticle[]>>((acc, art) => {
    const list = acc[art.category] || [];
    list.push(art);
    acc[art.category] = list;
    return acc;
  }, {});

  return (
    <Sidebar variant="inset" collapsible="icon">
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              asChild
              tooltip="Numo Docs"
              className="hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
            >
              <a
                href="/docs/overview"
                onClick={(e) => {
                  e.preventDefault();
                  onSelectSlug('overview');
                }}
                className="px-2 py-1.5"
              >
                <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                  <BookOpen className="size-4" />
                </div>
                <div className="grid flex-1 text-left text-sm leading-tight">
                  <span className="truncate font-semibold tracking-tight text-foreground">
                    Numo Docs
                  </span>
                  <span className="truncate text-[11px] text-muted-foreground">
                    {lang === 'uk' ? 'Документація API' : 'API Documentation'}
                  </span>
                </div>
              </a>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        {Object.entries(categories).map(([category, items]) => (
          <SidebarGroup key={category}>
            <SidebarGroupLabel className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/80">
              {category}
            </SidebarGroupLabel>
            <SidebarMenu>
              {items.map((it) => (
                <SidebarMenuItem key={it.slug}>
                  <SidebarMenuButton
                    asChild
                    isActive={it.slug === slug}
                    tooltip={it.title}
                    className="text-xs"
                  >
                    <a
                      href={`/docs/${it.slug}`}
                      onClick={(e) => {
                        e.preventDefault();
                        onSelectSlug(it.slug);
                      }}
                      className="flex w-full min-w-0 items-center justify-between gap-2"
                    >
                      <span className="min-w-0 flex-1 truncate">{it.title}</span>
                      {it.badge && (
                        <span
                          className={cn(
                            'shrink-0 select-none rounded px-1.5 py-0.5 font-mono text-[10px] font-bold leading-none',
                            it.badge === 'GET'
                              ? 'border border-emerald-500/20 bg-emerald-500/10 text-emerald-400'
                              : it.badge === 'POST'
                                ? 'border border-sky-500/20 bg-sky-500/10 text-sky-400'
                                : 'border border-primary/20 bg-primary/10 text-primary',
                          )}
                        >
                          {it.badge}
                        </span>
                      )}
                    </a>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroup>
        ))}
      </SidebarContent>

      <SidebarFooter>
        <SidebarPreferences />
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton asChild tooltip="OpenAPI Specification">
              <a href="/v1/openapi.json" target="_blank" rel="noreferrer">
                <FileCode className="size-4 shrink-0" />
                <span>OpenAPI JSON</span>
                <ExternalLink className="ml-auto size-3 opacity-60" />
              </a>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
