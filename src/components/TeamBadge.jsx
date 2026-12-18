import { resolveTeamColor } from './teamColors'

const SIZES = {
  xs: { wrap: 'gap-1.5 text-xs', chip: 'size-5 text-[10px] rounded-full' },
  sm: { wrap: 'gap-2 text-sm', chip: 'size-6 text-xs rounded-full' },
  md: { wrap: 'gap-2 text-base', chip: 'size-7 text-xs rounded-full' },
  lg: { wrap: 'gap-2.5 text-lg', chip: 'size-8 text-sm rounded-full' },
  projector: { wrap: 'gap-3 text-2xl', chip: 'size-10 text-base rounded-full' },
}

// Authentic UNO Team Badge pill (matching the crisp dark pill with solid colored letter circle from original Uno Tracker).
export default function TeamBadge({
  color,
  colorIndex,
  name,
  size = 'sm',
  pill = false,
  onLight = false,
  className = '',
}) {
  const c = color != null || colorIndex != null ? resolveTeamColor(color ?? colorIndex) : null
  const s = SIZES[size] ?? SIZES.sm

  return (
    <span
      className={`inline-flex max-w-full items-center font-bold leading-tight ${s.wrap} ${
        pill
          ? 'rounded-full border-2 border-white/85 bg-uno-black py-0.5 pl-1 pr-3 text-white'
          : onLight ? 'text-uno-black' : 'text-white'
      } ${className}`}
    >
      {c && (
        <span
          aria-hidden="true"
          className={`inline-grid shrink-0 place-items-center font-display font-extrabold ${s.chip} ${c.bg} ${c.text}`}
        >
          {c.letter}
        </span>
      )}
      <span className="truncate">{name}</span>
    </span>
  )
}
