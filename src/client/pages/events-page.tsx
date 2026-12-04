import { ChevronLeft, ChevronRight, Plus, Target, Trash2, Zap } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { PageHeader } from '@/components/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { EmptyState } from '@/components/ui/empty-state';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  type ActiveFilters,
  apiFetch,
  buildAnalyticsQuery,
  type DateRangeKey,
  type EventsResponse,
  type WebsiteItem,
} from '@/lib/api';
import { usePreferences } from '@/lib/preferences';

interface EventsPageProps {
  websiteId: string | 'all';
  websites: WebsiteItem[];
  range: DateRangeKey;
  filters: ActiveFilters;
}

export function EventsPage({ websiteId, websites, range, filters }: EventsPageProps) {
  const { lang } = usePreferences();
  const uk = lang === 'uk';
  const [data, setData] = useState<EventsResponse | null>(null);
  const [eventsPage, setEventsPage] = useState(1);
  const [propsPage, setPropsPage] = useState(1);
  const [open, setOpen] = useState(false);
  const [goalSiteId, setGoalSiteId] = useState<string>('');
  const [goalName, setGoalName] = useState('');
  const [goalType, setGoalType] = useState<'url' | 'event'>('event');
  const [matchValue, setMatchValue] = useState('');

  useEffect(() => {
    setEventsPage(1);
    setPropsPage(1);
  }, [websiteId, range, filters]);

  const load = useCallback(() => {
    const qs = buildAnalyticsQuery(websiteId, range, filters);
    apiFetch<EventsResponse>(
      `/v1/analytics/events?${qs}&eventsPage=${eventsPage}&eventsLimit=20&propsPage=${propsPage}&propsLimit=20`,
    ).then(setData);
  }, [websiteId, range, filters, eventsPage, propsPage]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (websiteId !== 'all') setGoalSiteId(websiteId);
    else if (websites[0]) setGoalSiteId(websites[0].id);
  }, [websiteId, websites]);

  const createGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!goalSiteId || !goalName.trim() || !matchValue.trim()) return;
    await apiFetch('/v1/goals', {
      method: 'POST',
      body: JSON.stringify({
        websiteId: goalSiteId,
        name: goalName.trim(),
        type: goalType,
        matchValue: matchValue.trim(),
      }),
    });
    setGoalName('');
    setMatchValue('');
    setOpen(false);
    load();
  };

  const deleteGoal = async (id: string) => {
    await apiFetch(`/v1/goals/${id}`, { method: 'DELETE' });
    load();
  };

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <PageHeader
        title={uk ? 'Події та Цілі' : 'Events & Goals'}
        description={
          uk
            ? 'Відстеження кастомних подій та конверсій по URL або назвах подій.'
            : 'Track custom events and conversions by URL path or event name.'
        }
        icon={<Zap className="size-5 text-primary" />}
      >
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button size="sm" disabled={websites.length === 0}>
              <Plus className="size-4" />
              {uk ? 'Додати ціль' : 'Add Goal'}
            </Button>
          </DialogTrigger>
          <DialogContent>
            <form onSubmit={createGoal} className="space-y-4">
              <DialogHeader>
                <DialogTitle>{uk ? 'Нова ціль конверсії' : 'Create Conversion Goal'}</DialogTitle>
              </DialogHeader>
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <Label>{uk ? 'Сайт' : 'Website'}</Label>
                  <Select value={goalSiteId} onValueChange={setGoalSiteId}>
                    <SelectTrigger>
                      <SelectValue placeholder={uk ? 'Оберіть сайт' : 'Select website'} />
                    </SelectTrigger>
                    <SelectContent>
                      {websites.map((w) => (
                        <SelectItem key={w.id} value={w.id}>
                          {w.name} ({w.domain})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>{uk ? 'Назва цілі' : 'Goal Name'}</Label>
                  <Input
                    placeholder="Sign up"
                    value={goalName}
                    onChange={(e) => setGoalName(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>{uk ? 'Тип' : 'Type'}</Label>
                  <Select value={goalType} onValueChange={(v) => setGoalType(v as 'url' | 'event')}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="event">{uk ? 'Кастомна подія' : 'Custom Event'}</SelectItem>
                      <SelectItem value="url">{uk ? 'URL шлях' : 'URL Path'}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>
                    {goalType === 'url'
                      ? uk
                        ? 'URL шлях'
                        : 'URL Path'
                      : uk
                        ? 'Назва події'
                        : 'Event Name'}
                  </Label>
                  <Input
                    placeholder={goalType === 'url' ? '/thank-you' : 'signup'}
                    value={matchValue}
                    onChange={(e) => setMatchValue(e.target.value)}
                    required
                  />
                </div>
              </div>
              <DialogFooter>
                <Button type="submit">{uk ? 'Створити ціль' : 'Create Goal'}</Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </PageHeader>

      <Card className="overflow-hidden border-border/60 bg-card">
        <CardHeader className="border-b border-border/60 p-4">
          <CardTitle className="flex items-center gap-2 text-sm font-semibold">
            <Target className="size-4 text-primary" />
            {uk ? 'Цілі конверсії' : 'Conversion Goals'}
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{uk ? 'Назва' : 'Name'}</TableHead>
                <TableHead>{uk ? 'Тип' : 'Type'}</TableHead>
                <TableHead>{uk ? 'Умова' : 'Match'}</TableHead>
                <TableHead className="text-right">{uk ? 'Конверсії' : 'Conversions'}</TableHead>
                <TableHead className="w-12" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {!data || data.goals.length === 0 ? (
                <EmptyState
                  isTableRow
                  colSpan={5}
                  icon={<Target className="size-5" />}
                  title={uk ? 'Цілей ще не створено' : 'No goals configured yet'}
                  description={
                    uk
                      ? 'Додайте ціль, щоб рахувати конверсії за кліками або переглядами сторінок.'
                      : 'Add a goal to count conversions for custom events or URL visits.'
                  }
                />
              ) : (
                data.goals.map((g) => (
                  <TableRow key={g.id}>
                    <TableCell className="text-xs font-medium">{g.name}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className="text-[10px]">
                        {g.type}
                      </Badge>
                    </TableCell>
                    <TableCell className="font-mono text-xs">{g.matchValue}</TableCell>
                    <TableCell className="text-right font-mono text-xs">
                      {g.conversions ?? 0}
                    </TableCell>
                    <TableCell>
                      <Button size="icon-xs" variant="ghost" onClick={() => deleteGoal(g.id)}>
                        <Trash2 className="size-3.5 text-muted-foreground" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Card className="flex flex-col overflow-hidden border-border/60 bg-card">
          <CardHeader className="border-b border-border/60 p-4">
            <CardTitle className="flex items-center justify-between text-sm font-semibold">
              <span>{uk ? 'Кастомні події' : 'Custom Events'}</span>
              {data?.customEventsPagination && (
                <span className="font-mono text-xs font-normal text-muted-foreground">
                  {data.customEventsPagination.total}
                </span>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="flex-1 overflow-y-auto p-0 max-h-[380px]">
            <Table>
              <TableHeader className="sticky top-0 z-10 bg-card">
                <TableRow>
                  <TableHead>{uk ? 'Подія' : 'Event'}</TableHead>
                  <TableHead className="text-right">{uk ? 'Кількість' : 'Count'}</TableHead>
                  <TableHead className="text-right">{uk ? 'Відвідувачі' : 'Visitors'}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {!data || data.customEvents.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={3} className="h-20 text-center text-xs text-muted-foreground">
                      window.numo.track(&apos;name&apos;) / data-numo-event
                    </TableCell>
                  </TableRow>
                ) : (
                  data.customEvents.map((ev) => (
                    <TableRow key={ev.name}>
                      <TableCell className="font-mono text-xs">{ev.name}</TableCell>
                      <TableCell className="text-right font-mono text-xs">{ev.count}</TableCell>
                      <TableCell className="text-right font-mono text-xs">{ev.visitors}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
          {data?.customEventsPagination && data.customEventsPagination.totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-border/60 px-4 py-2 text-xs text-muted-foreground">
              <span>
                {uk ? 'Стор.' : 'Page'} {data.customEventsPagination.page} /{' '}
                {data.customEventsPagination.totalPages}
              </span>
              <div className="flex items-center gap-1">
                <Button
                  size="icon-xs"
                  variant="outline"
                  disabled={eventsPage <= 1}
                  onClick={() => setEventsPage((p) => Math.max(1, p - 1))}
                >
                  <ChevronLeft className="size-3.5" />
                </Button>
                <Button
                  size="icon-xs"
                  variant="outline"
                  disabled={eventsPage >= data.customEventsPagination.totalPages}
                  onClick={() =>
                    setEventsPage((p) =>
                      Math.min(data.customEventsPagination?.totalPages ?? p, p + 1),
                    )
                  }
                >
                  <ChevronRight className="size-3.5" />
                </Button>
              </div>
            </div>
          )}
        </Card>

        <Card className="flex flex-col overflow-hidden border-border/60 bg-card">
          <CardHeader className="border-b border-border/60 p-4">
            <CardTitle className="flex items-center justify-between text-sm font-semibold">
              <span>{uk ? 'Властивості подій' : 'Recent Event Properties'}</span>
              {data?.recentPropsPagination && (
                <span className="font-mono text-xs font-normal text-muted-foreground">
                  {data.recentPropsPagination.total}
                </span>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="flex-1 overflow-y-auto p-0 max-h-[380px]">
            <Table>
              <TableHeader className="sticky top-0 z-10 bg-card">
                <TableRow>
                  <TableHead>{uk ? 'Ключ' : 'Key'}</TableHead>
                  <TableHead>{uk ? 'Значення' : 'Value'}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {!data || data.recentProps.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={2} className="h-20 text-center text-xs text-muted-foreground">
                      {uk ? 'Властивостей ще немає' : 'No event properties yet'}
                    </TableCell>
                  </TableRow>
                ) : (
                  data.recentProps.map((p) => (
                    <TableRow key={p.id}>
                      <TableCell className="font-mono text-xs">{p.key}</TableCell>
                      <TableCell className="font-mono text-xs text-muted-foreground">
                        {p.value}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
          {data?.recentPropsPagination && data.recentPropsPagination.totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-border/60 px-4 py-2 text-xs text-muted-foreground">
              <span>
                {uk ? 'Стор.' : 'Page'} {data.recentPropsPagination.page} /{' '}
                {data.recentPropsPagination.totalPages}
              </span>
              <div className="flex items-center gap-1">
                <Button
                  size="icon-xs"
                  variant="outline"
                  disabled={propsPage <= 1}
                  onClick={() => setPropsPage((p) => Math.max(1, p - 1))}
                >
                  <ChevronLeft className="size-3.5" />
                </Button>
                <Button
                  size="icon-xs"
                  variant="outline"
                  disabled={propsPage >= data.recentPropsPagination.totalPages}
                  onClick={() =>
                    setPropsPage((p) =>
                      Math.min(data.recentPropsPagination?.totalPages ?? p, p + 1),
                    )
                  }
                >
                  <ChevronRight className="size-3.5" />
                </Button>
              </div>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
