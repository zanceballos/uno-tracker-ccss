import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion, useAnimate } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import {
  CEREMONY_EASE,
  EDITORIAL_EASE,
  EDITORIAL_TOKENS,
  TIMINGS,
  cardDeal,
  cardSnap,
} from '../../lib/motion'
import { computeTeamStandingsStats } from '../../logic/ranking'
import { formatTeamHeading } from '../../logic/teamName'
import { resolveTeamColor } from '../teamColors'
import UnoCard from '../uno/UnoCard'
import { RollingNumber } from './TactilePrimitives'
import { useMotionPref } from './motionContext'

/** Deterministic pseudo-random helper so confetti trajectories stay pure across renders. */
function seeded(index, salt) {
  const x = Math.sin((index + 1) * 12.9898 + salt * 78.233) * 43758.5453
  return x - Math.floor(x)
}

/**
 * Lightweight physics-styled geometric card-confetti burst (42 flat matte UNO mini-cards / slivers
 * with crisp #18181B ink outlines). Only GPU transforms + opacity, unmounted cleanly on exit/replay.
 */
function CardConfettiBurst({ runKey, active }) {
  const particles = useMemo(() => {
    const colors = EDITORIAL_TOKENS.confettiColors
    return Array.from({ length: TIMINGS.projector.confettiCount }, (_, i) => {
      const angle = (i / TIMINGS.projector.confettiCount) * Math.PI * 2 + (seeded(i, 1) - 0.5) * 0.45
      const radiusX = 160 + seeded(i, 2) * 340
      const peakY = -(120 + seeded(i, 3) * 260)
      const endY = 300 + seeded(i, 4) * 320
      const isCard = i % 3 !== 0
      return {
        id: i,
        color: colors[i % colors.length],
        width: isCard ? 16 : 11,
        height: isCard ? 22 : 7,
        radius: isCard ? 3 : 1,
        tx: Math.cos(angle) * radiusX,
        midX: Math.cos(angle) * (radiusX * 0.65),
        peakY,
        endY,
        rotStart: (seeded(i, 5) - 0.5) * 90,
        rotEnd: (seeded(i, 6) > 0.5 ? 1 : -1) * (240 + seeded(i, 7) * 340),
        delay: seeded(i, 8) * 0.24,
        duration: 2.3 + seeded(i, 9) * 1.15,
      }
    })
  }, [])

  if (!active) return null

  return (
    <div
      key={`confetti-${runKey}`}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-20 overflow-hidden"
    >
      {particles.map((p) => (
        <motion.span
          key={p.id}
          initial={{
            x: 0,
            y: 0,
            rotate: p.rotStart,
            scale: 0.3,
            opacity: 0,
          }}
          animate={{
            x: [0, p.midX, p.tx],
            y: [0, p.peakY, p.endY],
            rotate: [p.rotStart, p.rotEnd * 0.5, p.rotEnd],
            scale: [0.3, 1.05, 0.9],
            opacity: [0, 1, 1, 0],
          }}
          transition={{
            duration: p.duration,
            delay: p.delay,
            times: [0, 0.34, 1],
            ease: [0.18, 0.88, 0.32, 1],
            opacity: {
              duration: p.duration,
              delay: p.delay,
              times: [0, 0.14, 0.72, 1],
            },
          }}
          style={{
            position: 'absolute',
            left: '50%',
            top: '44%',
            width: p.width,
            height: p.height,
            borderRadius: p.radius,
            backgroundColor: p.color,
            border: '1.5px solid #18181B',
            boxShadow: '1.5px 1.5px 0 0 rgba(24,24,27,0.7)',
          }}
        />
      ))}
    </div>
  )
}

/**
 * 4-Act Theatrical "Champion Crown Ceremony" powered by Framer Motion's `useAnimate()`.
 *
 * Act 1 (0.0s – 0.8s): Matte charcoal diagonal split curtains sweep inward, revealing drifting serif watermark.
 * Act 2 (0.8s – 2.5s): Giant matte finalist cards deal face-down, brisk shuffle, sequential rank peel-away & Top-2 heartbeat.
 * Act 3 (2.5s – 3.7s): Winning card 3D rotateY flip (180 -> 0) + radial UNO color flood + monoline SVG crown pathLength draw.
 * Act 4 (3.7s+):       Geometric card-confetti burst + masked italic serif headline + sheen sweep + player tickets & rolling stats.
 */
export default function ChampionCeremony({
  open,
  session,
  rankedTeams = [],
  scores = {},
  onClose,
}) {
  const { reduced } = useMotionPref()
  const navigate = useNavigate()
  const [scope, animate] = useAnimate()
  const [runKey, setRunKey] = useState(0)
  const [act, setAct] = useState(1) // 1 | 2 | 3 | 4
  const [confettiLive, setConfettiLive] = useState(false)
  const [sheenTriggered, setSheenTriggered] = useState(false)
  const [crownDrawn, setCrownDrawn] = useState(false)
  const cancelledRef = useRef(false)

  const finalists = useMemo(() => rankedTeams.slice(0, 3), [rankedTeams])
  const champion = finalists[0] ?? null
  const runnerUp = finalists[1] ?? null
  const thirdPlace = finalists[2] ?? null
  const championId = champion?.id ?? null
  const hasRunnerUp = Boolean(runnerUp)
  const hasThirdPlace = Boolean(thirdPlace)

  const champColor = useMemo(
    () => (champion ? resolveTeamColor(champion) : resolveTeamColor('yellow')),
    [champion],
  )
  const isLightFlood = champColor.token === 'yellow' || champColor.token === 'silver' || champColor.token === 'teal'
  const floodInk = isLightFlood ? '#18181B' : '#FFFFFF'
  const floodSubInk = isLightFlood ? 'rgba(24,24,27,0.74)' : 'rgba(255,255,255,0.82)'

  const teamStats = useMemo(() => {
    if (!champion) return { wins: 0, played: 0 }
    const all = computeTeamStandingsStats(rankedTeams, scores, session)
    return all[champion.id] ?? { wins: 0, played: 0 }
  }, [champion, rankedTeams, scores, session])

  const finalPoints = champion ? (champion.points ?? 0) + (champion.finalAward ?? 0) : 0
  const firstPlaces = teamStats.wins + (champion?.finalAward === 3 ? 1 : 0)
  const fairPlayLabel = champion?.members?.length ? `${champion.members.length} Active` : 'Verified'

  const skipToPodium = useCallback(() => {
    cancelledRef.current = true
    setAct(4)
    setCrownDrawn(true)
    setSheenTriggered(true)
    setConfettiLive(true)

    if (!scope.current) return
    const safeSet = (sel, props) => {
      if (scope.current?.querySelector(sel)) {
        try {
          animate(sel, props, { duration: 0.28, ease: EDITORIAL_EASE })
        } catch {
          /* ignore cancelled animations on unmount */
        }
      }
    }
    safeSet('[data-curtain-left]', { clipPath: 'polygon(0 0, 56% 0, 46% 100%, 0 100%)' })
    safeSet('[data-curtain-right]', { clipPath: 'polygon(54% 0, 100% 0, 100% 100%, 44% 100%)' })
    safeSet('[data-card-third]', { opacity: 0, x: -240, y: 80, scale: 0.78 })
    safeSet('[data-card-second]', { opacity: 0, x: 240, y: 60, scale: 0.82 })
    safeSet('[data-card-champ-wrap]', { opacity: 1, x: 0, y: 0, scale: 1, rotate: 0 })
    safeSet('[data-card-champ-flip]', { rotateY: 0 })
    safeSet('[data-color-flood]', { clipPath: 'circle(150% at 50% 50%)', opacity: 1 })
  }, [animate, scope])

  const replay = useCallback(() => {
    cancelledRef.current = true
    setConfettiLive(false)
    setSheenTriggered(false)
    setCrownDrawn(false)
    setAct(1)
    setRunKey((k) => k + 1)
  }, [])

  // Keyboard Escape handler
  useEffect(() => {
    if (!open) return undefined
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  // Main 4-Act `useAnimate` Choreography Timeline
  useEffect(() => {
    if (!open || !championId) return undefined
    cancelledRef.current = false

    const isAborted = () => cancelledRef.current || !scope.current
    const step = async (selector, keyframes, options) => {
      if (isAborted()) return
      if (!scope.current?.querySelector(selector)) return
      try {
        await animate(selector, keyframes, options)
      } catch {
        /* ignore cancelled animations on unmount */
      }
    }
    const wait = (ms) =>
      new Promise((resolve) => {
        const id = window.setTimeout(resolve, ms)
        timers.push(id)
      })
    const timers = []

    if (reduced) {
      const id = window.setTimeout(() => skipToPodium(), 30)
      timers.push(id)
      return () => {
        cancelledRef.current = true
        timers.forEach((t) => window.clearTimeout(t))
      }
    }

    const runSequence = async () => {
      // Reset starting poses instantaneously
      await Promise.all([
        step('[data-curtain-left]', { clipPath: 'polygon(0 0, 0 0, 0 100%, 0 100%)' }, { duration: 0 }),
        step('[data-curtain-right]', { clipPath: 'polygon(100% 0, 100% 0, 100% 100%, 100% 100%)' }, { duration: 0 }),
        step('[data-color-flood]', { clipPath: 'circle(0% at 50% 50%)', opacity: 0.98 }, { duration: 0 }),
        step('[data-card-champ-wrap]', { opacity: 0, y: -140, x: 0, rotate: -4, scale: 0.88 }, { duration: 0 }),
        step('[data-card-champ-flip]', { rotateY: 180 }, { duration: 0 }),
        step('[data-card-second]', { opacity: 0, y: -140, x: 150, rotate: 6, scale: 0.86 }, { duration: 0 }),
        step('[data-card-third]', { opacity: 0, y: -140, x: -150, rotate: -6, scale: 0.86 }, { duration: 0 }),
      ])
      if (isAborted()) return

      // ─── ACT 1: The Dramatic Curtain (0.0s – 0.8s) ─────────────────────
      setAct(1)
      await Promise.all([
        step(
          '[data-curtain-left]',
          { clipPath: 'polygon(0 0, 56% 0, 46% 100%, 0 100%)' },
          { duration: 0.72, ease: CEREMONY_EASE },
        ),
        step(
          '[data-curtain-right]',
          { clipPath: 'polygon(54% 0, 100% 0, 100% 100%, 44% 100%)' },
          { duration: 0.72, ease: CEREMONY_EASE },
        ),
      ])
      if (isAborted()) return

      // ─── ACT 2: Finalist Card Shuffle & Elimination Suspense (0.8s – 2.5s) ──
      setAct(2)
      // Deal finalist cards face-down
      await Promise.all([
        step('[data-card-third]', { opacity: 1, y: 10, x: -155, rotate: -6, scale: 0.92 }, { ...cardDeal, delay: 0 }),
        step('[data-card-champ-wrap]', { opacity: 1, y: 0, x: 0, rotate: -1, scale: 0.96 }, { ...cardDeal, delay: 0.08 }),
        step('[data-card-second]', { opacity: 1, y: 10, x: 155, rotate: 6, scale: 0.92 }, { ...cardDeal, delay: 0.16 }),
      ])
      if (isAborted()) return

      // Brisk tactile sideways shuffle
      await Promise.all([
        step('[data-card-third]', { x: [-155, 65, -145], rotate: [-6, 4, -5] }, { duration: 0.52, ease: EDITORIAL_EASE }),
        step('[data-card-champ-wrap]', { x: [0, -70, 55, 0], rotate: [-1, -5, 4, 0] }, { duration: 0.56, ease: EDITORIAL_EASE }),
        step('[data-card-second]', { x: [155, -55, 145], rotate: [6, -4, 5] }, { duration: 0.52, ease: EDITORIAL_EASE }),
      ])
      if (isAborted()) return

      // Peel away 3rd place calmly
      if (hasThirdPlace) {
        await step(
          '[data-card-third]',
          { x: -260, y: 54, rotate: -14, scale: 0.8, opacity: 0 },
          { duration: 0.42, ease: EDITORIAL_EASE },
        )
        if (isAborted()) return
      }

      // Heartbeat scale pulse on Top 2
      await Promise.all([
        step(
          '[data-card-champ-wrap]',
          { x: hasRunnerUp ? -78 : 0, scale: [0.96, 1.045, 0.98, 1.055, 1] },
          { duration: 0.62, ease: 'easeInOut' },
        ),
        step(
          '[data-card-second]',
          { x: 96, scale: [0.92, 1.01, 0.95, 1.02, 0.94] },
          { duration: 0.62, ease: 'easeInOut' },
        ),
      ])
      if (isAborted()) return

      // Peel away 2nd place & snap Champion card dead-center
      await Promise.all([
        step(
          '[data-card-second]',
          { x: 270, y: 48, rotate: 14, scale: 0.8, opacity: 0 },
          { duration: 0.36, ease: EDITORIAL_EASE },
        ),
        step(
          '[data-card-champ-wrap]',
          { x: 0, y: 0, rotate: 0, scale: 1.04 },
          { ...cardSnap },
        ),
      ])
      if (isAborted()) return

      // ─── ACT 3: Radial Color Flood & 3D Card Flip (2.5s – 3.7s) ────────
      setAct(3)
      setCrownDrawn(true)
      await Promise.all([
        step(
          '[data-card-champ-flip]',
          { rotateY: 0 },
          { duration: 0.88, ease: CEREMONY_EASE },
        ),
        step(
          '[data-card-champ-wrap]',
          { scale: 1 },
          { duration: 0.88, ease: CEREMONY_EASE },
        ),
        step(
          '[data-color-flood]',
          { clipPath: 'circle(150% at 50% 50%)', opacity: 1 },
          { duration: 0.95, delay: 0.08, ease: CEREMONY_EASE },
        ),
      ])
      if (isAborted()) return

      await wait(160)
      if (isAborted()) return

      // ─── ACT 4: Geometric Card-Confetti & Player Roll Call (3.7s+) ──────
      setAct(4)
      setConfettiLive(true)
      setSheenTriggered(true)
    }

    runSequence()

    return () => {
      cancelledRef.current = true
      timers.forEach((t) => window.clearTimeout(t))
    }
  }, [open, runKey, championId, hasRunnerUp, hasThirdPlace, reduced, animate, scope, skipToPodium])

  return (
    <AnimatePresence>
      {open && champion && (
        <motion.div
          ref={scope}
          key="champion-ceremony-overlay"
          role="dialog"
          aria-modal="true"
          aria-label={`Champion Crown Ceremony — ${formatTeamHeading(champion.name)}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, pointerEvents: 'none' }}
          transition={{ duration: 0.28, ease: EDITORIAL_EASE }}
          className="fixed inset-0 z-[70] flex flex-col items-center justify-center overflow-hidden bg-[#0E0E0D] text-white"
        >
          {/* Act 1: Opposing Diagonal Matte Charcoal Split Curtains */}
          <div
            data-curtain-left
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{ backgroundColor: EDITORIAL_TOKENS.charcoal }}
          />
          <div
            data-curtain-right
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{ backgroundColor: EDITORIAL_TOKENS.charcoal }}
          />

          {/* Act 3: Bold Matte UNO-Colored Radial Flood */}
          <div
            data-color-flood
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              backgroundColor: champColor.hex,
              clipPath: 'circle(0% at 50% 50%)',
            }}
          />

          {/* Oversized Drifting Bold UNO Watermark */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 overflow-hidden whitespace-nowrap select-none"
          >
            <motion.div
              animate={reduced ? { x: 0 } : { x: ['0%', '-50%'] }}
              transition={reduced ? { duration: 0 } : { duration: 24, repeat: Infinity, ease: 'linear' }}
              className="inline-flex gap-14 font-card text-[18vw] uppercase leading-none tracking-tight sm:text-[14vw]"
              style={{
                color: act >= 3
                  ? (isLightFlood ? 'rgba(24,24,27,0.08)' : 'rgba(255,255,255,0.09)')
                  : 'rgba(255,255,255,0.045)',
              }}
            >
              <span>CHAMPION · {(session?.name ?? 'UNO NIGHT').toUpperCase()}</span>
              <span>CHAMPION · {(session?.name ?? 'UNO NIGHT').toUpperCase()}</span>
            </motion.div>
          </div>

          {/* Act 4: Geometric Card-Confetti Burst */}
          <CardConfettiBurst runKey={runKey} active={confettiLive && !reduced} />

          {/* Main Stage Center */}
          <div className="relative z-10 flex w-full max-w-4xl flex-col items-center px-4 pb-24 pt-10 text-center">
            {/* Act 1/2 Suspense Caption */}
            <AnimatePresence mode="wait">
              {act < 3 && (
                <motion.div
                  key={`caption-act-${act}`}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.28, ease: EDITORIAL_EASE }}
                  className="mb-6"
                >
                  <span className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-uno-black/90 px-4 py-1.5 font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-uno-yellow">
                    {act === 1 ? 'GRAND FINAL COMPLETE' : 'REVEALING THE CHAMPION…'}
                  </span>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Act 3/4 Monoline SVG Crown Drawing Above Card */}
            <div className="mb-3 flex h-12 items-end justify-center">
              {crownDrawn && (
                <motion.svg
                  key={`crown-${runKey}`}
                  viewBox="0 0 72 44"
                  className="h-11 w-16"
                  fill="none"
                  initial={{ scale: 0.85, y: 8 }}
                  animate={{ scale: [0.85, 1.12, 1], y: [8, -4, 0] }}
                  transition={{ duration: 0.65, delay: 0.3, ease: CEREMONY_EASE }}
                  aria-hidden="true"
                >
                  <motion.path
                    d="M8 36 L4 12 L22 24 L36 6 L50 24 L68 12 L64 36 Z"
                    stroke={floodInk}
                    strokeWidth="2.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.72, delay: 0.12, ease: EDITORIAL_EASE }}
                  />
                  <motion.path
                    d="M10 41 H62"
                    stroke={floodInk}
                    strokeWidth="2.8"
                    strokeLinecap="round"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.4, delay: 0.55, ease: EDITORIAL_EASE }}
                  />
                </motion.svg>
              )}
            </div>

            {/* Finalist Cards Arena — Authentic 5:7 Vertical UNO Cards */}
            <div className="relative flex h-68 w-full max-w-xl items-center justify-center sm:h-76">
              {/* 3rd Place Face-Down UNO Card */}
              {thirdPlace && (
                <div data-card-third className="absolute">
                  <UnoCard faceDown caption="FINALIST" size="md" />
                </div>
              )}

              {/* 2nd Place Face-Down UNO Card */}
              {runnerUp && (
                <div data-card-second className="absolute">
                  <UnoCard faceDown caption="FINALIST" size="md" />
                </div>
              )}

              {/* Winning Champion 3D Flip 5:7 UNO Card */}
              <div
                data-card-champ-wrap
                style={{ perspective: 1200 }}
                className="relative z-10 aspect-[5/7] w-44 sm:w-48"
              >
                <div
                  data-card-champ-flip
                  style={{ transformStyle: 'preserve-3d' }}
                  className="relative h-full w-full"
                >
                  {/* Back Face (shown during Act 2 shuffle) */}
                  <div
                    style={{
                      backfaceVisibility: 'hidden',
                      WebkitBackfaceVisibility: 'hidden',
                      transform: 'rotateY(180deg)',
                    }}
                    className="absolute inset-0"
                  >
                    <UnoCard faceDown caption="FINAL" size="lg" className="w-full" />
                  </div>

                  {/* Front Face (revealed in Act 3) */}
                  <div
                    style={{
                      backfaceVisibility: 'hidden',
                      WebkitBackfaceVisibility: 'hidden',
                    }}
                    className="relative h-full w-full overflow-hidden rounded-[22px]"
                  >
                    <UnoCard
                      color={champColor.token}
                      hex={champColor.hex}
                      corner="★"
                      size="lg"
                      className="w-full"
                    >
                      <div className="flex aspect-[3/4] w-[86%] -rotate-[14deg] flex-col items-center justify-center rounded-[50%] border-2 border-[#18181B] bg-[#FAF8F2] px-2.5 text-center shadow-[3px_3px_0_0_rgba(24,24,27,0.35)]">
                        <span className="rotate-[14deg] font-mono text-[9px] font-extrabold uppercase tracking-[0.12em] text-[#52525B]">
                          #01 CHAMPION
                        </span>
                        <span className="mt-0.5 rotate-[14deg] line-clamp-2 font-display text-lg font-extrabold leading-tight text-[#18181B]">
                          {champion.name}
                        </span>
                        <span className="mt-1 rotate-[14deg] font-card text-2xl leading-none tabular-nums text-[#18181B]">
                          {finalPoints}
                          <span className="ml-0.5 font-mono text-[9px] font-extrabold text-[#52525B]">PTS</span>
                        </span>
                      </div>
                    </UnoCard>

                    {/* Single subtle diagonal matte sheen sweep in Act 4 */}
                    {sheenTriggered && !reduced && (
                      <motion.span
                        aria-hidden="true"
                        initial={{ x: '-160%', skewX: -22 }}
                        animate={{ x: '280%', skewX: -22 }}
                        transition={{ duration: 0.95, delay: 0.15, ease: EDITORIAL_EASE }}
                        className="pointer-events-none absolute inset-y-0 left-0 z-20 w-16 bg-white/50"
                      />
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Act 4: Bold Masked Champion Headline + Player Ticket Chips + Rolling Stats */}
            <AnimatePresence>
              {act >= 4 && (
                <motion.div
                  key={`act4-details-${runKey}`}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.35, ease: EDITORIAL_EASE }}
                  className="mt-5 flex w-full flex-col items-center"
                >
                  <p
                    className="font-mono text-xs font-extrabold uppercase tracking-[0.2em]"
                    style={{ color: floodSubInk }}
                  >
                    TOURNAMENT CHAMPION · {session?.name ?? 'UNO NIGHT'}
                  </p>

                  {/* Masked Bold Display Headline */}
                  <div className="mt-1 overflow-hidden">
                    <motion.h2
                      initial={{ y: '108%' }}
                      animate={{ y: '0%' }}
                      transition={{ duration: 0.56, ease: EDITORIAL_EASE }}
                      className="font-card text-4xl uppercase leading-[1.02] tracking-tight sm:text-6xl xl:text-7xl"
                      style={{
                        color: floodInk,
                        textShadow: isLightFlood ? '3px 3px 0 rgba(255,255,255,0.55)' : '4px 4px 0 #18181B',
                      }}
                    >
                      {formatTeamHeading(champion.name)}
                    </motion.h2>
                  </div>

                  {/* Staggered Winning Player Name Ticket Chips */}
                  {champion.members?.length > 0 && (
                    <motion.ul
                      initial="hidden"
                      animate="visible"
                      variants={{
                        hidden: {},
                        visible: { transition: { staggerChildren: 0.08, delayChildren: 0.16 } },
                      }}
                      className="mt-4 flex flex-wrap items-center justify-center gap-2"
                    >
                      {champion.members.map((member, idx) => (
                        <motion.li
                          key={`${member}-${idx}`}
                          variants={{
                            hidden: { opacity: 0, y: 14, scale: 0.92 },
                            visible: { opacity: 1, y: 0, scale: 1, transition: cardDeal },
                          }}
                          style={{
                            backgroundColor: EDITORIAL_TOKENS.paper,
                            color: EDITORIAL_TOKENS.ink,
                            boxShadow: '3px 3px 0 0 #18181B',
                          }}
                          className="inline-flex items-center gap-2 rounded-xl border-[1.5px] border-[#18181B] px-3.5 py-1.5 text-sm font-bold sm:text-base"
                        >
                          <span className="font-mono text-[10px] font-extrabold tabular-nums text-[#52525B]">
                            {String(idx + 1).padStart(2, '0')}
                          </span>
                          <span>{member}</span>
                        </motion.li>
                      ))}
                    </motion.ul>
                  )}

                  {/* Rolling Odometer Stats Strip: Final Points / 1st Places / Fair Play */}
                  <motion.dl
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.34, duration: 0.45, ease: EDITORIAL_EASE }}
                    style={{
                      backgroundColor: EDITORIAL_TOKENS.paper,
                      color: EDITORIAL_TOKENS.ink,
                      boxShadow: '5px 5px 0 0 #18181B',
                    }}
                    className="mt-5 grid w-full max-w-lg grid-cols-3 divide-x divide-dashed divide-[#18181B]/25 rounded-2xl border-2 border-[#18181B] py-3"
                  >
                    <div className="px-3 text-center">
                      <dt className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-[#52525B]">
                        Final Points
                      </dt>
                      <dd className="mt-1 font-mono text-2xl font-extrabold tabular-nums sm:text-3xl">
                        <RollingNumber value={finalPoints} />
                      </dd>
                    </div>
                    <div className="px-3 text-center">
                      <dt className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-[#52525B]">
                        1st Places
                      </dt>
                      <dd className="mt-1 font-mono text-2xl font-extrabold tabular-nums sm:text-3xl">
                        <RollingNumber value={firstPlaces} />
                      </dd>
                    </div>
                    <div className="px-3 text-center">
                      <dt className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-[#52525B]">
                        Fair Play
                      </dt>
                      <dd className="mt-1 font-display text-lg font-extrabold leading-9 sm:text-xl">
                        {fairPlayLabel}
                      </dd>
                    </div>
                  </motion.dl>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Minimal Bottom Ceremony Controls Pill */}
          <div className="fixed inset-x-0 bottom-5 z-30 flex justify-center px-4">
            <motion.div
              initial={{ y: 24, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.25, ...cardSnap }}
              className="flex flex-wrap items-center justify-center gap-1.5 rounded-full border-2 border-[#18181B] bg-[#FAF8F2] p-1.5 text-[#18181B] shadow-[4px_4px_0_0_#18181B]"
            >
              <motion.button
                type="button"
                whileHover={{ y: -1 }}
                whileTap={{ y: 1, scale: 0.97 }}
                transition={cardSnap}
                onClick={replay}
                className="inline-flex h-8 cursor-pointer items-center rounded-full border border-[#18181B]/25 bg-white px-3.5 font-mono text-[11px] font-bold uppercase tracking-[0.08em] text-[#18181B] transition-colors hover:border-[#18181B]"
              >
                Replay Ceremony
              </motion.button>

              {act < 4 && (
                <motion.button
                  type="button"
                  whileHover={{ y: -1 }}
                  whileTap={{ y: 1, scale: 0.97 }}
                  transition={cardSnap}
                  onClick={skipToPodium}
                  className="inline-flex h-8 cursor-pointer items-center rounded-full border border-[#18181B] bg-[#FFDE00] px-3.5 font-mono text-[11px] font-extrabold uppercase tracking-[0.08em] text-[#18181B]"
                >
                  Skip to Podium
                </motion.button>
              )}

              <motion.button
                type="button"
                whileHover={{ y: -1 }}
                whileTap={{ y: 1, scale: 0.97 }}
                transition={cardSnap}
                onClick={() => {
                  onClose?.()
                  navigate('/hall-of-fame')
                }}
                className="inline-flex h-8 cursor-pointer items-center rounded-full border border-[#18181B] bg-[#18181B] px-3.5 font-mono text-[11px] font-bold uppercase tracking-[0.08em] text-[#FAF8F2]"
              >
                Open 3D Hall of Fame →
              </motion.button>

              <motion.button
                type="button"
                whileHover={{ y: -1 }}
                whileTap={{ y: 1, scale: 0.97 }}
                transition={cardSnap}
                onClick={onClose}
                className="inline-flex h-8 cursor-pointer items-center rounded-full px-3 font-mono text-[11px] font-bold uppercase tracking-[0.08em] text-[#52525B] transition-colors hover:bg-[#18181B]/10 hover:text-[#18181B]"
              >
                Close
              </motion.button>
            </motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
