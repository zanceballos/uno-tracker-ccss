import { resolveTeamColor } from '../teamColors'

const CHIP_SIZES = {
  xs: {
    wrap: 'gap-1.5 text-xs',
    card: 'h-[22px] w-[16px] rounded-[4px] p-[1.5px] border',
    inner: 'rounded-[2.5px]',
    letter: 'text-[9px]',
    pill: 'py-0.5 pl-1 pr-2.5',
  },
  sm: {
    wrap: 'gap-2 text-sm',
    card: 'h-[26px] w-[19px] rounded-[5px] p-[2px] border',
    inner: 'rounded-[3px]',
    letter: 'text-[10px]',
    pill: 'py-0.5 pl-1.5 pr-3',
  },
  md: {
    wrap: 'gap-2 text-base',
    card: 'h-[30px] w-[22px] rounded-[6px] p-[2px] border-[1.5px]',
    inner: 'rounded-[3.5px]',
    letter: 'text-[11px]',
    pill: 'py-1 pl-1.5 pr-3.5',
  },
  lg: {
    wrap: 'gap-2.5 text-lg',
    card: 'h-[34px] w-[25px] rounded-[6px] p-[2px] border-[1.5px]',
    inner: 'rounded-[4px]',
    letter: 'text-xs',
    pill: 'py-1 pl-2 pr-4',
  },
  projector: {
    wrap: 'gap-3 text-2xl',
    card: 'h-[42px] w-[30px] rounded-[7px] p-[2.5px] border-2',
    inner: 'rounded-[4px]',
    letter: 'text-sm',
    pill: 'py-1.5 pl-2 pr-4',
  },
}

/**
 * Mini vertical 5:7 UNO playing card chip (`<TeamCardChip>`) replacing generic circular color dots.
 * Features a crisp outer border, thick matte white frame, tiny tilted `-18deg` white inner oval,
 * and bold team color initial paired cleanly with the team's custom name.
 */
export default function TeamCardChip({
  team = null,
  color = null,
  colorIndex = null,
  name = null,
  size = 'sm',
  pill = false,
  surface = 'dark', // 'dark' | 'paper'
  showColorLabel = false,
  className = '',
}) {
  const c =
    team != null
      ? resolveTeamColor(team)
      : color != null || colorIndex != null
        ? resolveTeamColor(color ?? colorIndex)
        : null
  const label = name ?? team?.name ?? c?.name ?? ''
  const s = CHIP_SIZES[size] ?? CHIP_SIZES.sm
  const isLightFace = c?.token === 'yellow' || c?.token === 'silver' || c?.token === 'teal'
  const isPaper = surface === 'paper'

  const pillClasses = pill
    ? isPaper
      ? `rounded-xl border border-[#18181B] bg-[#FFFFFF] text-[#18181B] shadow-[2px_2px_0_0_#18181B] ${s.pill}`
      : `rounded-xl border border-white/80 bg-uno-black text-white shadow-[2px_2px_0_0_rgba(255,255,255,0.18)] ${s.pill}`
    : isPaper
      ? 'text-[#18181B]'
      : 'text-white'

  return (
    <span
      className={`inline-flex max-w-full items-center font-display font-extrabold leading-tight ${s.wrap} ${pillClasses} ${className}`}
    >
      {c && (
        <span
          aria-hidden="true"
          className={`relative inline-flex shrink-0 border-[#18181B] bg-white ${s.card}`}
          style={{ boxShadow: '1.5px 1.5px 0 0 #18181B' }}
        >
          <span
            className={`relative flex h-full w-full items-center justify-center overflow-hidden ${s.inner}`}
            style={{ backgroundColor: c.hex }}
          >
            {/* Subtle tilted white UNO oval inside mini card */}
            <span
              className="pointer-events-none absolute inset-[14%] -rotate-[18deg] rounded-[50%] border border-white/75"
              style={{
                backgroundColor: isLightFace ? 'rgba(255,255,255,0.45)' : 'rgba(255,255,255,0.2)',
              }}
            />
            <span
              className={`relative z-10 font-card leading-none ${s.letter}`}
              style={{
                color: isLightFace ? '#18181B' : '#FFFFFF',
                textShadow: isLightFace ? 'none' : '1px 1px 0 #18181B',
              }}
            >
              {c.letter}
            </span>
          </span>
        </span>
      )}
      {label && <span className="truncate">{label}</span>}
      {showColorLabel && c && (
        <span className={`font-mono text-[10px] font-bold uppercase tracking-[0.08em] ${isPaper ? 'text-[#52525B]' : 'text-ink-muted'}`}>
          {c.name}
        </span>
      )}
    </span>
  )
}
