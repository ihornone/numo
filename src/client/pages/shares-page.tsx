import { Check, Copy, ExternalLink, Share2 } from 'lucide-react';
import { useState } from 'react';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { Switch } from '@/components/ui/switch';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { apiFetch, type WebsiteItem } from '@/lib/api';
import { usePreferences } from '@/lib/preferences';

interface SharesPageProps {
  websites: WebsiteItem[];
  onRefresh: () => void;
}

export function SharesPage({ websites, onRefresh }: SharesPageProps) {
  const { lang } = usePreferences();
  const uk = lang === 'uk';
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const toggleShare = async (id: string) => {
    await apiFetch(`/v1/websites/${id}/share`, { method: 'POST' });
    onRefresh();
  };

  const copyShareUrl = (site: WebsiteItem) => {
    if (!site.shareSlug) return;
    navigator.clipboard.writeText(`${window.location.origin}/share/${site.shareSlug}`);
    setCopiedId(site.id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <PageHeader
        title={uk ? 'Публічний доступ' : 'Public Share Links'}
        description={
          uk
            ? 'Увімкніть публічне посилання лише для читання статистики будь-якого сайту.'
            : 'Enable a read-only public dashboard URL for any website.'
        }
        icon={<Share2 className="size-5 text-primary" />}
      />

      <Card className="overflow-hidden border-border/60 bg-card">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{uk ? 'Сайт' : 'Website'}</TableHead>
                <TableHead>{uk ? 'Публічний доступ' : 'Public Access'}</TableHead>
                <TableHead>{uk ? 'Посилання' : 'Share URL'}</TableHead>
                <TableHead className="w-20" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {websites.length === 0 ? (
                <EmptyState
                  isTableRow
                  colSpan={4}
                  icon={<Share2 className="size-5" />}
                  title={uk ? 'Немає сайтів для шерінгу' : 'No websites to share'}
                  description={
                    uk
                      ? 'Спочатку додайте сайт, щоб увімкнути для нього публічне посилання.'
                      : 'Add a website first to create public share links.'
                  }
                />
              ) : (
                websites.map((site) => (
                  <TableRow key={site.id}>
                    <TableCell className="text-xs font-medium">{site.name}</TableCell>
                    <TableCell>
                      <Switch
                        checked={Boolean(site.shareSlug)}
                        onCheckedChange={() => toggleShare(site.id)}
                      />
                    </TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      {site.shareSlug
                        ? `/share/${site.shareSlug}`
                        : uk
                          ? 'Вимкнено'
                          : 'Disabled'}
                    </TableCell>
                    <TableCell className="text-right">
                      {site.shareSlug && (
                        <div className="flex items-center justify-end gap-1">
                          <Button size="icon-xs" variant="ghost" onClick={() => copyShareUrl(site)}>
                            {copiedId === site.id ? (
                              <Check className="size-3.5 text-emerald-400" />
                            ) : (
                              <Copy className="size-3.5" />
                            )}
                          </Button>
                          <Button size="icon-xs" variant="ghost" asChild>
                            <a href={`/share/${site.shareSlug}`} target="_blank" rel="noreferrer">
                              <ExternalLink className="size-3.5" />
                            </a>
                          </Button>
                        </div>
                      )}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
