import { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import use3DPref from '../../hooks/use3DPref'
import usePast from '../../hooks/usePast'
import { cardSnap } from '../../lib/motion'
import { computePlayerStats } from '../../logic/playerStats'
import { buildTablePlayers, computeAlternatingSeating } from '../../logic/seating'
import { FormatBadge } from '../FormatBanner'
import { AlertIcon, TvIcon } from '../Icons'
import { CardCutOverlay, CardFlipLoader } from '../motion/Loaders'
import { resolveTeamColor } from '../teamColors'
import WebGLErrorBoundary from '../three/WebGLErrorBoundary'
import PlayerStatsDrawer from './PlayerStatsDrawer'
import TableSeating2D from './TableSeating2D'

const AUTO_CYCLE_MS = 8000

// Strictly lazy-load Three.js / R3F table scene so non-round views pay zero 3D bundle cost
const TableSeatingCanvas = lazy(() => import('./TableSeatingCanvas'))

function SeatingLoadingState({ tableNumber }) {
  return (
    <CardFlipLoader
      caption="SETTING THE TABLE…"
      subcaption={`Arranging Table ${tableNumber} seats`}
    />
  )
}

/**
 * "Here Is Your Table" 3D Square-Table Alternating Seating visualization.
 * Styled natively in the Black UNO dark theme (.uno-panel, #111111 / #1A1A1E)
 * with Table 1 / Table 2 labels, clickable player stats drawer, Projector Auto-Cycle,
 * and graceful 2D fallback.
 */
export default function TableSeatingSection({
  session = null,
  round,
  stageTitle,
  tables = [],
  teamsById = {},
  players = [],
  scores = {},
  myTeamId = null,
  myPlayerId = null,
  formatMeta = null,
  projector = false,
  force2D = false,
}) {
  const { enabled: pref3DEnabled, reduced } = use3DPref()
  const { past } = usePast()
  const [autoCycle, setAutoCycle] = useState(Boolean(projector))
  const [picked, setPicked] = useState({ round, index: null })
  const [selectedRef, setSelectedRef] = useState({ tableKey: null, playerId: null })
  const [contextLost, setContextLost] = useState(false)
  const handleContextLost = useCallback(() => setContextLost(true), [])

  const tableEntries = useMemo(() => {
    return (Array.isArray(tables) ? tables : []).map((table, i) => {
      const score = scores[`${round}_${i}`] ?? null
      const seatedTeams = (table?.teams ?? [])
        .map((id) => teamsById[id])
        .filter((tm) => tm?.members?.length)
      const tablePlayers = buildTablePlayers(table, teamsById, players, score, myTeamId)
      const seating = computeAlternatingSeating(tablePlayers, {
        preferredSeatOrder: table?.seatOrder,
      })
      const hasMyPlayer = Boolean(myPlayerId && tablePlayers.some((p) => p.id === myPlayerId))
      const isMine = hasMyPlayer || (!table?.squads && Boolean(myTeamId && table?.teams?.includes(myTeamId))) || (!myPlayerId && Boolean(myTeamId && table?.teams?.includes(myTeamId)))
      return {
        index: i,
        tableNumber: i + 1,
        seatedTeams,
        seating,
        isMine,
      }
    })
  }, [tables, round, teamsById, players, scores, myTeamId, myPlayerId])

  const myTableIdx = useMemo(
    () => tableEntries.findIndex((entry) => entry.isMine),
    [tableEntries],
  )

  const tableCount = tableEntries.length
  const defaultIdx = myTableIdx >= 0 ? myTableIdx : 0
  const activeIdx =
    tableCount === 0
      ? 0
      : picked.round === round && picked.index != null
        ? Math.min(picked.index, tableCount - 1)
        : Math.min(defaultIdx, tableCount - 1)

  const activeEntry = tableEntries[activeIdx] ?? {
    index: 0,
    tableNumber: 1,
    seatedTeams: [],
    seating: computeAlternatingSeating([]),
    isMine: false,
  }

  const seating = activeEntry.seating
  const tableKey = `${round}:t${activeEntry.tableNumber}`

  // Selected seat automatically resets when switching round or table
  const selectedSeat = useMemo(() => {
    if (selectedRef.tableKey !== tableKey || !selectedRef.playerId) return null
    return seating.seats.find((s) => s.id === selectedRef.playerId) ?? null
  }, [selectedRef, tableKey, seating.seats])

  const selectedStats = useMemo(() => {
    if (!selectedSeat) return null
    return computePlayerStats(selectedSeat, { session, teamsById, scores, past })
  }, [selectedSeat, session, teamsById, scores, past])

  const handleSelectSeat = useCallback(
    (seat) => {
      if (!seat) {
        setSelectedRef({ tableKey: null, playerId: null })
        return
      }
      setSelectedRef((prev) =>
        prev.tableKey === tableKey && prev.playerId === seat.id
          ? { tableKey: null, playerId: null }
          : { tableKey, playerId: seat.id },
      )
    },
    [tableKey],
  )

  const canAutoCycle = projector && tableCount > 1

  // Projector Auto-Cycle timer: cycles tables automatically, pausing while inspecting a player's stats
  useEffect(() => {
    if (!canAutoCycle || !autoCycle || selectedSeat) return undefined
    const timer = window.setInterval(() => {
      setPicked((prev) => {
        const cur = prev.round === round && prev.index != null ? prev.index : defaultIdx
        return { round, index: (cur + 1) % tableCount }
      })
    }, AUTO_CYCLE_MS)
    return () => window.clearInterval(timer)
  }, [canAutoCycle, autoCycle, selectedSeat, round, defaultIdx, tableCount])

  const handleSelectTable = (idx) => {
    if (canAutoCycle) setAutoCycle(false)
    setPicked({ round, index: idx })
  }

  const shouldRender3D =
    !force2D &&
    !contextLost &&
    pref3DEnabled &&
    !seating.isEmpty &&
    !seating.use2DFallback

  const fallbackReason = seating.use2DFallback
    ? `2D Square Diagram · ${seating.count} players (optimized for clarity)`
    : contextLost
      ? '2D Square Diagram · WebGL graphics fallback'
      : !pref3DEnabled || force2D
        ? reduced
          ? '2D Square Diagram · Reduced motion'
          : '2D Square Diagram'
        : null

  const fallback2D = (
    <TableSeating2D
      seating={seating}
      tableNumber={activeEntry.tableNumber}
      projector={projector}
      reason={fallbackReason}
      selectedPlayerId={selectedSeat?.id ?? null}
      onSelectSeat={handleSelectSeat}
    />
  )

  const seatSignature = seating.seats.map((s) => `${s.id}:${s.teamId}`).join(',')
  const stageKey = `${tableKey}:${seatSignature}`

  return (
    <section
      aria-label="Here Is Your Table 3D Seating"
      className="uno-panel overflow-hidden rounded-2xl bg-uno-card text-white"
    >
      {/* Subtle 4-color UNO top accent hairline */}
      <div aria-hidden="true" className="grid h-1 w-full grid-cols-4 opacity-85">
        <span className="bg-uno-red" />
        <span className="bg-uno-yellow" />
        <span className="bg-uno-green" />
        <span className="bg-uno-blue" />
      </div>

      {/* Header + Multi-Table Pill Switcher & Projector Auto-Cycle */}
      <div className={`flex flex-wrap items-center justify-between gap-3 border-b border-dashed border-white/18 bg-uno-elevated/60 ${
        projector ? 'px-6 py-4' : 'px-4 py-3.5 sm:px-5'
      }`}>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="uno-stamp">{stageTitle || 'LIVE STAGE'}</span>
            {formatMeta?.label ? (
              <FormatBadge
                format={formatMeta.format}
                label={formatMeta.label}
                size={projector ? 'projector' : 'sm'}
              />
            ) : (
              <span className="font-mono text-[11px] font-bold uppercase tracking-[0.1em] text-ink-muted">
                Alternating Team Seats
              </span>
            )}
          </div>
          <h2 className={`mt-1.5 font-display font-bold tracking-tight text-white ${
            projector ? 'text-3xl xl:text-4xl' : 'text-2xl sm:text-3xl'
          }`}>
            Here Is Your Table
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Flat Multi-Table Pill Switcher with shared-element `layoutId="table-switcher-pill"` */}
          {tableCount > 1 && (
            <div
              role="tablist"
              aria-label="Select tournament table"
              className="inline-flex items-center gap-1 rounded-full border border-white/25 bg-uno-black p-1"
            >
              {tableEntries.map((entry, idx) => {
                const active = idx === activeIdx
                return (
                  <button
                    key={entry.tableNumber}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => handleSelectTable(idx)}
                    className={`relative inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-full px-3.5 font-mono font-bold uppercase tracking-[0.06em] transition-colors ${
                      projector ? 'text-xs' : 'text-[11px]'
                    } ${
                      active
                        ? 'text-uno-black'
                        : 'text-ink-muted hover:text-white'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="table-switcher-pill"
                        transition={cardSnap}
                        aria-hidden="true"
                        className="absolute inset-0 rounded-full bg-white"
                      />
                    )}
                    <span className="relative z-10 inline-flex items-center gap-1.5">
                      <span>Table {entry.tableNumber}</span>
                      {entry.isMine && (
                        <span
                          aria-label="Your table"
                          className={`inline-block size-2 rounded-full ${
                            active ? 'bg-uno-red' : 'bg-uno-yellow'
                          }`}
                        />
                      )}
                    </span>
                  </button>
                )
              })}
            </div>
          )}

          {/* Single-table crisp label when only 1 table is active */}
          {tableCount === 1 && (
            <span className="inline-flex min-h-9 items-center gap-2 rounded-full border border-white/25 bg-uno-black px-3.5 font-mono text-xs font-bold uppercase tracking-[0.08em] text-white">
              <span>Table 1</span>
              <span className="text-ink-subtle">·</span>
              <span className="text-ink-muted">{seating.count} Player{seating.count === 1 ? '' : 's'}</span>
            </span>
          )}

          {activeEntry.isMine && (
            <span className="inline-flex min-h-9 items-center rounded-full border border-uno-black bg-uno-yellow px-3 font-mono text-[11px] font-extrabold uppercase tracking-[0.08em] text-uno-black">
              ★ Your Table
            </span>
          )}

          {/* Projector Mode Auto-Cycle Toggle */}
          {canAutoCycle && (
            <button
              type="button"
              aria-pressed={autoCycle}
              onClick={() => setAutoCycle((v) => !v)}
              title="Automatically cycle through every table on the projector"
              className={`inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full border px-3.5 font-mono text-xs font-bold uppercase tracking-[0.08em] transition ${
                autoCycle
                  ? 'border-uno-yellow bg-uno-yellow text-uno-black shadow-[2px_2px_0_0_rgba(255,255,255,0.28)]'
                  : 'border-white/25 bg-uno-black text-ink-muted hover:border-white/60 hover:text-white'
              }`}
            >
              <TvIcon className="size-3.5" />
              <span>Auto-Cycle: {autoCycle ? 'ON' : 'OFF'}</span>
              {autoCycle && !selectedSeat && (
                <span
                  aria-hidden="true"
                  className="size-2 rounded-full bg-uno-black animate-live-pulse"
                />
              )}
            </button>
          )}
        </div>
      </div>

      {/* 3D / 2D Black UNO Stage Viewport with Card-Cut Shuffle Overlay */}
      <div
        className={`relative w-full overflow-hidden bg-uno-black ${
          projector
            ? 'h-[390px] sm:h-[430px] xl:h-[470px]'
            : 'h-[340px] sm:h-[380px] lg:h-[420px]'
        }`}
      >
        <CardCutOverlay
          triggerKey={stageKey}
          label={`TABLE ${activeEntry.tableNumber} · ${stageTitle || 'DEALING'}`}
        />
        {shouldRender3D ? (
          <WebGLErrorBoundary fallback={fallback2D} onError={handleContextLost}>
            <Suspense fallback={<SeatingLoadingState tableNumber={activeEntry.tableNumber} />}>
              <TableSeatingCanvas
                seating={seating}
                tableNumber={activeEntry.tableNumber}
                stageKey={stageKey}
                reducedMotion={reduced}
                selectedPlayerId={selectedSeat?.id ?? null}
                onSelectSeat={handleSelectSeat}
                onContextLost={handleContextLost}
              />
            </Suspense>
          </WebGLErrorBoundary>
        ) : (
          fallback2D
        )}

        {/* Prominent Table Label Badge inside viewport (Table 1, Table 2, …) */}
        {!seating.isEmpty && (
          <div className="pointer-events-none absolute left-3 top-3 z-10 flex items-center gap-2 sm:left-4 sm:top-4">
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/30 bg-uno-card/95 px-3 py-1 font-display text-sm font-bold tracking-tight text-white shadow-[3px_3px_0_0_rgba(0,0,0,0.6)] backdrop-blur-xs sm:text-base">
              <span>Table {activeEntry.tableNumber}</span>
              {tableCount > 1 && (
                <span className="font-mono text-[11px] font-semibold text-ink-muted">
                  / {tableCount}
                </span>
              )}
            </span>
          </div>
        )}

        {/* Subtle interactive hint */}
        {!seating.isEmpty && !selectedSeat && (
          <span className="pointer-events-none absolute right-3 top-3 z-10 hidden rounded-full border border-white/18 bg-uno-card/90 px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.08em] text-ink-muted backdrop-blur-xs sm:inline-flex sm:right-4 sm:top-4">
            {shouldRender3D ? 'Tap player for stats · Drag to rotate' : 'Tap player for stats'}
          </span>
        )}

        {/* Interactive Player Stats Drawer */}
        <PlayerStatsDrawer
          stats={selectedStats}
          tableNumber={activeEntry.tableNumber}
          seats={seating.seats}
          onClose={() => handleSelectSeat(null)}
          onSelectSeat={handleSelectSeat}
        />
      </div>

      {/* Subtle Volunteer Helper Note for Imbalanced Teams */}
      {seating.volunteerNote && (
        <div
          role="note"
          className="flex items-start gap-2 border-t border-dashed border-white/15 bg-uno-yellow/10 px-4 py-2.5 text-xs font-medium text-uno-yellow sm:px-5"
        >
          <AlertIcon className="mt-0.5 size-4 shrink-0 text-uno-yellow" />
          <span>{seating.volunteerNote}</span>
        </div>
      )}

      {/* Subtle Footer: Team Color Key + Start Rule (no numbered play order) */}
      {!seating.isEmpty && (
        <div className={`flex flex-wrap items-center justify-between gap-3 border-t border-dashed border-white/15 bg-uno-elevated/45 ${
          projector ? 'px-6 py-3' : 'px-4 py-2.5 sm:px-5'
        }`}>
          <div className="flex flex-wrap items-center gap-2">
            {activeEntry.seatedTeams.map((tm) => {
              const c = resolveTeamColor(tm)
              return (
                <span
                  key={tm.id}
                  className="inline-flex max-w-[14rem] items-center gap-1.5 rounded-full border border-white/18 bg-uno-black px-2.5 py-0.5 font-mono text-[11px] font-bold uppercase tracking-[0.06em] text-white/90"
                >
                  <span className={`size-2 shrink-0 rounded-full ${c.bar}`} />
                  <span className="truncate">{tm.name}</span>
                </span>
              )
            })}
          </div>
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
            Youngest player starts · play goes clockwise
          </p>
        </div>
      )}
    </section>
  )
}
