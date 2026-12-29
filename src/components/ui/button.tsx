'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';

type ButtonVariant =
  | 'default'
  | 'secondary'
  | 'outline'
  | 'ghost'
  | 'destructive';
type ButtonSize = 'default' | 'sm' | 'lg' | 'icon' | 'icon-sm';

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

const variantClasses: Record<ButtonVariant, string> = {
  default:
    'bg-foreground text-background hover:opacity-90 border border-transparent',
  secondary:
    'bg-black/[0.06] text-foreground hover:bg-black/[0.1] dark:bg-white/[0.09] dark:hover:bg-white/[0.14]',
  outline:
    'bg-card text-foreground border border-border hover:border-foreground/25 hover:bg-black/[0.02] dark:hover:bg-white/[0.04]',
  ghost:
    'bg-transparent text-muted-foreground hover:bg-black/[0.05] hover:text-foreground dark:hover:bg-white/[0.07]',
  destructive:
    'bg-red-500/10 text-red-700 border border-red-500/20 hover:bg-red-500/18 dark:text-red-300 dark:border-red-500/25',
};

const sizeClasses: Record<ButtonSize, string> = {
  default: 'h-9 px-4 text-[13px] rounded-lg',
  sm: 'h-8 px-3 text-[12px] rounded-md',
  lg: 'h-11 px-5 text-[14px] rounded-lg',
  icon: 'h-8 w-8 rounded-md',
  'icon-sm': 'h-7 w-7 rounded-md',
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    { className, variant = 'default', size = 'default', type = 'button', ...props },
    ref
  ) => {
    return (
      <button
        ref={ref}
        type={type}
        className={cn(
          'inline-flex items-center justify-center gap-1.5 font-medium whitespace-nowrap select-none cursor-pointer transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-40',
          variantClasses[variant],
          sizeClasses[size],
          className
        )}
        {...props}
      />
    );
  }
);
Button.displayName = 'Button';
