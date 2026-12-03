import { Check, Copy, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { PageHeader } from '@/components/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { usePreferences } from '@/lib/preferences';

export function McpPage() {
  const { lang } = usePreferences();
  const uk = lang === 'uk';
  const [copied, setCopied] = useState(false);
  const mcpUrl = `${window.location.origin}/mcp`;

  const tools = [
    {
      name: 'list_websites',
      desc: uk ? 'Список усіх сайтів з ID та доменами' : 'List all tracked websites with IDs and domains',
    },
    {
      name: 'get_overview',
      desc: uk
        ? 'KPI (перегляди, відвідувачі, bounce rate, час на сайті)'
        : 'KPI overview (pageviews, visitors, bounce rate, duration)',
    },
    {
      name: 'get_realtime',
      desc: uk
        ? 'Активні відвідувачі за 5 хв та стрічка подій'
        : 'Active visitors in the last 5 minutes and live events',
    },
    {
      name: 'get_traffic_and_utm',
      desc: uk
        ? 'Топ сторінок, реферерів та розбивка UTM-кампаній'
        : 'Top pages, referrers, and UTM campaign breakdowns',
    },
    {
      name: 'get_events',
      desc: uk ? 'Кастомні події та конверсії цілей' : 'Custom events and goal conversions',
    },
  ];

  const configSnippet = JSON.stringify(
    {
      mcpServers: {
        numo: {
          url: mcpUrl,
          headers: {
            Authorization: 'Bearer YOUR_NUMO_API_KEY',
          },
        },
      },
    },
    null,
    2,
  );

  const copyConfig = () => {
    navigator.clipboard.writeText(configSnippet);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <PageHeader
        title={uk ? 'MCP Сервер' : 'MCP Server'}
        description={
          uk
            ? 'Підключайте Claude, Cursor, Windsurf або Antigravity напряму до вашої аналітики.'
            : 'Connect Claude, Cursor, Windsurf, or Antigravity directly to your analytics.'
        }
        icon={<Sparkles className="size-5 text-primary" />}
      >
        <Badge variant="secondary" className="font-mono text-xs">
          POST {mcpUrl}
        </Badge>
      </PageHeader>

      <Card className="border-border/60 bg-card">
        <CardContent className="space-y-3 p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              {uk ? 'Конфігурація клієнта (JSON)' : 'Client Config (JSON)'}
            </span>
            <Button size="xs" variant="outline" onClick={copyConfig}>
              {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
              {copied ? (uk ? 'Скопійовано' : 'Copied') : uk ? 'Копіювати JSON' : 'Copy JSON'}
            </Button>
          </div>
          <pre className="overflow-x-auto rounded-lg border border-border/60 bg-background p-3 font-mono text-xs">
            {configSnippet}
          </pre>
        </CardContent>
      </Card>

      <Card className="border-border/60 bg-card overflow-hidden">
        <CardHeader className="border-b border-border/60 p-4">
          <CardTitle className="text-sm font-medium">
            {uk ? 'Доступні MCP інструменти' : 'Available MCP Tools'}
          </CardTitle>
        </CardHeader>
        <CardContent className="divide-y divide-border/60 p-0">
          {tools.map((t) => (
            <div key={t.name} className="flex items-center justify-between px-4 py-3 text-xs">
              <span className="font-mono font-medium">{t.name}</span>
              <span className="text-muted-foreground">{t.desc}</span>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
