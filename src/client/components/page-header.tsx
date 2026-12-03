import type * as React from 'react';
import { cn } from '@/lib/utils';

export interface PageHeaderProps {
  title: string;
  description?: string;
  icon?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
}

export function PageHeader({ title, description, icon, children, className }: PageHeaderProps) {
  return (
    <div className={cn('flex flex-col justify-between gap-4 sm:flex-row sm:items-center', className)}>
      <div className="min-w-0 flex-1">
        <h1 className="flex items-center gap-2 text-xl font-bold tracking-tight text-foreground">
          {icon}
          <span className="truncate">{title}</span>
        </h1>
        {description && <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>}
      </div>
      {children && <div className="flex shrink-0 items-center gap-2">{children}</div>}
    </div>
  );
}
