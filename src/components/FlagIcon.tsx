import type { LanguageCode } from '../types/course';

interface FlagIconProps {
  code: LanguageCode;
  size?: number;
  className?: string;
}

export function FlagIcon({ code, size = 24, className = '' }: FlagIconProps) {
  const height = Math.round(size * 0.72);
  if (code === 'es') {
    return (
      <svg
        width={size}
        height={height}
        viewBox="0 0 28 20"
        className={`inline-block shrink-0 rounded-[4px] shadow-xs ring-1 ring-black/10 ${className}`}
        aria-hidden="true"
      >
        <rect width="28" height="20" fill="#dc2626" />
        <rect y="5" width="28" height="10" fill="#facc15" />
        <rect x="6" y="7.5" width="3.5" height="5" rx="1" fill="#b91c1c" />
      </svg>
    );
  }

  if (code === 'de') {
    return (
      <svg
        width={size}
        height={height}
        viewBox="0 0 28 20"
        className={`inline-block shrink-0 rounded-[4px] shadow-xs ring-1 ring-black/10 ${className}`}
        aria-hidden="true"
      >
        <rect width="28" height="6.7" y="0" fill="#1e293b" />
        <rect width="28" height="6.7" y="6.65" fill="#dc2626" />
        <rect width="28" height="6.7" y="13.3" fill="#facc15" />
      </svg>
    );
  }

  // English (GB clean stylized flag)
  return (
    <svg
      width={size}
      height={height}
      viewBox="0 0 28 20"
      className={`inline-block shrink-0 rounded-[4px] shadow-xs ring-1 ring-black/10 ${className}`}
      aria-hidden="true"
    >
      <rect width="28" height="20" fill="#1d4ed8" />
      <path d="M0 0 L28 20 M28 0 L0 20" stroke="#ffffff" strokeWidth="3.8" />
      <path d="M0 0 L28 20 M28 0 L0 20" stroke="#dc2626" strokeWidth="1.8" />
      <rect x="11" width="6" height="20" fill="#ffffff" />
      <rect y="7" width="28" height="6" fill="#ffffff" />
      <rect x="12.2" width="3.6" height="20" fill="#dc2626" />
      <rect y="8.2" width="28" height="3.6" fill="#dc2626" />
    </svg>
  );
}
