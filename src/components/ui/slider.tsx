'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';

export interface SliderProps {
  id?: string;
  min: number;
  max: number;
  step?: number;
  value: number;
  onValueChange: (val: number) => void;
  onPointerDown?: () => void;
  className?: string;
  'aria-label'?: string;
}

export function Slider({
  id,
  min,
  max,
  step = 1,
  value,
  onValueChange,
  onPointerDown,
  className,
  'aria-label': ariaLabel,
}: SliderProps) {
  const pct = max > min ? ((value - min) / (max - min)) * 100 : 0;

  return (
    <input
      id={id}
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      aria-label={ariaLabel}
      onPointerDown={onPointerDown}
      onChange={(e) => onValueChange(parseFloat(e.target.value))}
      style={{
        background: `linear-gradient(to right, var(--slider-fill) ${pct}%, var(--slider-track) ${pct}%)`,
      }}
      className={cn('ui-slider', className)}
    />
  );
}
