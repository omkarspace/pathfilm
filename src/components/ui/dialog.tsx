'use client';

import * as React from 'react';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface DialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  maxWidthClass?: string;
  dismissable?: boolean;
}

export function Dialog({
  open,
  onOpenChange,
  title,
  description,
  children,
  footer,
  maxWidthClass = 'max-w-md',
  dismissable = true,
}: DialogProps) {
  if (!open) return null;

  return (
    <div
      onClick={() => {
        if (dismissable) onOpenChange(false);
      }}
      className="fixed inset-0 z-[80] bg-black/40 dark:bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
        className={cn(
          'animate-dialog-in bg-card border border-border shadow-2xl w-full max-h-[88vh] rounded-xl flex flex-col overflow-hidden text-foreground',
          maxWidthClass
        )}
      >
        <div className="px-5 py-4 border-b border-border flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h2 className="text-[15px] font-semibold tracking-[-0.02em]">
              {title}
            </h2>
            {description ? (
              <p className="text-[12px] text-muted-foreground mt-0.5 leading-relaxed">
                {description}
              </p>
            ) : null}
          </div>
          {dismissable ? (
            <button
              type="button"
              aria-label="Close dialog"
              onClick={() => onOpenChange(false)}
              className="h-7 w-7 rounded-md flex items-center justify-center text-muted-foreground hover:bg-black/[0.05] dark:hover:bg-white/[0.08] hover:text-foreground transition-colors flex-shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <X className="w-4 h-4" />
            </button>
          ) : null}
        </div>

        <div className="p-5 overflow-y-auto flex-1">{children}</div>

        {footer ? (
          <div className="px-5 py-3.5 border-t border-border bg-black/[0.02] dark:bg-white/[0.02] flex items-center justify-between gap-3">
            {footer}
          </div>
        ) : null}
      </div>
    </div>
  );
}
