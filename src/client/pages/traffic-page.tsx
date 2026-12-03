import { TrendingUp } from 'lucide-react';
import { useEffect, useState } from 'react';
import { MetricBarList } from '@/components/metric-bar-list';
import { PageHeader } from '@/components/page-header';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  type ActiveFilters,
  apiFetch,
  buildAnalyticsQuery,
  type DateRangeKey,
  type TrafficResponse,
} from '@/lib/api';
import { usePreferences } from '@/lib/preferences';

interface TrafficPageProps {
  websiteId: string | 'all';
  range: DateRangeKey;
  filters: ActiveFilters;
  onToggleFilter: (key: keyof ActiveFilters, value: string) => void;
}

export function TrafficPage({ websiteId, range, filters, onToggleFilter }: TrafficPageProps) {
  const { lang } = usePreferences();
  const uk = lang === 'uk';
  const [data, setData] = useState<TrafficResponse | null>(null);

  useEffect(() => {
    const qs = buildAnalyticsQuery(websiteId, range, filters);
    apiFetch<TrafficResponse>(`/v1/analytics/traffic?${qs}`).then(setData);
  }, [websiteId, range, filters]);

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <PageHeader
        title={uk ? 'Трафік та UTM' : 'Traffic & UTM'}
        description={
          uk
            ? 'Джерела переходів, топові сторінки та детальна розбивка за UTM-мітками.'
            : 'Referrers, top pages, and full UTM parameter breakdowns.'
        }
        icon={<TrendingUp className="size-5 text-primary" />}
      />

      <Tabs defaultValue="utm" className="flex flex-col gap-4">
        <TabsList className="w-fit">
          <TabsTrigger value="utm" className="text-xs">
            {uk ? 'UTM Кампанії' : 'UTM Campaigns'}
          </TabsTrigger>
          <TabsTrigger value="pages" className="text-xs">
            {uk ? 'Сторінки та Реферери' : 'Pages & Referrers'}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="utm" className="mt-0 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          <MetricBarList
            title="UTM Source"
            items={data?.utmSources || []}
            emptyText={uk ? 'Немає даних utm_source' : 'No utm_source recorded'}
            activeValue={filters.utmSource}
            onSelect={(v) => onToggleFilter('utmSource', v)}
          />
          <MetricBarList
            title="UTM Medium"
            items={data?.utmMediums || []}
            emptyText={uk ? 'Немає даних utm_medium' : 'No utm_medium recorded'}
            activeValue={filters.utmMedium}
            onSelect={(v) => onToggleFilter('utmMedium', v)}
          />
          <MetricBarList
            title="UTM Campaign"
            items={data?.utmCampaigns || []}
            emptyText={uk ? 'Немає даних utm_campaign' : 'No utm_campaign recorded'}
            activeValue={filters.utmCampaign}
            onSelect={(v) => onToggleFilter('utmCampaign', v)}
          />
          <MetricBarList
            title="UTM Term"
            items={data?.utmTerms || []}
            emptyText={uk ? 'Немає даних utm_term' : 'No utm_term recorded'}
          />
          <MetricBarList
            title="UTM Content"
            items={data?.utmContents || []}
            emptyText={uk ? 'Немає даних utm_content' : 'No utm_content recorded'}
          />
        </TabsContent>

        <TabsContent value="pages" className="mt-0 grid grid-cols-1 gap-4 md:grid-cols-2">
          <MetricBarList
            title={uk ? 'Топ сторінок' : 'Top Pages'}
            items={data?.pages || []}
            emptyText={uk ? 'Даних ще немає' : 'No data yet'}
            activeValue={filters.urlPath}
            onSelect={(v) => onToggleFilter('urlPath', v)}
          />
          <MetricBarList
            title={uk ? 'Джерела (Referrers)' : 'Referrers'}
            items={data?.referrers || []}
            emptyText={uk ? 'Даних ще немає' : 'No data yet'}
            activeValue={filters.referrerDomain}
            onSelect={(v) => onToggleFilter('referrerDomain', v)}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
