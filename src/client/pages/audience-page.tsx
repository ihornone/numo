import { Users } from 'lucide-react';
import { useEffect, useState } from 'react';
import { MetricBarList } from '@/components/metric-bar-list';
import { PageHeader } from '@/components/page-header';
import {
  type ActiveFilters,
  apiFetch,
  type AudienceResponse,
  buildAnalyticsQuery,
  type DateRangeKey,
} from '@/lib/api';
import { usePreferences } from '@/lib/preferences';

interface AudiencePageProps {
  websiteId: string | 'all';
  range: DateRangeKey;
  filters: ActiveFilters;
  onToggleFilter: (key: keyof ActiveFilters, value: string) => void;
}

export function AudiencePage({ websiteId, range, filters, onToggleFilter }: AudiencePageProps) {
  const { lang } = usePreferences();
  const uk = lang === 'uk';
  const [data, setData] = useState<AudienceResponse | null>(null);

  useEffect(() => {
    const qs = buildAnalyticsQuery(websiteId, range, filters);
    apiFetch<AudienceResponse>(`/v1/analytics/audience?${qs}`).then(setData);
  }, [websiteId, range, filters]);

  const emptyText = uk ? 'Даних ще немає' : 'No data yet';

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <PageHeader
        title={uk ? 'Аудиторія та Гео' : 'Audience & Geo'}
        description={
          uk
            ? 'Розподіл відвідувачів за країнами, містами, пристроями, браузерами та ОС.'
            : 'Visitor breakdown by countries, cities, devices, browsers, and OS.'
        }
        icon={<Users className="size-5 text-primary" />}
      />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        <MetricBarList
          title={uk ? 'Країни' : 'Countries'}
          items={data?.countries || []}
          emptyText={emptyText}
          activeValue={filters.country}
          onSelect={(v) => onToggleFilter('country', v)}
        />
        <MetricBarList title={uk ? 'Міста' : 'Cities'} items={data?.cities || []} emptyText={emptyText} />
        <MetricBarList
          title={uk ? 'Пристрої' : 'Devices'}
          items={data?.devices || []}
          emptyText={emptyText}
          activeValue={filters.device}
          onSelect={(v) => onToggleFilter('device', v)}
        />
        <MetricBarList
          title={uk ? 'Браузери' : 'Browsers'}
          items={data?.browsers || []}
          emptyText={emptyText}
          activeValue={filters.browser}
          onSelect={(v) => onToggleFilter('browser', v)}
        />
        <MetricBarList
          title={uk ? 'Операційні системи' : 'Operating Systems'}
          items={data?.os || []}
          emptyText={emptyText}
          activeValue={filters.os}
          onSelect={(v) => onToggleFilter('os', v)}
        />
        <MetricBarList
          title={uk ? 'Мови' : 'Languages'}
          items={data?.languages || []}
          emptyText={emptyText}
        />
        <MetricBarList
          title={uk ? 'Екрани' : 'Screens'}
          items={data?.screens || []}
          emptyText={emptyText}
        />
      </div>
    </div>
  );
}
