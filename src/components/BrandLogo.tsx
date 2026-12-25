import { useId } from 'react';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export function BrandLogo({ size = 'md', className = '' }: BrandLogoProps) {
  const uid = useId().replace(/:/g, '');
  const leftId = `kvali-foot-l-${uid}`;
  const rightId = `kvali-foot-r-${uid}`;

  const iconCls =
    size === 'lg' ? 'w-11 h-11' : size === 'sm' ? 'w-6 h-6' : 'w-7 h-7';
  const textCls =
    size === 'lg'
      ? 'text-3xl sm:text-4xl font-bold tracking-tight'
      : size === 'sm'
      ? 'text-sm font-bold tracking-tight'
      : 'text-base sm:text-lg font-bold tracking-tight';

  return (
    <span className={`inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 ${className}`}>
      <svg viewBox="0 0 36 36" className={`${iconCls} shrink-0`} aria-hidden="true">
        <defs>
          <linearGradient id={leftId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#3B82F6" />
            <stop offset="100%" stopColor="#06B6D4" />
          </linearGradient>
          <linearGradient id={rightId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#6366F1" />
            <stop offset="100%" stopColor="#A855F7" />
          </linearGradient>
        </defs>
        <g transform="translate(10.5 22.5) rotate(-10)" fill={`url(#${leftId})`}>
          <path d="M 0 -4.8 C 2.4 -4.8, 3.6 -3.0, 3.4 -0.8 C 3.2 0.8, 1.3 1.4, 1.4 3.2 C 1.5 4.8, 2.6 5.6, 2.3 7.2 C 2.0 8.5, 0.9 9.2, -0.2 9.2 C -1.5 9.2, -2.5 8.3, -2.7 6.8 C -2.9 5.0, -2.8 3.2, -3.2 1.2 C -3.6 -1.0, -3.4 -3.6, -1.6 -4.5 C -1.0 -4.8, -0.4 -4.8, 0 -4.8 Z" />
          <ellipse cx="2.2" cy="-6.8" rx="1.25" ry="1.5" />
          <ellipse cx="0.1" cy="-7.4" rx="0.95" ry="1.25" />
          <ellipse cx="-1.7" cy="-6.9" rx="0.82" ry="1.1" />
          <ellipse cx="-3.2" cy="-5.8" rx="0.72" ry="0.95" />
          <ellipse cx="-4.2" cy="-4.3" rx="0.62" ry="0.8" />
        </g>
        <g transform="translate(24.5 13.5) rotate(8) scale(-1 1)" fill={`url(#${rightId})`}>
          <path d="M 0 -4.8 C 2.4 -4.8, 3.6 -3.0, 3.4 -0.8 C 3.2 0.8, 1.3 1.4, 1.4 3.2 C 1.5 4.8, 2.6 5.6, 2.3 7.2 C 2.0 8.5, 0.9 9.2, -0.2 9.2 C -1.5 9.2, -2.5 8.3, -2.7 6.8 C -2.9 5.0, -2.8 3.2, -3.2 1.2 C -3.6 -1.0, -3.4 -3.6, -1.6 -4.5 C -1.0 -4.8, -0.4 -4.8, 0 -4.8 Z" />
          <ellipse cx="2.2" cy="-6.8" rx="1.25" ry="1.5" />
          <ellipse cx="0.1" cy="-7.4" rx="0.95" ry="1.25" />
          <ellipse cx="-1.7" cy="-6.9" rx="0.82" ry="1.1" />
          <ellipse cx="-3.2" cy="-5.8" rx="0.72" ry="0.95" />
          <ellipse cx="-4.2" cy="-4.3" rx="0.62" ry="0.8" />
        </g>
      </svg>
      <span className={textCls}>
        <span className="text-slate-900 dark:text-white">Kvali</span>
        <span className="text-cyan-500">...</span>
        <span className="text-slate-900 dark:text-white">Graph</span>
      </span>
    </span>
  );
}
