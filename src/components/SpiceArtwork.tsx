import { useState } from 'react';
import type { FlavorConfig, SpiceIconKey } from '../content/flavorsData';

/** Minimal gold line-art spice icons inspired by wire-diagram/Gemini.png */
export function IngredientIcon({ icon }: { icon: SpiceIconKey }) {
  const stroke = '#D4AF37';
  const common = {
    fill: 'none',
    stroke,
    strokeWidth: 1.5,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
  };

  switch (icon) {
    case 'cinnamon':
      return (
        <svg viewBox="0 0 40 40" aria-hidden="true">
          <path d="M11 28 L25 10 C27 8 30 10 29 12 L15 30 C13 32 10 30 11 28Z" {...common} />
          <path d="M16 31 L30 14 C31 12 34 14 33 16 L19 32" {...common} />
          <circle cx="27" cy="11" r="1.4" fill={stroke} />
          <circle cx="13" cy="29" r="1.3" fill={stroke} />
        </svg>
      );
    case 'star-anise':
      return (
        <svg viewBox="0 0 40 40" aria-hidden="true">
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
            <path
              key={deg}
              d="M20 20 C17 14 18 8 20 6 C22 8 23 14 20 20Z"
              transform={`rotate(${deg} 20 20)`}
              {...common}
            />
          ))}
          <circle cx="20" cy="20" r="2.2" fill={stroke} />
        </svg>
      );
    case 'cloves':
      return (
        <svg viewBox="0 0 40 40" aria-hidden="true">
          <path d="M14 29 L22 14" {...common} />
          <circle cx="23.5" cy="12" r="2.6" {...common} />
          <path d="M27 29 L19 16" {...common} />
          <circle cx="17.5" cy="13.5" r="2.3" {...common} />
        </svg>
      );
    case 'peppercorns':
    case 'black-seeds':
    case 'coriander-seeds':
      return (
        <svg viewBox="0 0 40 40" aria-hidden="true">
          {[
            [14, 16, 3.1],
            [24, 14, 2.8],
            [20, 21, 3.3],
            [13, 25, 2.6],
            [27, 25, 2.9],
            [20, 29, 2.2],
          ].map(([cx, cy, r], i) => (
            <g key={i}>
              <circle cx={cx} cy={cy} r={r} {...common} />
              <circle cx={cx - 0.8} cy={cy - 0.8} r="0.6" fill={stroke} />
            </g>
          ))}
        </svg>
      );
    case 'turmeric-root':
    case 'rhizome':
      return (
        <svg viewBox="0 0 40 40" aria-hidden="true">
          <path d="M9 26 C11 19 17 16 24 14 C28 13 31 15 30 19 C28 23 23 24 20 26 C17 28 11 31 9 26Z" {...common} />
          <path d="M15 21 L17 26 M20 18 L22 23 M25 16 L26 20" {...common} />
        </svg>
      );
    case 'powder-mist':
    case 'crimson-dust':
    case 'golden-grind':
    case 'botanical-mist':
      return (
        <svg viewBox="0 0 40 40" aria-hidden="true">
          <path d="M9 28 Q20 10 31 28 Z" {...common} />
          <circle cx="15" cy="14" r="1" fill={stroke} />
          <circle cx="20" cy="10" r="1.2" fill={stroke} />
          <circle cx="25" cy="15" r="0.9" fill={stroke} />
          <circle cx="12" cy="19" r="0.9" fill={stroke} />
          <circle cx="28" cy="19" r="1" fill={stroke} />
        </svg>
      );
    case 'red-chilli':
    case 'dried-pod':
      return (
        <svg viewBox="0 0 40 40" aria-hidden="true">
          <path d="M12 15 C14 23 21 30 31 29 C26 24 22 18 18 12 C16 11 13 12 12 15Z" {...common} />
          <path d="M14 12 C13 9 11 8 9 9" {...common} />
        </svg>
      );
    case 'chilli-flakes':
      return (
        <svg viewBox="0 0 40 40" aria-hidden="true">
          <path d="M12 18 L18 14 L19 20 Z" {...common} />
          <path d="M23 13 L29 17 L24 21 Z" {...common} />
          <path d="M15 27 L21 23 L24 29 Z" {...common} />
          <circle cx="28" cy="26" r="1.2" fill={stroke} />
          <circle cx="12" cy="24" r="1.1" fill={stroke} />
        </svg>
      );
    case 'cilantro':
    case 'green-husk':
      return (
        <svg viewBox="0 0 40 40" aria-hidden="true">
          <path d="M20 31 V18" {...common} />
          <path d="M20 20 C14 20 10 15 12 10 C17 10 21 14 20 20Z" {...common} />
          <path d="M20 22 C26 22 30 17 28 12 C23 12 19 16 20 22Z" {...common} />
        </svg>
      );
    case 'citrus':
      return (
        <svg viewBox="0 0 40 40" aria-hidden="true">
          <circle cx="20" cy="20" r="10" {...common} />
          <circle cx="20" cy="20" r="2" fill={stroke} />
          <path d="M20 10 V30 M10 20 H30 M13 13 L27 27 M27 13 L13 27" {...common} />
        </svg>
      );
    case 'cardamom-pod':
      return (
        <svg viewBox="0 0 40 40" aria-hidden="true">
          <path d="M13 27 C10 20 14 12 22 10 C27 14 26 22 19 27 C17 28 14 28 13 27Z" {...common} />
          <path d="M15 25 C17 20 20 15 22 11" {...common} />
          <path d="M22 29 C26 28 29 24 29 19 C25 20 22 24 22 29Z" {...common} />
        </svg>
      );
    case 'nutmeg':
      return (
        <svg viewBox="0 0 40 40" aria-hidden="true">
          <ellipse cx="20" cy="20" rx="9" ry="12" transform="rotate(-18 20 20)" {...common} />
          <path d="M14 15 Q20 20 26 24 M13 22 Q19 18 25 14" {...common} />
        </svg>
      );
    case 'curcumin':
    default:
      return (
        <svg viewBox="0 0 40 40" aria-hidden="true">
          <path d="M20 8 L29 14 V26 L20 32 L11 26 V14 Z" {...common} />
          <circle cx="20" cy="20" r="4" {...common} />
        </svg>
      );
  }
}

/** Graceful pouch image with fallback luxury forest-green MASALIQ stand-up pouch card. */
export function FlavorPouchMedia({
  flavor,
  className,
}: {
  flavor: FlavorConfig;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (!failed) {
    return (
      <img
        src={flavor.pouchImage}
        alt={`MASALIQ ${flavor.name} pouch`}
        className={className}
        loading="eager"
        decoding="async"
        draggable={false}
        onError={() => setFailed(true)}
      />
    );
  }

  return (
    <div
      className={`pouch-fallback ${className ?? ''}`}
      style={{ '--flavor-glow': flavor.glowColor, '--flavor-accent': flavor.accentColor } as React.CSSProperties}
      role="img"
      aria-label={`MASALIQ ${flavor.name} pouch preview`}
    >
      <div className="pouch-fallback__seal" aria-hidden="true" />
      <div className="pouch-fallback__body">
        <svg className="pouch-fallback__leaf" viewBox="0 0 48 28" aria-hidden="true">
          <path
            d="M24 2c4 7 6 12 0 21-6-9-4-14 0-21zm-11 9c6 2 10 6 11 12-7-1-11-5-11-12zm22 0c0 7-4 11-11 12 1-6 5-10 11-12z"
            fill="#D4AF37"
          />
          <path d="M7 25h34" stroke="#D4AF37" strokeWidth="1.4" strokeLinecap="round" opacity="0.7" />
        </svg>
        <span className="pouch-fallback__brand">MASALIQ</span>
        <span className="pouch-fallback__name">{flavor.name}</span>
        <span className="pouch-fallback__badge">{flavor.packBadge}</span>
        <div className="pouch-fallback__bowl" aria-hidden="true">
          <div className="pouch-fallback__mound" />
          <div className="pouch-fallback__rim" />
        </div>
      </div>
    </div>
  );
}

/** Borderless free-floating spice cutout; falls back to SVG line art only if missing. */
export function IngredientMedia({
  src,
  label,
  icon,
}: {
  src: string;
  label: string;
  icon: SpiceIconKey;
}) {
  const [failed, setFailed] = useState(false);

  if (!failed) {
    return (
      <img
        src={src}
        alt={label}
        className="ingredient-cutout"
        loading="lazy"
        decoding="async"
        draggable={false}
        onError={() => setFailed(true)}
      />
    );
  }

  return (
    <span className="ingredient-fallback" aria-hidden="true">
      <IngredientIcon icon={icon} />
    </span>
  );
}
