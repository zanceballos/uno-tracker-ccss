import { useEffect } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { CrownIcon, TrophyIcon, UsersIcon, XIcon } from '../Icons'

const SIDE_LABELS = {
  north: 'Top side',
  east: 'Right side',
  south: 'Bottom side',
  west: 'Left side',
}

/**
 * Sleek Black UNO right-side Player Stats drawer triggered when a user presses any player
 * in the 3D or 2D "Here Is Your Table" seating view.
 */
export default function PlayerStatsDrawer({
  stats,
  tableNumber = 1,
  seats = [],
  onClose,
  onSelectSeat,
}) {
  useEffect(() => {
    if (!stats) return undefined
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [stats, onClose])

  const teammateSeats = stats
    ? seats.filter((s) => s.teamId === stats.teamId && s.id !== stats.playerId)
    : []

  return (
    <AnimatePresence>
      {stats && (
        <motion.aside
          key="player-stats-drawer"
          role="dialog"
          aria-modal="false"
          aria-label={`Player stats for ${stats.name}`}
          initial={{ x: '104%', opacity: 0.4 }}
          animate={{ x: 0, opacity: 1 }}
          exit={{ x: '104%', opacity: 0 }}
          transition={{ type: 'spring', stiffness: 320, damping: 32, mass: 0.9 }}
          className="pointer-events-auto absolute bottom-3 right-3 top-3 z-30 flex w-[calc(100%-1.5rem)] max-w-[340px] flex-col overflow-hidden rounded-2xl border-2 border-white/80 bg-uno-card text-white shadow-[5px_5px_0_0_rgba(255,255,255,0.14)] sm:bottom-4 sm:right-4 sm:top-4 sm:max-w-[360px]"
        >
          {/* Team color top accent strip */}
          <div
            aria-hidden="true"
            className="h-1.5 w-full shrink-0"
            style={{ backgroundColor: stats.teamHex }}
          />

          {/* Top Bar */}
          <div className="flex items-center justify-between gap-2 border-b border-dashed border-white/18 bg-uno-elevated/60 px-4 py-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center rounded-md border border-white/25 bg-uno-black px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.1em] text-white">
                Table {tableNumber}
              </span>
              <span
                className="inline-flex items-center rounded-md px-2 py-0.5 font-mono text-[10px] font-extrabold uppercase tracking-[0.08em]"
                style={{ backgroundColor: stats.teamHex, color: stats.teamInk }}
              >
                {stats.teamName}
              </span>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close player stats"
              className="inline-grid size-7 shrink-0 cursor-pointer place-items-center rounded-full border border-white/25 bg-uno-black text-ink-muted transition hover:border-white hover:bg-white hover:text-uno-black"
            >
              <XIcon className="size-3.5" />
            </button>
          </div>

          {/* Scrollable Body */}
          <div className="flex-1 space-y-4 overflow-y-auto px-4 py-3.5">
            {/* Player identity */}
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-display text-2xl font-bold leading-tight text-white">
                  {stats.name}
                </h3>
                {stats.isMyTeam && (
                  <span className="rounded-md bg-uno-yellow px-2 py-0.5 font-mono text-[10px] font-extrabold uppercase tracking-wider text-uno-black">
                    ★ Your Team
                  </span>
                )}
              </div>
              <p className="mt-0.5 font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
                Seated on {SIDE_LABELS[stats.side] ?? 'table edge'} · Table {tableNumber}
              </p>
            </div>

            {/* Session Stats Grid */}
            <div>
              <p className="mb-2 font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-ink-muted">
                This Session
              </p>
              <div className="grid grid-cols-2 gap-2">
                <div className="rounded-xl border border-white/15 bg-uno-black px-3 py-2.5">
                  <span className="block font-mono text-[10px] font-bold uppercase tracking-wider text-ink-muted">
                    Times Played
                  </span>
                  <span className="mt-1 block font-mono text-2xl font-extrabold tabular-nums leading-none text-white">
                    {stats.roundsPlayedThisSession}
                  </span>
                  <span className="mt-1 block font-mono text-[10px] text-ink-subtle">
                    {stats.roundsPlayedThisSession === 1 ? 'scored round' : 'scored rounds'}
                  </span>
                </div>

                <div className="rounded-xl border border-white/15 bg-uno-black px-3 py-2.5">
                  <span className="block font-mono text-[10px] font-bold uppercase tracking-wider text-ink-muted">
                    Team Points
                  </span>
                  <span className="mt-1 block font-mono text-2xl font-extrabold tabular-nums leading-none text-uno-yellow">
                    {stats.teamPoints}
                  </span>
                  <span className="mt-1 block font-mono text-[10px] text-ink-subtle">
                    {stats.teamRank != null
                      ? `Rank #${stats.teamRank} of ${stats.totalActiveTeams}`
                      : 'Live standings'}
                  </span>
                </div>

                <div className="rounded-xl border border-white/15 bg-uno-black px-3 py-2.5">
                  <span className="block font-mono text-[10px] font-bold uppercase tracking-wider text-ink-muted">
                    Table Wins
                  </span>
                  <span className="mt-1 block font-mono text-xl font-extrabold tabular-nums leading-none text-uno-green">
                    {stats.roundsPlayedThisSession > 0 ? stats.playerWins : stats.teamWins}
                  </span>
                  <span className="mt-1 block font-mono text-[10px] text-ink-subtle">
                    {stats.roundsPlayedThisSession > 0
                      ? `${stats.playerWentOut} went out (0 cards)`
                      : `${stats.teamWentOut} team went out`}
                  </span>
                </div>

                <div className="rounded-xl border border-white/15 bg-uno-black px-3 py-2.5">
                  <span className="block font-mono text-[10px] font-bold uppercase tracking-wider text-ink-muted">
                    Best Finish
                  </span>
                  <span className="mt-1 block font-mono text-xl font-extrabold tabular-nums leading-none text-white">
                    {stats.bestCards != null ? `${stats.bestCards}` : '—'}
                  </span>
                  <span className="mt-1 block font-mono text-[10px] text-ink-subtle">
                    {stats.bestCards === 0
                      ? 'UNO! 0 cards left'
                      : stats.bestCards != null
                        ? 'fewest cards left'
                        : 'no rounds scored yet'}
                  </span>
                </div>
              </div>
            </div>

            {/* Scored Round History for this Session */}
            {stats.teamHistory.length > 0 && (
              <div>
                <p className="mb-2 font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-ink-muted">
                  Session Round Log
                </p>
                <ul className="divide-y divide-white/10 overflow-hidden rounded-xl border border-white/15 bg-uno-black">
                  {stats.teamHistory.map((item) => (
                    <li key={item.key} className="flex items-center justify-between gap-2 px-3 py-2 text-xs">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono font-bold text-white">
                          {item.label}
                        </span>
                        <span className="font-mono text-[10px] text-ink-subtle">
                          · T{item.tableNum}
                        </span>
                        {item.didPlay && (
                          <span className="rounded bg-uno-green/20 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-uno-green">
                            Played
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 font-mono">
                        {item.cardsLeft != null && (
                          <span className="text-[10px] text-ink-muted">
                            {item.cardsLeft}c
                          </span>
                        )}
                        <span
                          className={`font-extrabold tabular-nums ${
                            item.pts >= 3
                              ? 'text-uno-green'
                              : item.pts === 2
                                ? 'text-uno-yellow'
                                : 'text-white'
                          }`}
                        >
                          +{item.pts}
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* All-Time Career History (from pastSessions) */}
            <div className="rounded-xl border border-white/15 bg-uno-black p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-ink-muted">
                  <TrophyIcon className="size-3.5 text-uno-yellow" />
                  All-Time Record
                </span>
                {stats.pastChampionships > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-md bg-uno-yellow px-1.5 py-0.5 font-mono text-[10px] font-extrabold text-uno-black">
                    <CrownIcon className="size-3" />
                    {stats.pastChampionships}× Champ
                  </span>
                )}
              </div>

              {stats.hasPastHistory ? (
                <div className="mt-2.5 grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-lg bg-uno-card px-2 py-1.5">
                    <span className="block font-mono text-base font-extrabold tabular-nums text-white">
                      {stats.pastSessionsCount}
                    </span>
                    <span className="block font-mono text-[9px] font-bold uppercase text-ink-muted">
                      Past Nights
                    </span>
                  </div>
                  <div className="rounded-lg bg-uno-card px-2 py-1.5">
                    <span className="block font-mono text-base font-extrabold tabular-nums text-white">
                      {stats.totalCareerRounds}
                    </span>
                    <span className="block font-mono text-[9px] font-bold uppercase text-ink-muted">
                      Total Games
                    </span>
                  </div>
                  <div className="rounded-lg bg-uno-card px-2 py-1.5">
                    <span className="block font-mono text-base font-extrabold tabular-nums text-uno-yellow">
                      {stats.totalCareerPoints}
                    </span>
                    <span className="block font-mono text-[9px] font-bold uppercase text-ink-muted">
                      Career Pts
                    </span>
                  </div>
                </div>
              ) : (
                <p className="mt-1.5 text-xs text-ink-muted">
                  First recorded tournament night — career stats save automatically after the Final!
                </p>
              )}
            </div>

            {/* Teammates quick-switch chips */}
            {teammateSeats.length > 0 && (
              <div>
                <p className="mb-1.5 inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-ink-muted">
                  <UsersIcon className="size-3" />
                  Teammates at Table {tableNumber}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {teammateSeats.map((mate) => (
                    <button
                      key={mate.id}
                      type="button"
                      onClick={() => onSelectSeat?.(mate)}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/20 bg-uno-black px-2.5 py-1 text-xs font-bold text-white transition hover:border-white"
                    >
                      <span
                        className="size-2 rounded-full"
                        style={{ backgroundColor: mate.teamHex }}
                      />
                      {mate.displayName}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  )
}
