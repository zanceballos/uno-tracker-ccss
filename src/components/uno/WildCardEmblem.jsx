import { useId } from 'react'

/**
 * Crisp, flat 4-quadrant Red/Yellow/Green/Blue tilted UNO Wild Card oval emblem.
 * Signals UNO immediately on neutral moments (New Session, DEAL, Road to Final, Champion)
 * without relying on neon glows or blurry gradients.
 */
export default function WildCardEmblem({
  label = null,
  className = 'size-12',
  strokeWidth = 2.4,
}) {
  const clipId = useId()

  return (
    <svg
      viewBox="0 0 80 80"
      className={className}
      fill="none"
      aria-hidden={label ? undefined : 'true'}
      role={label ? 'img' : undefined}
      aria-label={label || undefined}
    >
      <defs>
        <clipPath id={clipId}>
          <ellipse cx="40" cy="40" rx="26" ry="34" transform="rotate(24 40 40)" />
        </clipPath>
      </defs>

      {/* Outer crisp white ring */}
      <ellipse
        cx="40"
        cy="40"
        rx="29"
        ry="37"
        transform="rotate(24 40 40)"
        fill="#FFFFFF"
        stroke="#18181B"
        strokeWidth={strokeWidth}
      />

      {/* 4 Flat Matte UNO Quadrants clipped to tilted oval */}
      <g clipPath={`url(#${clipId})`}>
        <rect x="0" y="0" width="40" height="40" fill="#D93025" />
        <rect x="40" y="0" width="40" height="40" fill="#1D4ED8" />
        <rect x="0" y="40" width="40" height="40" fill="#F5C400" />
        <rect x="40" y="40" width="40" height="40" fill="#15803D" />
        {/* Crisp interior divider hairlines */}
        <line x1="40" y1="0" x2="40" y2="80" stroke="#18181B" strokeWidth="1.6" />
        <line x1="0" y1="40" x2="80" y2="40" stroke="#18181B" strokeWidth="1.6" />
      </g>

      {/* Crisp inner ink rim */}
      <ellipse
        cx="40"
        cy="40"
        rx="26"
        ry="34"
        transform="rotate(24 40 40)"
        fill="none"
        stroke="#18181B"
        strokeWidth={strokeWidth * 0.85}
      />
    </svg>
  )
}
