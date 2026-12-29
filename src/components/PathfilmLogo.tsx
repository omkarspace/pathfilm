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
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={cn('shrink-0', className)}
    >
      <path
        d="M 14 49.3 V 16 A 10 10 0 0 1 24 6 H 50 A 5 5 0 0 1 55 11 V 31 A 5 5 0 0 1 50 36 H 21 C 21 27.5 26 24.5 33.5 24.5 C 40.5 24.5 43.5 21 46 15.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle
        cx="14"
        cy="53.5"
        r="4.2"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.6"
      />
      <circle cx="46" cy="15.5" r="4.2" fill="#F95633" />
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
          <span className="font-bold">Path</span>
          <span className="font-light">film</span>
        </span>
      )}
    </span>
  );
}

export default PathfilmLogo;
