import { useId } from 'react';

export interface SpedGrowLogoProps {
  className?: string;
}

export interface SavingsSproutSvgProps {
  balance: number;
  startingBalance: number;
  isComplete: boolean;
  pulseKey?: number;
  className?: string;
}

export interface CelebrationEmblemSvgProps {
  className?: string;
}

export interface SmilingCoinSvgProps {
  className?: string;
}

const ARTWORK_STYLES = `
.sg-art-logo {
  width: 156px;
  max-width: 100%;
  height: auto;
  display: block;
}

.sg-art-sprout {
  width: 144px;
  max-width: 100%;
  height: auto;
  display: block;
}

.sg-art-emblem {
  width: 108px;
  max-width: 100%;
  height: auto;
  display: block;
}

.sg-art-coin {
  width: 32px;
  max-width: 100%;
  height: auto;
  display: block;
  flex-shrink: 0;
}

@media (prefers-reduced-motion: no-preference) {
  .sg-art-draw {
    stroke-dasharray: 1;
    stroke-dashoffset: 1;
    animation: sg-art-stroke-draw 0.85s var(--ease-ios, cubic-bezier(0.22, 1, 0.36, 1)) forwards;
  }

  .sg-art-draw-delay-1 {
    animation-delay: 0.12s;
  }

  .sg-art-draw-delay-2 {
    animation-delay: 0.24s;
  }

  .sg-art-draw-delay-3 {
    animation-delay: 0.36s;
  }

  .sg-art-sprout-group {
    transition: transform 0.55s var(--ease-spring, cubic-bezier(0.34, 1.56, 0.64, 1));
  }

  .sg-art-ray {
    stroke-dasharray: 1;
    stroke-dashoffset: 1;
    opacity: 0;
    animation:
      sg-art-stroke-draw 0.55s var(--ease-out-expo, cubic-bezier(0.16, 1, 0.3, 1)) 0.1s forwards,
      sg-art-ray-fade 0.55s ease 0.1s forwards;
  }

  .sg-art-sheen-sweep {
    animation: sg-art-sheen-slide 3.2s ease-in-out 0.4s 1 forwards;
  }
}

@media (prefers-reduced-motion: reduce) {
  .sg-art-draw,
  .sg-art-ray {
    stroke-dasharray: none;
    stroke-dashoffset: 0;
    opacity: 1;
    animation: none;
  }

  .sg-art-sprout-group,
  .sg-art-sheen-sweep {
    transition: none;
    animation: none;
  }
}

html.calm-mode .sg-art-draw,
html.calm-mode .sg-art-ray {
  stroke-dasharray: none;
  stroke-dashoffset: 0;
  opacity: 1;
  animation: none;
}

html.calm-mode .sg-art-sprout-group,
html.calm-mode .sg-art-sheen-sweep {
  transition: none;
  animation: none;
}

@keyframes sg-art-stroke-draw {
  to {
    stroke-dashoffset: 0;
  }
}

@keyframes sg-art-ray-fade {
  to {
    opacity: 1;
  }
}

@keyframes sg-art-sheen-slide {
  0% {
    transform: translateX(-34px);
    opacity: 0;
  }
  35% {
    opacity: 0.55;
  }
  100% {
    transform: translateX(34px);
    opacity: 0;
  }
}
`;

export function SpedGrowLogo({ className }: SpedGrowLogoProps) {
  const classes = className ? `sg-art-logo ${className}` : 'sg-art-logo';

  return (
    <svg
      className={classes}
      viewBox="0 0 185 50"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <style>{ARTWORK_STYLES}</style>
      <circle
        cx="24"
        cy="28"
        r="16"
        fill="#F5B731"
        stroke="#133C2B"
        strokeWidth="2.6"
      />
      <circle cx="19" cy="25" r="1.9" fill="#133C2B" />
      <circle cx="29" cy="25" r="1.9" fill="#133C2B" />
      <path
        d="M18 31C20.5 34.5 27.5 34.5 30 31"
        stroke="#133C2B"
        strokeWidth="2.4"
        strokeLinecap="round"
        pathLength={1}
        className="sg-art-draw"
      />
      <path
        d="M24 12C24 12 22 4 14 5C14 12 20 13 24 12Z"
        fill="#2D7D58"
        stroke="#133C2B"
        strokeWidth="2"
        strokeLinejoin="round"
        pathLength={1}
        className="sg-art-draw sg-art-draw-delay-1"
      />
      <path
        d="M24 12C24 12 27 3 35 6C34 13 27 14 24 12Z"
        fill="#2D7D58"
        stroke="#133C2B"
        strokeWidth="2"
        strokeLinejoin="round"
        pathLength={1}
        className="sg-art-draw sg-art-draw-delay-2"
      />
      <text
        x="50"
        y="35"
        fontFamily="var(--font-display, 'Fredoka', system-ui, sans-serif)"
        fontWeight="700"
        fontSize="27"
        fill="var(--sg-forest, #133C2B)"
      >
        SpedGrow
      </text>
    </svg>
  );
}

export function SavingsSproutSvg({
  balance,
  startingBalance,
  isComplete,
  pulseKey = 0,
  className,
}: SavingsSproutSvgProps) {
  const uid = useId().replace(/:/g, '');
  const coinGradId = `sg-coin-grad-${uid}`;
  const coinClipId = `sg-coin-clip-${uid}`;
  const sheenGradId = `sg-sheen-grad-${uid}`;

  const targetGain = Math.max(25, startingBalance * 0.25);
  const rawProgress = isComplete
    ? 1
    : Math.max(0, Math.min(1, (balance - startingBalance) / targetGain));
  const sproutScale = Number((0.7 + rawProgress * 0.34).toFixed(3));
  const showSparkles = isComplete || balance > startingBalance || pulseKey > 0;
  const classes = className ? `sg-art-sprout ${className}` : 'sg-art-sprout';

  return (
    <svg
      className={classes}
      viewBox="0 -6 144 162"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <style>{ARTWORK_STYLES}</style>
      <defs>
        <linearGradient id={coinGradId} x1="52" y1="8" x2="92" y2="48" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFD25A" />
          <stop offset="55%" stopColor="#F5B731" />
          <stop offset="100%" stopColor="#E5A620" />
        </linearGradient>
        <linearGradient id={sheenGradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
          <stop offset="50%" stopColor="#FFFFFF" stopOpacity="0.65" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
        <clipPath id={coinClipId}>
          <circle cx="72" cy="28" r="18.5" />
        </clipPath>
      </defs>

      {/* Terracotta Pot */}
      <path
        d="M44 114h56l-6 30H50l-6-30Z"
        fill="#E85D4A"
        stroke="#133C2B"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <rect
        x="38"
        y="104"
        width="68"
        height="12"
        rx="4"
        fill="#E85D4A"
        stroke="#133C2B"
        strokeWidth="3"
      />
      <path
        d="M52 123h40"
        stroke="#133C2B"
        strokeWidth="2"
        strokeLinecap="round"
        strokeOpacity="0.28"
      />

      {/* Growing Sprout */}
      <g
        className="sg-art-sprout-group"
        style={{
          transformOrigin: '72px 104px',
          transform: `scale(${sproutScale})`,
        }}
      >
        <path
          d="M72 104V48"
          stroke="#133C2B"
          strokeWidth="6"
          strokeLinecap="round"
          pathLength={1}
          className="sg-art-draw"
        />
        <path
          d="M72 78C72 78 44 76 41 56C60 56 69 68 72 78Z"
          fill="#2D7D58"
          stroke="#133C2B"
          strokeWidth="2.6"
          strokeLinejoin="round"
          pathLength={1}
          className="sg-art-draw sg-art-draw-delay-1"
        />
        <path
          d="M72 64C72 64 100 62 103 42C84 42 75 54 72 64Z"
          fill="#2D7D58"
          stroke="#133C2B"
          strokeWidth="2.6"
          strokeLinejoin="round"
          pathLength={1}
          className="sg-art-draw sg-art-draw-delay-2"
        />

        {/* Smiling Gold Coin Bloom */}
        <circle
          cx="72"
          cy="28"
          r="20"
          fill={`url(#${coinGradId})`}
          stroke="#133C2B"
          strokeWidth="3"
        />
        <circle
          cx="72"
          cy="28"
          r="15.5"
          stroke="#133C2B"
          strokeWidth="1.2"
          strokeOpacity="0.18"
        />
        <g clipPath={`url(#${coinClipId})`}>
          <rect
            key={`sheen-${pulseKey}`}
            x="56"
            y="6"
            width="14"
            height="44"
            transform="rotate(18 72 28)"
            fill={`url(#${sheenGradId})`}
            className="sg-art-sheen-sweep"
          />
        </g>
        <circle cx="66" cy="25" r="2.2" fill="#133C2B" />
        <circle cx="78" cy="25" r="2.2" fill="#133C2B" />
        <circle cx="61.5" cy="29.5" r="2.1" fill="#E85D4A" fillOpacity="0.45" />
        <circle cx="82.5" cy="29.5" r="2.1" fill="#E85D4A" fillOpacity="0.45" />
        <path
          d="M64 32C67 36 77 36 80 32"
          stroke="#133C2B"
          strokeWidth="2.6"
          strokeLinecap="round"
        />

        {/* Celebratory Sparkle Rays */}
        {showSparkles && (
          <g key={`rays-${pulseKey}-${isComplete ? 'done' : 'grow'}`}>
            <path
              d="M72 3V-3"
              stroke="#F5B731"
              strokeWidth="2.8"
              strokeLinecap="round"
              pathLength={1}
              className="sg-art-ray"
            />
            <path
              d="M50 11L45 6"
              stroke="#2D7D58"
              strokeWidth="2.6"
              strokeLinecap="round"
              pathLength={1}
              className="sg-art-ray"
            />
            <path
              d="M94 11L99 6"
              stroke="#2D7D58"
              strokeWidth="2.6"
              strokeLinecap="round"
              pathLength={1}
              className="sg-art-ray"
            />
            <path
              d="M44 26H38"
              stroke="#F5B731"
              strokeWidth="2.6"
              strokeLinecap="round"
              pathLength={1}
              className="sg-art-ray"
            />
            <path
              d="M100 26H106"
              stroke="#F5B731"
              strokeWidth="2.6"
              strokeLinecap="round"
              pathLength={1}
              className="sg-art-ray"
            />
            {isComplete && (
              <>
                <circle cx="38" cy="14" r="2.2" fill="#F5B731" />
                <circle cx="106" cy="14" r="2.2" fill="#F5B731" />
              </>
            )}
          </g>
        )}
      </g>
    </svg>
  );
}

export function CelebrationEmblemSvg({ className }: CelebrationEmblemSvgProps) {
  const uid = useId().replace(/:/g, '');
  const cupGradId = `sg-cup-grad-${uid}`;
  const classes = className ? `sg-art-emblem ${className}` : 'sg-art-emblem';

  return (
    <svg
      className={classes}
      viewBox="0 0 120 120"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <style>{ARTWORK_STYLES}</style>
      <defs>
        <linearGradient id={cupGradId} x1="36" y1="36" x2="84" y2="86" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFD25A" />
          <stop offset="55%" stopColor="#F5B731" />
          <stop offset="100%" stopColor="#E5A620" />
        </linearGradient>
      </defs>

      {/* Soft Mint Medallion Backdrop */}
      <circle
        cx="60"
        cy="60"
        r="52"
        fill="#E8F5EE"
        stroke="#D6E4DC"
        strokeWidth="2.5"
      />

      {/* Sprouting Leaves Above Trophy */}
      <path
        d="M60 44V28"
        stroke="#133C2B"
        strokeWidth="4"
        strokeLinecap="round"
        pathLength={1}
        className="sg-art-draw"
      />
      <path
        d="M60 36C60 36 42 34 40 20C53 20 58 28 60 36Z"
        fill="#2D7D58"
        stroke="#133C2B"
        strokeWidth="2.4"
        strokeLinejoin="round"
        pathLength={1}
        className="sg-art-draw sg-art-draw-delay-1"
      />
      <path
        d="M60 32C60 32 78 30 80 16C67 16 62 24 60 32Z"
        fill="#2D7D58"
        stroke="#133C2B"
        strokeWidth="2.4"
        strokeLinejoin="round"
        pathLength={1}
        className="sg-art-draw sg-art-draw-delay-2"
      />

      {/* Trophy Handles */}
      <path
        d="M39 48H31C27.5 48 25 51 25 54.5C25 60 29.5 64 35 64H41"
        stroke="#133C2B"
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        pathLength={1}
        className="sg-art-draw sg-art-draw-delay-1"
      />
      <path
        d="M81 48H89C92.5 48 95 51 95 54.5C95 60 90.5 64 85 64H79"
        stroke="#133C2B"
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        pathLength={1}
        className="sg-art-draw sg-art-draw-delay-1"
      />

      {/* Trophy Cup */}
      <path
        d="M39 44H81V58C81 70 71.5 79 60 79C48.5 79 39 70 39 58V44Z"
        fill={`url(#${cupGradId})`}
        stroke="#133C2B"
        strokeWidth="3"
        strokeLinejoin="round"
        pathLength={1}
        className="sg-art-draw"
      />

      {/* Smiling Coin Face on Trophy */}
      <circle cx="53.5" cy="56" r="2.2" fill="#133C2B" />
      <circle cx="66.5" cy="56" r="2.2" fill="#133C2B" />
      <path
        d="M52 63C55 67 65 67 68 63"
        stroke="#133C2B"
        strokeWidth="2.5"
        strokeLinecap="round"
        pathLength={1}
        className="sg-art-draw sg-art-draw-delay-2"
      />

      {/* Pedestal & Terracotta Ribbon Base */}
      <path
        d="M60 79V90"
        stroke="#133C2B"
        strokeWidth="5"
        strokeLinecap="round"
        pathLength={1}
        className="sg-art-draw sg-art-draw-delay-2"
      />
      <rect
        x="42"
        y="89"
        width="36"
        height="11"
        rx="4"
        fill="#E85D4A"
        stroke="#133C2B"
        strokeWidth="2.8"
      />

      {/* Sparkle Accents */}
      <path
        d="M27 32L31 36M93 32L89 36M60 12V7"
        stroke="#F5B731"
        strokeWidth="2.6"
        strokeLinecap="round"
        pathLength={1}
        className="sg-art-draw sg-art-draw-delay-3"
      />
    </svg>
  );
}

export function SmilingCoinSvg({ className }: SmilingCoinSvgProps) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      aria-hidden="true"
      focusable="false"
      className={className ? `sg-art-coin ${className}` : 'sg-art-coin'}
    >
      <style>{ARTWORK_STYLES}</style>
      <circle
        cx="18"
        cy="18"
        r="15"
        fill="#F5B731"
        stroke="#133C2B"
        strokeWidth="2.6"
      />
      <circle cx="13.5" cy="16" r="1.7" fill="#133C2B" />
      <circle cx="22.5" cy="16" r="1.7" fill="#133C2B" />
      <path
        d="M12.5 21.5c2.2 3 8.8 3 11 0"
        stroke="#133C2B"
        strokeWidth="2.3"
        strokeLinecap="round"
      />
    </svg>
  );
}
