import type { SVGProps } from 'react';

export type OwlMood = 'idle' | 'happy' | 'oops' | 'cheer' | 'thinking';

interface MascotOwlProps extends SVGProps<SVGSVGElement> {
  mood?: OwlMood;
  size?: number;
}

export function MascotOwl({ mood = 'idle', size = 84, className = '', ...props }: MascotOwlProps) {
  const isHappy = mood === 'happy' || mood === 'cheer';
  const isOops = mood === 'oops';
  const isThinking = mood === 'thinking';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 160 160"
      fill="none"
      aria-hidden="true"
      className={className}
      {...props}
    >
      {/* Ears */}
      <path d="M44 46 L34 22 L62 36 Z" fill="#329900" />
      <path d="M116 46 L126 22 L98 36 Z" fill="#329900" />

      {/* Wings */}
      <ellipse
        cx="32"
        cy={mood === 'cheer' ? '82' : '94'}
        rx="12"
        ry="25"
        transform={mood === 'cheer' ? 'rotate(36 32 82)' : 'rotate(14 32 94)'}
        fill="#4cb800"
      />
      <ellipse
        cx="128"
        cy={mood === 'cheer' ? '82' : '94'}
        rx="12"
        ry="25"
        transform={mood === 'cheer' ? 'rotate(-36 128 82)' : 'rotate(-14 128 94)'}
        fill="#4cb800"
      />

      {/* Body */}
      <ellipse cx="80" cy="92" rx="46" ry="48" fill="#6ee11d" />
      <ellipse cx="80" cy="108" rx="30" ry="27" fill="#ecfccb" />

      {/* Eyes background */}
      <circle cx="62" cy="68" r="19" fill="#ffffff" />
      <circle cx="98" cy="68" r="19" fill="#ffffff" />

      {/* Eye expressions */}
      {isHappy ? (
        <>
          <path d="M52 70 Q62 58 72 70" stroke="#1e293b" strokeWidth="4.5" strokeLinecap="round" fill="none" />
          <path d="M88 70 Q98 58 108 70" stroke="#1e293b" strokeWidth="4.5" strokeLinecap="round" fill="none" />
        </>
      ) : isOops ? (
        <>
          <circle cx="64" cy="70" r="8" fill="#1e293b" />
          <circle cx="96" cy="70" r="8" fill="#1e293b" />
          <circle cx="66" cy="67" r="3" fill="#ffffff" />
          <circle cx="98" cy="67" r="3" fill="#ffffff" />
          <path d="M49 52 L71 57" stroke="#166534" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M111 52 L89 57" stroke="#166534" strokeWidth="3.5" strokeLinecap="round" />
        </>
      ) : (
        <>
          <circle cx={isThinking ? '66' : '64'} cy={isThinking ? '65' : '68'} r="9" fill="#1e293b" />
          <circle cx={isThinking ? '102' : '96'} cy={isThinking ? '65' : '68'} r="9" fill="#1e293b" />
          <circle cx={isThinking ? '69' : '67'} cy={isThinking ? '61' : '64'} r="3.2" fill="#ffffff" />
          <circle cx={isThinking ? '105' : '99'} cy={isThinking ? '61' : '64'} r="3.2" fill="#ffffff" />
        </>
      )}

      {/* Cheeks */}
      {isHappy && (
        <>
          <ellipse cx="47" cy="82" rx="6" ry="3.5" fill="#fda4af" opacity="0.7" />
          <ellipse cx="113" cy="82" rx="6" ry="3.5" fill="#fda4af" opacity="0.7" />
        </>
      )}

      {/* Beak */}
      <path d="M73 79 Q80 75 87 79 L80 92 Z" fill="#fb923c" />

      {/* Feet */}
      <rect x="58" y="135" width="14" height="8" rx="4" fill="#fb923c" />
      <rect x="88" y="135" width="14" height="8" rx="4" fill="#fb923c" />

      {/* Cheer sparkles */}
      {mood === 'cheer' && (
        <>
          <circle cx="22" cy="38" r="4" fill="#facc15" />
          <circle cx="138" cy="40" r="4.5" fill="#38bdf8" />
          <circle cx="80" cy="18" r="3.5" fill="#facc15" />
        </>
      )}
    </svg>
  );
}
