import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { BreakdownItem } from '@/lib/api';
import { cn } from '@/lib/utils';

interface MetricBarListProps {
  title: string;
  items: BreakdownItem[];
  emptyText?: string;
  activeValue?: string;
  onSelect?: (value: string) => void;
}

export function MetricBarList({
  title,
  items,
  emptyText = 'No data yet',
  activeValue,
  onSelect,
}: MetricBarListProps) {
  const max = items.reduce((acc, item) => Math.max(acc, item.count), 0) || 1;

  return (
    <Card className="border-border/60 bg-card shadow-xs">
      <CardHeader className="border-b border-border/60 px-4 py-3">
        <CardTitle className="text-sm font-semibold">{title}</CardTitle>
      </CardHeader>
      <CardContent className="max-h-[340px] overflow-y-auto p-2.5">
        {items.length === 0 ? (
          <div className="py-6 text-center text-xs text-muted-foreground">{emptyText}</div>
        ) : (
          <div className="space-y-1.5">
            {items.map((item) => {
              const pct = Math.max(4, Math.round((item.count / max) * 100));
              const isSelected = activeValue === item.value;
              return (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => onSelect?.(item.value)}
                  disabled={!onSelect}
                  className={cn(
                    'relative flex w-full items-center justify-between gap-3 overflow-hidden rounded-md bg-muted/30 px-3 py-1.5 text-left text-xs transition-colors',
                    onSelect && 'hover:bg-accent/50 cursor-pointer',
                    isSelected && 'ring-1 ring-primary',
                  )}
                >
                  <span
                    className="pointer-events-none absolute inset-y-0 left-0 rounded-md bg-primary/10 transition-all"
                    style={{ width: `${pct}%` }}
                  />
                  <span className="relative z-10 min-w-0 truncate font-medium text-foreground">
                    {item.value}
                  </span>
                  <span className="relative z-10 shrink-0 font-mono tabular-nums text-muted-foreground">
                    {item.count.toLocaleString()}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
