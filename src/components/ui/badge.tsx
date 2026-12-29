'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'secondary' | 'outline' | 'success';
}

export function Badge({
  className,
  variant = 'secondary',
  ...props
}: BadgeProps) {
  const styles = {
    default: 'bg-foreground text-background',
    secondary: 'bg-black/[0.05] text-foreground dark:bg-white/[0.08]',
    outline: 'bg-card text-muted-foreground border border-border',
    success:
      'bg-emerald-500/12 text-emerald-700 border border-emerald-500/20 dark:text-emerald-300',
  };
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-[11px] font-mono font-medium tabular-nums',
        styles[variant],
        className
      )}
      {...props}
    />
  );
}
