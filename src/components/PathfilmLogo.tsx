import { useId } from 'react';
import { cn } from '@/lib/utils';

interface PathfilmLogoProps {
  variant?: 'full' | 'mark';
  size?: number;
  className?: string;
}

export function PathfilmMark({
  size = 28,
  className = '',
}: {
  size?: number;
  className?: string;
}) {
  const gradientId = useId();

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={cn('shrink-0', className)}
    >
      <defs>
        <linearGradient
          id={gradientId}
          x1="19"
          y1="40"
          x2="45"
          y2="24"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#FB923C" />
          <stop offset="100%" stopColor="#FF5A36" />
        </linearGradient>
      </defs>

      {/* Film sprockets */}
      <g fill="currentColor" fillOpacity="0.32">
        <rect x="14" y="9" width="6" height="2.75" rx="1.375" />
        <rect x="24" y="9" width="6" height="2.75" rx="1.375" />
        <rect x="34" y="9" width="6" height="2.75" rx="1.375" />
        <rect x="44" y="9" width="6" height="2.75" rx="1.375" />

        <rect x="14" y="52.25" width="6" height="2.75" rx="1.375" />
        <rect x="24" y="52.25" width="6" height="2.75" rx="1.375" />
        <rect x="34" y="52.25" width="6" height="2.75" rx="1.375" />
        <rect x="44" y="52.25" width="6" height="2.75" rx="1.375" />
      </g>

      {/* Cinema frame */}
      <rect
        x="11"
        y="16"
        width="42"
        height="32"
        rx="4.5"
        stroke="currentColor"
        strokeWidth="2.5"
      />

      {/* Great-circle flight arc */}
      <path
        d="M 19 40 Q 28 21 45 24"
        stroke="currentColor"
        strokeOpacity="0.25"
        strokeWidth="1.4"
        strokeDasharray="2 2.5"
        strokeLinecap="round"
      />

      {/* Route curve */}
      <path
        d="M 19 40 C 32 40 32 24 45 24"
        stroke={`url(#${gradientId})`}
        strokeWidth="3"
        strokeLinecap="round"
      />

      {/* Origin & Destination */}
      <circle cx="19" cy="40" r="2.75" fill="#FB923C" />
      <circle cx="45" cy="24" r="5.75" fill="#FF5A36" fillOpacity="0.22" />
      <circle cx="45" cy="24" r="3" fill="#FF5A36" />
    </svg>
  );
}

export function PathfilmLogo({
  variant = 'full',
  size = 28,
  className = '',
}: PathfilmLogoProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-2 select-none text-foreground',
        className
      )}
    >
      <PathfilmMark size={size} />

      {variant === 'full' && (
        <span className="text-[1.125rem] leading-none tracking-[-0.03em] text-current">
          <span className="font-semibold">Path</span>
          <span className="font-normal opacity-70">film</span>
        </span>
      )}
    </span>
  );
}

export default PathfilmLogo;
