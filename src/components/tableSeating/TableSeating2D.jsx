import { useMemo } from 'react'
import { truncateTeamName } from '../../logic/teamName'

/**
 * Clean, flat Black UNO dark-theme 2D square-table seating diagram (#111111 / #1A1A1E).
 * Rendered automatically when:
 * - N === 0 (empty table / waiting state)
 * - N > 12 (graceful fallback for large tables so Community Centre laptops stay crisp & fast)
 * - WebGL unavailable, reduced-motion, or operator toggles 3D OFF.
 */
export default function TableSeating2D({
  seating,
  tableNumber = 1,
  projector = false,
  reason = null,
  selectedPlayerId = null,
  onSelectSeat = null,
}) {
  const { seats, count, isEmpty, isSinglePlayer, metrics } = seating

  // Map 4-sided square table perimeter cleanly into SVG viewBox (0..680 x 0..460)
  const layout = useMemo(() => {
    const cx = 340
    const cy = 230
    const halfTable = count > 8 ? 104 : 96
    const seatDist = halfTable + 62
    const cardDist = halfTable - 20
    const usableSpan = halfTable * 1.62

    const items = seats.map((seat) => {
      const along = (seat.alongNorm ?? 0) * usableSpan
      let sx
      let sy
      let cardX
      let cardY
      let cardDeg

      if (seat.side === 'north') {
        sx = cx + along
        sy = cy - seatDist
        cardX = cx + along
        cardY = cy - cardDist
        cardDeg = 0
      } else if (seat.side === 'east') {
        sx = cx + seatDist
        sy = cy + along
        cardX = cx + cardDist
        cardY = cy + along
        cardDeg = 90
      } else if (seat.side === 'south') {
        sx = cx - along
        sy = cy + seatDist
        cardX = cx - along
        cardY = cy + cardDist
        cardDeg = 180
      } else {
        sx = cx - seatDist
        sy = cy - along
        cardX = cx - cardDist
        cardY = cy - along
        cardDeg = 270
      }

      return { ...seat, sx, sy, cardX, cardY, cardDeg }
    })

    return { cx, cy, halfTable, seatDist, items }
  }, [seats, count])

  if (isEmpty) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center bg-uno-black px-6 py-10 text-center text-white">
        <div className="relative flex size-32 items-center justify-center rounded-2xl border-2 border-dashed border-white/25 bg-uno-card">
          <div className="flex size-16 flex-col items-center justify-center rounded-xl border-2 border-white/75 bg-uno-black text-uno-yellow shadow-[3px_3px_0_0_var(--color-uno-red)]">
            <span className="font-display text-sm font-extrabold tracking-tight">UNO</span>
          </div>
        </div>
        <p className="mt-5 font-display text-xl font-bold text-white">
          Table {tableNumber} is ready
        </p>
        <p className="mt-1 max-w-sm text-sm font-medium text-ink-muted">
          Waiting for players to be assigned to this table. Seats will animate in automatically once teams are set.
        </p>
      </div>
    )
  }

  // For very large tables (N > 12), show a clean 4-side square-table seating breakdown
  const denseGrid = count > 12

  return (
    <div className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden bg-uno-black px-4 py-5 text-white">
      {reason && (
        <div className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-white/18 bg-uno-card px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.08em] text-ink-muted">
          {reason}
        </div>
      )}

      {denseGrid ? (
        <div className="w-full max-w-3xl overflow-y-auto px-1 py-2">
          <div className="mb-3 flex items-center justify-between border-b border-dashed border-white/18 pb-2">
            <span className="font-mono text-[11px] font-bold uppercase tracking-[0.1em] text-ink-muted">
              Square Table Seating · {count} Players
            </span>
            <span className="font-mono text-[11px] font-bold text-white">
              Table {tableNumber}
            </span>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {[
              { id: 'north', label: 'Top Side' },
              { id: 'east', label: 'Right Side' },
              { id: 'south', label: 'Bottom Side' },
              { id: 'west', label: 'Left Side' },
            ].map((edge) => {
              const edgeSeats = seats.filter((s) => s.side === edge.id)
              if (!edgeSeats.length) return null
              return (
                <div key={edge.id} className="rounded-xl border border-white/18 bg-uno-card p-3">
                  <p className="mb-2 font-mono text-[10px] font-bold uppercase tracking-[0.1em] text-ink-muted">
                    {edge.label} ({edgeSeats.length})
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {edgeSeats.map((seat) => {
                      const active = selectedPlayerId === seat.id
                      return (
                        <button
                          key={seat.id}
                          type="button"
                          onClick={() => onSelectSeat?.(seat)}
                          className={`inline-flex cursor-pointer items-center gap-2 rounded-lg border px-2.5 py-1.5 text-left transition hover:border-white ${
                            active
                              ? 'border-white bg-uno-elevated ring-1 ring-white/40'
                              : seat.isMyTeam
                                ? 'border-uno-yellow bg-uno-elevated'
                                : 'border-white/18 bg-uno-black'
                          }`}
                        >
                          <span
                            className="size-2.5 shrink-0 rounded-full"
                            style={{ backgroundColor: seat.teamHex }}
                          />
                          <span className="font-display text-sm font-bold text-white">
                            {seat.displayName}
                          </span>
                          <span className="font-mono text-[10px] font-bold uppercase text-ink-muted">
                            {seat.teamName}
                          </span>
                        </button>
                      )
                    })}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      ) : (
        <div className="relative flex w-full max-w-[680px] flex-1 items-center justify-center">
          <svg
            viewBox="0 0 680 460"
            role="img"
            aria-label={`Table ${tableNumber} square alternating seating diagram for ${count} players`}
            className="h-full max-h-[380px] w-full overflow-visible"
          >
            {/* Outer subtle square seating guide */}
            <rect
              x={layout.cx - layout.seatDist}
              y={layout.cy - layout.seatDist}
              width={layout.seatDist * 2}
              height={layout.seatDist * 2}
              rx="22"
              fill="none"
              stroke="#FFFFFF"
              strokeOpacity="0.12"
              strokeWidth="1.5"
              strokeDasharray="6 6"
            />

            {/* Minimalist dark matte square table */}
            <rect
              x={layout.cx - layout.halfTable - 3}
              y={layout.cy - layout.halfTable - 3}
              width={(layout.halfTable + 3) * 2}
              height={(layout.halfTable + 3) * 2}
              rx="18"
              fill="#18181D"
              stroke="#FFFFFF"
              strokeOpacity="0.28"
              strokeWidth="2.5"
            />
            <rect
              x={layout.cx - layout.halfTable + 3}
              y={layout.cy - layout.halfTable + 3}
              width={(layout.halfTable - 3) * 2}
              height={(layout.halfTable - 3) * 2}
              rx="14"
              fill="#222229"
            />
            {/* Inner dashed card mat square */}
            <rect
              x={layout.cx - layout.halfTable * 0.52}
              y={layout.cy - layout.halfTable * 0.52}
              width={layout.halfTable * 1.04}
              height={layout.halfTable * 1.04}
              rx="10"
              fill="none"
              stroke="#FFFFFF"
              strokeOpacity="0.14"
              strokeWidth="1.5"
              strokeDasharray="5 5"
            />

            {/* Center UNO card deck stack + crisp TABLE N label on tabletop */}
            <g transform={`translate(${layout.cx}, ${layout.cy})`}>
              <rect x="-25" y="-22" width="24" height="34" rx="4" fill="#111111" stroke="#F4F4F5" strokeWidth="1.8" transform="rotate(-8)" />
              <ellipse cx="-13" cy="-5" rx="7" ry="11" fill="#ED1C24" transform="rotate(-24 -13 -5)" />
              <rect x="4" y="-21" width="24" height="34" rx="4" fill="#0072BC" stroke="#F4F4F5" strokeWidth="1.8" transform="rotate(10)" />
              <ellipse cx="16" cy="-4" rx="7" ry="10" fill="#F4F4F5" transform="rotate(-12 16 -4)" />

              {/* Crisp TABLE N pill directly on the square tabletop */}
              <rect
                x="-46"
                y="24"
                width="92"
                height="24"
                rx="6"
                fill="#111111"
                stroke="#FFFFFF"
                strokeOpacity="0.34"
                strokeWidth="1.5"
              />
              <text
                x="0"
                y="37"
                textAnchor="middle"
                dominantBaseline="central"
                fill="#FFFFFF"
                fontSize="12"
                fontWeight="800"
                fontFamily="JetBrains Mono, monospace"
              >
                TABLE {tableNumber}
              </text>
            </g>

            {/* Small fanned cards at square table edge for each seat */}
            {layout.items.map((seat) => (
              <g
                key={`cards-${seat.id}`}
                transform={`translate(${seat.cardX}, ${seat.cardY}) rotate(${seat.cardDeg})`}
              >
                {[-12, 0, 12].map((deg, ci) => (
                  <rect
                    key={ci}
                    x="-5"
                    y="-8"
                    width="10"
                    height="15"
                    rx="2"
                    fill="#111111"
                    stroke="#F4F4F5"
                    strokeWidth="1.1"
                    transform={`rotate(${deg})`}
                  />
                ))}
              </g>
            ))}

            {/* Clickable seat nameplates along the 4 square sides (no play-order numbers) */}
            {layout.items.map((seat) => {
              const compact = metrics.maxPerSide >= 3
              const pillW = compact ? 104 : 124
              const pillH = compact ? 42 : 46
              const active = selectedPlayerId === seat.id
              return (
                <g
                  key={seat.id}
                  transform={`translate(${seat.sx}, ${seat.sy})`}
                  role="button"
                  tabIndex={0}
                  aria-label={`View stats for ${seat.name} (${seat.teamName})`}
                  onClick={() => onSelectSeat?.(seat)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      onSelectSeat?.(seat)
                    }
                  }}
                  style={{ cursor: 'pointer' }}
                >
                  <rect
                    x={-pillW / 2 + 3}
                    y={-pillH / 2 + 3}
                    width={pillW}
                    height={pillH}
                    rx="10"
                    fill={active ? 'rgba(255, 255, 255, 0.35)' : '#09090B'}
                  />
                  <rect
                    x={-pillW / 2}
                    y={-pillH / 2}
                    width={pillW}
                    height={pillH}
                    rx="10"
                    fill={active ? '#24242E' : '#1A1A1E'}
                    stroke={active ? '#FFFFFF' : seat.isMyTeam ? '#FFDE00' : 'rgba(255, 255, 255, 0.36)'}
                    strokeWidth={active ? '2.5' : '2'}
                  />
                  {/* Team color side bar */}
                  <rect
                    x={-pillW / 2 + 2}
                    y={-pillH / 2 + 6}
                    width="6"
                    height={pillH - 12}
                    rx="3"
                    fill={seat.teamHex}
                  />
                  <text
                    x={-pillW / 2 + 16}
                    y="-4"
                    fill="#FFFFFF"
                    fontSize={projector ? '13.5' : '12.5'}
                    fontWeight="700"
                    fontFamily="Space Grotesk, system-ui, sans-serif"
                  >
                    {seat.displayName.length > 9 && compact
                      ? `${seat.displayName.slice(0, 8)}…`
                      : seat.displayName}
                  </text>
                  <text
                    x={-pillW / 2 + 16}
                    y="12"
                    fill="#A3A3AE"
                    fontSize="9.5"
                    fontWeight="700"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {truncateTeamName(seat.teamName, compact ? 11 : 14).toUpperCase()}
                  </text>
                </g>
              )
            })}
          </svg>
        </div>
      )}

      {isSinglePlayer && (
        <p className="mt-1 font-mono text-[11px] font-bold uppercase tracking-[0.08em] text-ink-muted">
          1 player seated — waiting for more players to join this table
        </p>
      )}
    </div>
  )
}
