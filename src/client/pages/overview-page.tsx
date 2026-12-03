import { Activity, Clock, Eye, TrendingDown, TrendingUp, Users } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Area, AreaChart, CartesianGrid, XAxis } from 'recharts';
import { MetricBarList } from '@/components/metric-bar-list';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  type ChartConfig,
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart';
import { Skeleton } from '@/components/ui/skeleton';
import {
  type ActiveFilters,
  apiFetch,
  type AudienceResponse,
  buildAnalyticsQuery,
  type DateRangeKey,
  formatDuration,
  type OverviewResponse,
  type TrafficResponse,
} from '@/lib/api';
import { usePreferences } from '@/lib/preferences';

const chartConfig = {
  pageviews: { label: 'Pageviews', color: 'var(--chart-1)' },
  visitors: { label: 'Visitors', color: 'var(--chart-2)' },
} satisfies ChartConfig;

interface OverviewPageProps {
  websiteId: string | 'all';
  range: DateRangeKey;
  onRangeChange: (r: DateRangeKey) => void;
  filters: ActiveFilters;
  onToggleFilter: (key: keyof ActiveFilters, value: string) => void;
}

function DeltaBadge({ delta, positiveGood = true }: { delta: number; positiveGood?: boolean }) {
  const isUp = delta >= 0;
  const isGood = positiveGood ? isUp : !isUp;
  return (
    <Badge
      variant="outline"
      className={
        isGood
          ? 'flex items-center gap-1 rounded-md border-emerald-500/20 bg-emerald-500/10 text-[11px] font-medium text-emerald-500 dark:text-emerald-400'
          : 'flex items-center gap-1 rounded-md border-rose-500/20 bg-rose-500/10 text-[11px] font-medium text-rose-500 dark:text-rose-400'
      }
    >
      {isUp ? <TrendingUp className="size-3" /> : <TrendingDown className="size-3" />}
      {isUp ? `+${delta}%` : `${delta}%`}
    </Badge>
  );
}

export function OverviewPage({
  websiteId,
  range,
  onRangeChange,
  filters,
  onToggleFilter,
}: OverviewPageProps) {
  const { t } = usePreferences();
  const [overview, setOverview] = useState<OverviewResponse | null>(null);
  const [traffic, setTraffic] = useState<TrafficResponse | null>(null);
  const [audience, setAudience] = useState<AudienceResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    const qs = buildAnalyticsQuery(websiteId, range, filters);
    Promise.all([
      apiFetch<OverviewResponse>(`/v1/analytics/overview?${qs}`),
      apiFetch<TrafficResponse>(`/v1/analytics/traffic?${qs}`),
      apiFetch<AudienceResponse>(`/v1/analytics/audience?${qs}`),
    ])
      .then(([ov, tr, au]) => {
        if (cancelled) return;
        setOverview(ov);
        setTraffic(tr);
        setAudience(au);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [websiteId, range, filters]);

  const kpis = overview?.kpis;

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      {/* 4 KPI cards matching Paymock SectionCards */}
      <div className="grid grid-cols-1 gap-4 @xl/main:grid-cols-2 @5xl/main:grid-cols-4">
        <Card className="@container/card relative overflow-hidden border-border/60 bg-card shadow-xs">
          <CardHeader className="relative pb-2">
            <CardDescription className="text-xs font-medium">{t.totalPageviews}</CardDescription>
            <CardTitle className="@[250px]/card:text-3xl mt-1 text-2xl font-bold tracking-tight tabular-nums text-foreground">
              {loading || !kpis ? <Skeleton className="h-8 w-24" /> : kpis.pageviews.toLocaleString()}
            </CardTitle>
            <div className="absolute right-4 top-4">
              {kpis ? <DeltaBadge delta={kpis.deltas.pageviews} /> : <Skeleton className="h-5 w-14" />}
            </div>
          </CardHeader>
          <CardFooter className="flex-col items-start gap-1 pt-1 text-xs">
            <div className="line-clamp-1 flex items-center gap-1.5 font-medium text-foreground">
              {t.pageviewsSub}
              <Eye className="size-3.5 text-muted-foreground" />
            </div>
            <div className="text-[11px] text-muted-foreground">{t.trafficTrendSub}</div>
          </CardFooter>
        </Card>

        <Card className="@container/card relative overflow-hidden border-border/60 bg-card shadow-xs">
          <CardHeader className="relative pb-2">
            <CardDescription className="text-xs font-medium">{t.uniqueVisitors}</CardDescription>
            <CardTitle className="@[250px]/card:text-3xl mt-1 text-2xl font-bold tracking-tight tabular-nums text-foreground">
              {loading || !kpis ? <Skeleton className="h-8 w-24" /> : kpis.visitors.toLocaleString()}
            </CardTitle>
            <div className="absolute right-4 top-4">
              {kpis ? <DeltaBadge delta={kpis.deltas.visitors} /> : <Skeleton className="h-5 w-14" />}
            </div>
          </CardHeader>
          <CardFooter className="flex-col items-start gap-1 pt-1 text-xs">
            <div className="line-clamp-1 flex items-center gap-1.5 font-medium text-foreground">
              {kpis ? `${kpis.visits.toLocaleString()} ${t.visitsSuffix}` : t.uniqueVisitors}
              <Users className="size-3.5 text-muted-foreground" />
            </div>
            <div className="text-[11px] text-muted-foreground">{t.trafficTrendSub}</div>
          </CardFooter>
        </Card>

        <Card className="@container/card relative overflow-hidden border-border/60 bg-card shadow-xs">
          <CardHeader className="relative pb-2">
            <CardDescription className="text-xs font-medium">{t.bounceRate}</CardDescription>
            <CardTitle className="@[250px]/card:text-3xl mt-1 text-2xl font-bold tracking-tight tabular-nums text-foreground">
              {loading || !kpis ? <Skeleton className="h-8 w-20" /> : `${kpis.bounceRate}%`}
            </CardTitle>
            <div className="absolute right-4 top-4">
              {kpis ? (
                <DeltaBadge delta={kpis.deltas.bounceRate} positiveGood={false} />
              ) : (
                <Skeleton className="h-5 w-14" />
              )}
            </div>
          </CardHeader>
          <CardFooter className="flex-col items-start gap-1 pt-1 text-xs">
            <div className="line-clamp-1 flex items-center gap-1.5 font-medium text-foreground">
              {t.singlePageVisits}
              <Activity className="size-3.5 text-muted-foreground" />
            </div>
            <div className="text-[11px] text-muted-foreground">{t.trafficTrendSub}</div>
          </CardFooter>
        </Card>

        <Card className="@container/card relative overflow-hidden border-border/60 bg-card shadow-xs">
          <CardHeader className="relative pb-2">
            <CardDescription className="text-xs font-medium">{t.avgDuration}</CardDescription>
            <CardTitle className="@[250px]/card:text-3xl mt-1 text-2xl font-bold tracking-tight tabular-nums text-foreground">
              {loading || !kpis ? (
                <Skeleton className="h-8 w-20" />
              ) : (
                formatDuration(kpis.avgDurationSec)
              )}
            </CardTitle>
            <div className="absolute right-4 top-4">
              {kpis ? (
                <DeltaBadge delta={kpis.deltas.avgDurationSec} />
              ) : (
                <Skeleton className="h-5 w-14" />
              )}
            </div>
          </CardHeader>
          <CardFooter className="flex-col items-start gap-1 pt-1 text-xs">
            <div className="line-clamp-1 flex items-center gap-1.5 font-medium text-foreground">
              {t.avgTimeSub}
              <Clock className="size-3.5 text-muted-foreground" />
            </div>
            <div className="text-[11px] text-muted-foreground">{t.trafficTrendSub}</div>
          </CardFooter>
        </Card>
      </div>

      {/* Main Area Chart matching Paymock ChartAreaInteractive */}
      <Card className="border-border/60 bg-card shadow-xs">
        <CardHeader className="flex flex-col gap-2 border-b border-border/60 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="text-sm font-semibold">{t.trafficTrend}</CardTitle>
            <CardDescription className="text-xs">{t.trafficTrendSub}</CardDescription>
          </div>
          <div className="flex items-center rounded-lg border border-border/80 bg-background p-0.5">
            {(['90d', '30d', '7d', '24h'] as DateRangeKey[]).map((key) => (
              <Button
                key={key}
                size="xs"
                variant={range === key ? 'secondary' : 'ghost'}
                onClick={() => onRangeChange(key)}
                className="text-xs"
              >
                {key === '90d'
                  ? t.range90d
                  : key === '30d'
                    ? t.range30d
                    : key === '7d'
                      ? t.range7d
                      : t.range24h}
              </Button>
            ))}
          </div>
        </CardHeader>
        <CardContent className="p-4">
          {!overview || overview.series.length === 0 ? (
            <div className="flex h-[240px] items-center justify-center text-xs text-muted-foreground">
              {loading ? t.loadingChart : t.noTraffic}
            </div>
          ) : (
            <ChartContainer config={chartConfig} className="h-[240px] w-full">
              <AreaChart data={overview.series}>
                <defs>
                  <linearGradient id="fillPageviews" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--color-pageviews)" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="var(--color-pageviews)" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="fillVisitors" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--color-visitors)" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="var(--color-visitors)" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} strokeDasharray="3 3" />
                <XAxis
                  dataKey="date"
                  tickLine={false}
                  axisLine={false}
                  tickMargin={8}
                  minTickGap={28}
                />
                <ChartTooltip cursor={false} content={<ChartTooltipContent indicator="dot" />} />
                <Area
                  dataKey="visitors"
                  type="monotone"
                  fill="url(#fillVisitors)"
                  stroke="var(--color-visitors)"
                  strokeWidth={1.75}
                />
                <Area
                  dataKey="pageviews"
                  type="monotone"
                  fill="url(#fillPageviews)"
                  stroke="var(--color-pageviews)"
                  strokeWidth={2}
                />
                <ChartLegend content={<ChartLegendContent />} />
              </AreaChart>
            </ChartContainer>
          )}
        </CardContent>
      </Card>

      {/* Bottom Breakdown Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <MetricBarList
          title={t.topPages}
          items={traffic?.pages.slice(0, 8) || []}
          activeValue={filters.urlPath}
          onSelect={(v) => onToggleFilter('urlPath', v)}
        />
        <MetricBarList
          title={t.referrers}
          items={traffic?.referrers.slice(0, 8) || []}
          activeValue={filters.referrerDomain}
          onSelect={(v) => onToggleFilter('referrerDomain', v)}
        />
        <MetricBarList
          title={t.utmCampaigns}
          items={traffic?.utmCampaigns.slice(0, 8) || []}
          emptyText={t.noUtm}
          activeValue={filters.utmCampaign}
          onSelect={(v) => onToggleFilter('utmCampaign', v)}
        />
        <MetricBarList
          title={t.countries}
          items={audience?.countries.slice(0, 8) || []}
          activeValue={filters.country}
          onSelect={(v) => onToggleFilter('country', v)}
        />
      </div>
    </div>
  );
}
