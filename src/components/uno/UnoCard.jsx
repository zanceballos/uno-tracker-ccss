import { resolveTeamColor } from '../teamColors'
import WildCardEmblem from './WildCardEmblem'

const MATTE_FACES = {
  red: { bg: '#D93025', ink: '#FFFFFF', ovalInk: '#D93025', ovalBg: '#FFFFFF' },
  yellow: { bg: '#F5C400', ink: '#18181B', ovalInk: '#18181B', ovalBg: '#FFFFFF' },
  green: { bg: '#15803D', ink: '#FFFFFF', ovalInk: '#15803D', ovalBg: '#FFFFFF' },
  blue: { bg: '#1D4ED8', ink: '#FFFFFF', ovalInk: '#1D4ED8', ovalBg: '#FFFFFF' },
  orange: { bg: '#EA580C', ink: '#FFFFFF', ovalInk: '#EA580C', ovalBg: '#FFFFFF' },
  purple: { bg: '#7C3AED', ink: '#FFFFFF', ovalInk: '#7C3AED', ovalBg: '#FFFFFF' },
  pink: { bg: '#DB2777', ink: '#FFFFFF', ovalInk: '#DB2777', ovalBg: '#FFFFFF' },
  teal: { bg: '#0D9488', ink: '#FFFFFF', ovalInk: '#0D9488', ovalBg: '#FFFFFF' },
  silver: { bg: '#B8BFCC', ink: '#18181B', ovalInk: '#18181B', ovalBg: '#FFFFFF' },
  wild: { bg: '#141413', ink: '#FFFFFF', ovalInk: '#18181B', ovalBg: '#FFFFFF' },
  charcoal: { bg: '#141413', ink: '#FAF8F2', ovalInk: '#D93025', ovalBg: '#D93025' },
  paper: { bg: '#FAF8F2', ink: '#18181B', ovalInk: '#18181B', ovalBg: '#FFFFFF' },
}

const SIZE_CLASSES = {
  xs: {
    card: 'w-12 rounded-lg p-[3px] border-[1.5px]',
    inner: 'rounded-[5px] p-1',
    corner: 'text-[9px]',
    center: 'text-base',
    sub: 'text-[8px]',
    shadow: '2px 2px 0 0 #18181B',
  },
  sm: {
    card: 'w-24 rounded-xl p-[4px] border-[1.5px]',
    inner: 'rounded-[8px] p-1.5',
    corner: 'text-xs',
    center: 'text-2xl',
    sub: 'text-[9px]',
    shadow: '3px 3px 0 0 #18181B',
  },
  md: {
    card: 'w-36 rounded-2xl p-[6px] border-2',
    inner: 'rounded-[11px] p-2.5',
    corner: 'text-sm',
    center: 'text-4xl',
    sub: 'text-[10px]',
    shadow: '5px 5px 0 0 #18181B',
  },
  lg: {
    card: 'w-44 sm:w-48 rounded-[22px] p-[8px] border-2',
    inner: 'rounded-[15px] p-3',
    corner: 'text-base sm:text-lg',
    center: 'text-5xl sm:text-6xl',
    sub: 'text-[11px]',
    shadow: '6px 6px 0 0 #18181B',
  },
  xl: {
    card: 'w-52 sm:w-60 rounded-[26px] p-[10px] border-2',
    inner: 'rounded-[17px] p-3.5',
    corner: 'text-xl sm:text-2xl',
    center: 'text-6xl sm:text-7xl',
    sub: 'text-xs',
    shadow: '8px 8px 0 0 #18181B',
  },
}

function resolveFace(color, hex) {
  if (color && MATTE_FACES[color]) return MATTE_FACES[color]
  if (color && typeof color === 'object') {
    const resolved = resolveTeamColor(color)
    return MATTE_FACES[resolved.token] ?? {
      bg: resolved.hex,
      ink: resolved.token === 'yellow' || resolved.token === 'silver' ? '#18181B' : '#FFFFFF',
      ovalInk: resolved.hex,
      ovalBg: '#FFFFFF',
    }
  }
  if (hex) {
    return { bg: hex, ink: '#FFFFFF', ovalInk: hex, ovalBg: '#FFFFFF' }
  }
  return MATTE_FACES.red
}

/**
 * Authentic Vertical 5:7 Matte Editorial UNO Playing Card (`<UnoCard>`).
 *
 * Anatomy:
 *   - True 5:7 vertical playing-card proportions (`aspect-[5/7]`)
 *   - Crisp outer `#18181B` border + thick matte inner `#FFFFFF` frame
 *   - Solid matte UNO color face (Red / Yellow / Green / Blue / Wild / Charcoal / Paper)
 *   - Tilted `-18deg` white inner oval (or 4-quadrant WildCardEmblem when `color="wild"`)
 *   - Matching top-left + inverted bottom-right corner indices (`03`, `GF`, `★`, `W`, `3`, etc.)
 */
export default function UnoCard({
  color = 'red',
  hex = null,
  corner = '7',
  center = null,
  caption = null,
  size = 'md',
  faceDown = false,
  muted = false,
  className = '',
  style = {},
  children = null,
}) {
  const s = SIZE_CLASSES[size] ?? SIZE_CLASSES.md
  const face = faceDown ? MATTE_FACES.charcoal : resolveFace(color, hex)
  const isWild = !faceDown && color === 'wild'
  const displayCenter = center ?? corner

  return (
    <div
      style={{
        boxShadow: muted ? '3px 3px 0 0 rgba(24,24,27,0.5)' : s.shadow,
        ...style,
      }}
      className={`relative aspect-[5/7] shrink-0 border-[#18181B] bg-[#FFFFFF] select-none ${s.card} ${
        muted ? 'opacity-85' : ''
      } ${className}`}
    >
      {/* Colored matte card face inside the thick white card frame */}
      <div
        style={{ backgroundColor: face.bg, color: face.ink }}
        className={`relative flex h-full w-full flex-col justify-between overflow-hidden border border-[#18181B]/20 ${s.inner}`}
      >
        {/* Top-left corner index */}
        <span
          className={`relative z-10 self-start font-card leading-none tracking-tight ${s.corner}`}
          style={{
            textShadow:
              face.ink === '#FFFFFF'
                ? '1.5px 1.5px 0 #18181B'
                : '1px 1px 0 rgba(255,255,255,0.65)',
          }}
        >
          {faceDown ? '★' : corner}
        </span>

        {/* Center tilted oval (-18deg) or Wild 4-quadrant emblem */}
        <div className="relative z-10 my-auto flex flex-col items-center justify-center">
          {faceDown ? (
            <div className="flex aspect-[3/4] w-[82%] -rotate-[18deg] flex-col items-center justify-center rounded-[50%] border-2 border-[#FFFFFF] bg-[#D93025] shadow-[2px_2px_0_0_#18181B]">
              <span
                className="rotate-[18deg] font-card text-xl tracking-tight text-[#F5C400] sm:text-2xl"
                style={{ textShadow: '2px 2px 0 #18181B' }}
              >
                UNO
              </span>
              {caption && (
                <span className="mt-0.5 rotate-[18deg] font-mono text-[9px] font-extrabold uppercase tracking-[0.14em] text-white">
                  {caption}
                </span>
              )}
            </div>
          ) : isWild ? (
            <div className="relative flex flex-col items-center justify-center">
              <WildCardEmblem
                className={
                  size === 'xl'
                    ? 'size-36 sm:size-40'
                    : size === 'lg'
                      ? 'size-28 sm:size-32'
                      : size === 'md'
                        ? 'size-24'
                        : size === 'sm'
                          ? 'size-14'
                          : 'size-8'
                }
              />
              {displayCenter && displayCenter !== 'W' && (
                <span
                  className={`pointer-events-none absolute -rotate-[12deg] rounded-lg border-2 border-[#18181B] bg-[#FAF8F2] px-2.5 py-0.5 font-card uppercase leading-none text-[#18181B] shadow-[3px_3px_0_0_#18181B] ${
                    size === 'xl'
                      ? 'text-2xl sm:text-3xl'
                      : size === 'lg'
                        ? 'text-xl sm:text-2xl'
                        : 'text-base'
                  }`}
                >
                  {displayCenter}
                </span>
              )}
              {caption && (
                <span className={`mt-1.5 font-mono font-extrabold uppercase tracking-[0.12em] text-[#FAF8F2] ${s.sub}`}>
                  {caption}
                </span>
              )}
            </div>
          ) : children ? (
            <div className="flex w-full flex-col items-center justify-center px-1 text-center">
              {children}
            </div>
          ) : (
            <div
              className="flex aspect-[3/4] w-[82%] -rotate-[18deg] flex-col items-center justify-center rounded-[50%] border-2 border-[#18181B] px-2 text-center shadow-[2px_2px_0_0_rgba(24,24,27,0.3)]"
              style={{ backgroundColor: face.ovalBg, color: face.ovalInk }}
            >
              <span
                className={`rotate-[18deg] font-card leading-none tracking-tight ${s.center}`}
                style={{
                  textShadow:
                    face.ovalInk === '#18181B'
                      ? 'none'
                      : '2px 2px 0 #18181B',
                }}
              >
                {displayCenter}
              </span>
              {caption && (
                <span className={`mt-1 rotate-[18deg] max-w-full truncate font-mono font-extrabold uppercase tracking-[0.1em] text-[#18181B] ${s.sub}`}>
                  {caption}
                </span>
              )}
            </div>
          )}
        </div>

        {/* Inverted bottom-right corner index */}
        <span
          aria-hidden="true"
          className={`relative z-10 rotate-180 self-end font-card leading-none tracking-tight ${s.corner}`}
          style={{
            textShadow:
              face.ink === '#FFFFFF'
                ? '1.5px 1.5px 0 #18181B'
                : '1px 1px 0 rgba(255,255,255,0.65)',
          }}
        >
          {faceDown ? '★' : corner}
        </span>
      </div>
    </div>
  )
}
