import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { playCardSnapTick, playDealAccent } from '../../lib/broadcastAudio'
import {
  CEREMONY_EASE,
  EDITORIAL_EASE,
  cardDeal,
  cardSnap,
  editorialWipe,
} from '../../lib/motion'
import { resolveTeamColor } from '../teamColors'
import CardFanBackdrop from '../uno/CardFanBackdrop'
import TeamCardChip from '../uno/TeamCardChip'
import UnoCard from '../uno/UnoCard'
import WildCardEmblem from '../uno/WildCardEmblem'
import CountdownRule from './CountdownRule'

/**
 * 1. SESSION_OPENED (`Setup -> Register`)
 * Swiss-poster card-first entrance: fanned UNO card deck behind a Wild Card emblem,
 * crisp warm-paper ribbon bordered by double 1px #18181B rules, bold geometric display headline,
 * and stamped "REGISTRATION OPEN" badge.
 */
export function SessionOpenedStinger({ event, durationMs }) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, y: -20 }}
      transition={editorialWipe}
      className="relative flex w-full max-w-4xl flex-col items-center"
    >
      {/* Fanned UNO deck peeking cleanly above the ribbon */}
      <div className="relative mb-[-2.25rem] flex h-36 w-full items-center justify-center sm:h-40">
        <CardFanBackdrop
          size="sm"
          muted={false}
          cards={[
            { color: 'red', corner: '01', center: '7', x: -78, y: 16, rotate: -18 },
            { color: 'yellow', corner: '02', center: '⇄', x: -28, y: 4, rotate: -7 },
            { color: 'green', corner: '03', center: '+2', x: 28, y: 4, rotate: 7 },
            { color: 'blue', corner: '04', center: '⊘', x: 78, y: 16, rotate: 18 },
          ]}
        />
      </div>

      {/* Double-ruled Warm-Paper Poster Band */}
      <motion.div
        initial={{ clipPath: 'inset(0% 45% 0% 45%)' }}
        animate={{ clipPath: 'inset(0% 0% 0% 0%)' }}
        exit={{ clipPath: 'inset(0% 45% 0% 45%)' }}
        transition={editorialWipe}
        className="relative z-10 w-full border-y-2 border-[#18181B] bg-[#FAF8F2] py-1.5 text-[#18181B] shadow-[8px_8px_0_0_#18181B]"
      >
        <div className="border-y border-[#18181B] px-6 py-7 text-center sm:px-12 sm:py-9">
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <WildCardEmblem className="size-8" />
            <motion.span
              initial={{ scale: 1.3, rotate: -6, opacity: 0 }}
              animate={{ scale: [1.3, 0.96, 1], rotate: -1.5, opacity: 1 }}
              transition={{ duration: 0.36, delay: 0.14, ease: EDITORIAL_EASE }}
              className="inline-flex items-center gap-2 rounded-md border-2 border-[#18181B] bg-[#15803D] px-3.5 py-1 font-mono text-xs font-extrabold uppercase tracking-[0.14em] text-white shadow-[2px_2px_0_0_#18181B]"
            >
              <span className="size-2 rounded-full bg-white" />
              {event.meta?.badge || 'Registration Open'}
            </motion.span>
          </div>

          <div className="mt-4 overflow-hidden">
            <motion.h2
              initial={{ y: '105%' }}
              animate={{ y: '0%' }}
              transition={{ duration: 0.45, delay: 0.1, ease: EDITORIAL_EASE }}
              className="font-card text-4xl uppercase leading-[1.02] tracking-tight text-[#18181B] sm:text-5xl xl:text-6xl"
            >
              {event.title || 'Welcome to Uno Night'}
            </motion.h2>
          </div>

          {event.subtitle && (
            <p className="mx-auto mt-3 max-w-2xl font-sans text-base font-bold text-[#27272A] sm:text-xl">
              {event.subtitle}
            </p>
          )}

          <div className="mx-auto mt-6 max-w-sm">
            <CountdownRule durationMs={durationMs} tone="ink" />
          </div>
        </div>
      </motion.div>
    </motion.div>
  )
}

/**
 * 2. TEAMS_LOCKED (`Register -> Teams Set`)
 * Sequential deck deal of real vertical 5:7 `<UnoCard>` team cards in each team's locked UNO color,
 * crowned with bold display header & tilted "LINEUP CONFIRMED" stamp.
 */
export function TeamsLockedStinger({ event, durationMs }) {
  const teams = Array.isArray(event.meta?.teams) ? event.meta.teams : []

  return (
    <motion.div
      initial={{ y: 24, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      exit={{ y: -22, opacity: 0 }}
      transition={editorialWipe}
      className="flex w-full max-w-5xl flex-col items-center text-center"
    >
      {/* Header Stamp Row */}
      <div className="mb-6 flex flex-wrap items-center justify-center gap-3">
        <span className="inline-flex items-center gap-2 rounded-full border-2 border-[#18181B] bg-[#FAF8F2] px-4 py-1.5 font-mono text-xs font-extrabold uppercase tracking-[0.16em] text-[#18181B] shadow-[3px_3px_0_0_#18181B]">
          <WildCardEmblem className="size-5" />
          ROSTER LOCKED
        </span>
        <motion.span
          initial={{ scale: 1.45, rotate: -10, opacity: 0 }}
          animate={{ scale: [1.45, 0.94, 1], rotate: -2.5, opacity: 1 }}
          transition={{ duration: 0.4, delay: 0.2, ease: EDITORIAL_EASE }}
          className="inline-flex items-center rounded-lg border-2 border-[#18181B] bg-[#F5C400] px-4 py-1.5 font-card text-xs uppercase tracking-[0.12em] text-[#18181B] shadow-[3px_3px_0_0_#18181B]"
        >
          {event.meta?.seal || 'LINEUP CONFIRMED'}
        </motion.span>
      </div>

      <h2
        className="font-card text-4xl uppercase leading-none tracking-tight text-[#FAF8F2] sm:text-5xl xl:text-6xl"
        style={{ textShadow: '4px 4px 0 #18181B' }}
      >
        {event.title || 'LINEUP CONFIRMED'}
      </h2>

      {/* Sequential Fan Deal of Vertical 5:7 Team UNO Cards */}
      <motion.div
        initial="hidden"
        animate="visible"
        variants={{
          hidden: {},
          visible: { transition: { staggerChildren: 0.065, delayChildren: 0.08 } },
        }}
        className="mt-7 flex flex-wrap items-center justify-center gap-3 sm:gap-4"
      >
        {teams.slice(0, 6).map((tm, idx) => {
          const c = resolveTeamColor(tm)
          const tilt = (idx - (Math.min(teams.length, 6) - 1) / 2) * 3.5
          return (
            <motion.div
              key={tm.id ?? `${tm.name}-${idx}`}
              variants={{
                hidden: { y: -44, opacity: 0, rotate: tilt * 2, scale: 0.85 },
                visible: { y: 0, opacity: 1, rotate: tilt, scale: 1, transition: cardDeal },
              }}
            >
              <UnoCard
                color={c.token}
                hex={c.hex}
                corner={c.letter}
                size="md"
              >
                <div className="flex aspect-[3/4] w-[86%] -rotate-[14deg] flex-col items-center justify-center rounded-[50%] border-2 border-[#18181B] bg-[#FAF8F2] px-2 text-center shadow-[2px_2px_0_0_rgba(24,24,27,0.35)]">
                  <span className="rotate-[14deg] line-clamp-2 font-display text-sm font-extrabold leading-tight text-[#18181B]">
                    {tm.name}
                  </span>
                  {tm.members?.length > 0 && (
                    <span className="mt-1 rotate-[14deg] line-clamp-1 font-mono text-[9px] font-bold uppercase text-[#52525B]">
                      {tm.members.length}P
                    </span>
                  )}
                </div>
              </UnoCard>
            </motion.div>
          )
        })}
      </motion.div>

      {/* Bottom Cream Caption Strip + Countdown Rule */}
      <div className="mt-7 w-full max-w-xl overflow-hidden rounded-2xl border-2 border-[#18181B] bg-[#FAF8F2] text-[#18181B] shadow-[5px_5px_0_0_#18181B]">
        <p className="px-5 py-3 font-sans text-base font-bold text-[#18181B] sm:text-lg">
          {event.subtitle || `${teams.length} teams ready for Round 1 tables!`}
        </p>
        <CountdownRule durationMs={durationMs} tone="ink" />
      </div>
    </motion.div>
  )
}

const COUNTDOWN_CARDS = [
  { beat: '3', color: 'red', corner: '3', center: '3', caption: 'READY' },
  { beat: '2', color: 'blue', corner: '2', center: '2', caption: 'SEATS' },
  { beat: '1', color: 'green', corner: '1', center: '1', caption: 'CARDS' },
  { beat: 'DEAL', color: 'wild', corner: 'W', center: 'DEAL', caption: '7 CARDS EACH' },
]

/**
 * 3. ROUND_STARTING (`Round 1 / 2 / 3` Start — Card-First Swiss-Poster Spectacle!)
 *
 * - NO generic browser-window modal box!
 * - Giant bold geometric headline (`ROUND 3 · BEGIN!`) framed above a real fanned UNO card stack
 * - Center hero 5:7 `<UnoCard>` flips through actual UNO number cards:
 *   `3` (Red) -> `2` (Blue) -> `1` (Green) -> bold tilted `DEAL` Wild Card (4-quadrant emblem)
 * - Crisp warm-paper ribbon underneath showing the active format (`1V1 + CHEERING SQUAD`),
 *   high-contrast projector instructions, and `<TeamCardChip>` strip for any resting Bye team.
 */
export function RoundStartingStinger({ event, durationMs, reduced = false, sfxEnabled = false }) {
  const roundNum = Number(event.roundNumber) || 1
  const roundIndex = String(roundNum).padStart(2, '0')
  const byeTeams = Array.isArray(event.meta?.byeTeams) ? event.meta.byeTeams : []
  const [beatIdx, setBeatIdx] = useState(() => (reduced ? 3 : 0))
  const sfxRef = useRef(sfxEnabled)
  useEffect(() => {
    sfxRef.current = sfxEnabled
  }, [sfxEnabled])

  useEffect(() => {
    if (reduced) return undefined
    // Keep 3 -> 2 -> 1 -> DEAL punchy (~850ms/beat) so DEAL & seating copy stay readable for the rest of the 10s hold
    const stepMs = Math.min(900, Math.max(450, Math.floor((durationMs * 0.28) / 3)))
    const timers = [1, 2, 3].map((nextBeat) =>
      window.setTimeout(() => {
        setBeatIdx(nextBeat)
        if (sfxRef.current) {
          if (nextBeat === 3) playDealAccent()
          else playCardSnapTick()
        }
      }, nextBeat * stepMs),
    )
    if (sfxRef.current) playCardSnapTick()
    return () => timers.forEach((t) => window.clearTimeout(t))
  }, [event.id, durationMs, reduced])

  const activeCard = COUNTDOWN_CARDS[beatIdx] ?? COUNTDOWN_CARDS[3]
  const isDeal = activeCard.beat === 'DEAL'

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.94 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ y: 36, opacity: 0 }}
      transition={{ duration: 0.42, ease: CEREMONY_EASE }}
      className="flex w-full max-w-4xl flex-col items-center text-center"
    >
      {/* Top Swiss-Poster Title Lockup */}
      <div className="mb-1 flex items-center gap-2">
        <span className="rounded-md border-2 border-[#18181B] bg-[#F5C400] px-3 py-0.5 font-mono text-xs font-extrabold uppercase tracking-[0.16em] text-[#18181B] shadow-[2px_2px_0_0_#18181B]">
          ROUND {roundIndex} · LIVE MATCHPLAY
        </span>
      </div>

      <div className="mt-1 overflow-hidden">
        <motion.h2
          initial={{ y: '108%' }}
          animate={{ y: '0%' }}
          transition={{ duration: 0.44, ease: EDITORIAL_EASE }}
          className="font-card text-5xl uppercase leading-[0.98] tracking-tight text-[#FAF8F2] sm:text-6xl xl:text-7xl"
          style={{ textShadow: '4px 4px 0 #18181B' }}
        >
          ROUND {roundNum} · BEGIN!
        </motion.h2>
      </div>

      {/* Center Hero: Real 5:7 Animated UNO Card fanned in front of 3 muted companion cards */}
      <div className="relative my-6 flex h-72 w-full max-w-lg items-center justify-center sm:my-7 sm:h-80">
        <CardFanBackdrop
          size="lg"
          muted
          cards={[
            { color: 'red', corner: roundIndex, center: roundIndex, x: -118, y: 18, rotate: -16 },
            { color: 'yellow', corner: '⇄', center: '⇄', x: -56, y: 8, rotate: -7 },
            { color: 'blue', corner: '+2', center: '+2', x: 108, y: 16, rotate: 15 },
          ]}
        />

        {/* Hero Flipping Countdown UNO Card (`3` Red -> `2` Blue -> `1` Green -> `DEAL` Wild) */}
        <div className="relative z-20" style={{ perspective: 1100 }}>
          <AnimatePresence mode="wait">
            <motion.div
              key={`${event.id}-uno-beat-${activeCard.beat}`}
              initial={reduced ? { opacity: 0 } : { rotateY: -90, scale: 0.88, rotate: -5 }}
              animate={
                reduced
                  ? { opacity: 1 }
                  : { rotateY: 0, scale: isDeal ? 1.07 : 1, rotate: isDeal ? -3 : 0 }
              }
              exit={reduced ? { opacity: 0 } : { rotateY: 90, scale: 0.9 }}
              transition={cardSnap}
            >
              <UnoCard
                color={activeCard.color}
                corner={isDeal ? roundIndex : activeCard.corner}
                center={activeCard.center}
                caption={activeCard.caption}
                size="lg"
              />
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* Crisp Warm-Paper Poster Ribbon Underneath: Format + High-Contrast Copy + Resting Team Card Chip */}
      <motion.div
        initial={{ y: 18, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.14, ...cardDeal }}
        className="w-full max-w-2xl overflow-hidden rounded-2xl border-2 border-[#18181B] bg-[#FAF8F2] text-[#18181B] shadow-[6px_6px_0_0_#18181B]"
      >
        <div className="flex flex-col items-center gap-3 px-5 py-4 sm:px-7 sm:py-5">
          {event.formatBadge?.label && (
            <span className="inline-flex items-center gap-2 rounded-md border-[1.5px] border-[#18181B] bg-[#F2EFE9] px-3.5 py-1 font-mono text-xs font-extrabold uppercase tracking-[0.14em] text-[#18181B]">
              <WildCardEmblem className="size-4" />
              {event.formatBadge.label}
            </span>
          )}

          <p className="font-display text-lg font-extrabold leading-snug text-[#18181B] sm:text-2xl">
            {event.subtitle || 'Find your alternating seat and deal 7 cards each.'}
          </p>

          {byeTeams.length > 0 && (
            <div className="mt-0.5 flex flex-wrap items-center justify-center gap-2.5 rounded-xl border-[1.5px] border-[#18181B] bg-[#F5C400]/25 px-4 py-2">
              {byeTeams.map((tm) => (
                <TeamCardChip key={tm.id ?? tm.name} team={tm} size="md" pill surface="paper" />
              ))}
              <span className="font-mono text-xs font-extrabold uppercase tracking-[0.12em] text-[#18181B] sm:text-sm">
                — Resting / Cheering Squad
              </span>
            </div>
          )}
        </div>

        <CountdownRule durationMs={durationMs} tone="ink" />
      </motion.div>
    </motion.div>
  )
}
