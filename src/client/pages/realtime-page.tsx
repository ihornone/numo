import { Radio, RefreshCw } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { PageHeader } from '@/components/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { apiFetch, type RealtimeResponse } from '@/lib/api';
import { usePreferences } from '@/lib/preferences';

export function RealtimePage({ websiteId }: { websiteId: string | 'all' }) {
  const { lang } = usePreferences();
  const uk = lang === 'uk';
  const [data, setData] = useState<RealtimeResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    setLoading(true);
    apiFetch<RealtimeResponse>(`/v1/analytics/realtime?websiteId=${encodeURIComponent(websiteId)}`)
      .then(setData)
      .finally(() => setLoading(false));
  }, [websiteId]);

  useEffect(() => {
    load();
    const timer = setInterval(load, 5000);
    return () => clearInterval(timer);
  }, [load]);

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <PageHeader
        title="Realtime"
        description={
          uk
            ? 'Активні відвідувачі за останні 5 хвилин та живий потік подій (оновлення кожні 5 сек).'
            : 'Active visitors in the last 5 minutes and live event stream (refreshes every 5s).'
        }
        icon={<Radio className="size-5 text-primary" />}
      >
        <Button size="sm" variant="outline" onClick={load} disabled={loading}>
          <RefreshCw className="size-3.5" />
          {uk ? 'Оновити' : 'Refresh'}
        </Button>
      </PageHeader>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card className="border-border/60 bg-card">
          <CardHeader className="pb-2">
            <CardDescription className="text-xs">
              {uk ? 'Активні відвідувачі (5 хв)' : 'Active Visitors (5m)'}
            </CardDescription>
            <CardTitle className="text-3xl font-bold tabular-nums text-emerald-500 dark:text-emerald-400">
              {data ? data.activeVisitors : 0}
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      <Card className="overflow-hidden border-border/60 bg-card">
        <CardContent className="max-h-[460px] overflow-y-auto p-0">
          <Table>
            <TableHeader className="sticky top-0 z-10 bg-card">
              <TableRow>
                <TableHead>{uk ? 'Час' : 'Time'}</TableHead>
                <TableHead>{uk ? 'Сайт' : 'Website'}</TableHead>
                <TableHead>{uk ? 'Подія / Шлях' : 'Event / Path'}</TableHead>
                <TableHead>UTM</TableHead>
                <TableHead>{uk ? 'Відвідувач' : 'Visitor'}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {!data || data.events.length === 0 ? (
                <EmptyState
                  isTableRow
                  colSpan={5}
                  icon={<Radio className="size-5" />}
                  title={uk ? 'Немає активних відвідувачів' : 'No active visitors'}
                  description={
                    uk
                      ? 'Події зʼявляться тут автоматично, щойно хтось відкриє один із ваших сайтів.'
                      : 'Events will appear here automatically as soon as someone visits your sites.'
                  }
                />
              ) : (
                data.events.map((ev) => (
                  <TableRow key={ev.id}>
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      {new Date(ev.createdAt).toLocaleTimeString()}
                    </TableCell>
                    <TableCell className="text-xs font-medium">{ev.websiteName}</TableCell>
                    <TableCell className="text-xs">
                      <div className="flex items-center gap-2">
                        <Badge variant={ev.eventType === 'custom' ? 'default' : 'secondary'}>
                          {ev.eventType === 'custom' ? ev.eventName : 'pageview'}
                        </Badge>
                        <span className="font-mono">{ev.urlPath}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-xs">
                      {ev.utmSource || ev.utmCampaign ? (
                        <Badge variant="outline" className="font-mono text-[10px]">
                          {[ev.utmSource, ev.utmCampaign].filter(Boolean).join(' / ')}
                        </Badge>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {[ev.country, ev.browser, ev.device].filter(Boolean).join(' · ') || '—'}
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
