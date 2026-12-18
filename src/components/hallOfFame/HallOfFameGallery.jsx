import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import use3DPref from '../../hooks/use3DPref'
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  CrownIcon,
  MaximizeIcon,
  TrophyIcon,
  TvIcon,
} from '../Icons'
import WebGLErrorBoundary from '../three/WebGLErrorBoundary'
import HallOfFameModal from './HallOfFameModal'
import { buildChampionExhibits } from './buildExhibits'
import { getEditorialPalette } from './textures'

// Lazy-load the WebGL / R3F Canvas bundle so non-gallery pages never pay Three.js/R3F startup cost
const HallOfFameCanvas = lazy(() => import('./HallOfFameCanvas'))

function GalleryLoadingState() {
  return (
    <div className="flex h-full w-full flex-col items-center justify-center bg-uno-black px-6 text-center text-white">
      <div className="flex items-center gap-1.5">
        <span className="size-2.5 animate-pulse rounded-full bg-uno-red" />
        <span className="size-2.5 animate-pulse rounded-full bg-uno-yellow [animation-delay:120ms]" />
        <span className="size-2.5 animate-pulse rounded-full bg-uno-green [animation-delay:240ms]" />
        <span className="size-2.5 animate-pulse rounded-full bg-uno-blue [animation-delay:360ms]" />
      </div>
      <p className="mt-3 font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-ink-muted">
        Loading 3D Hall of Fame…
      </p>
    </div>
  )
}

function FallbackCardStrip({ exhibits, activeIndex, onSelect, onStep }) {
  const active = exhibits[activeIndex] ?? exhibits[0]

  return (
    <div className="flex h-full w-full flex-col items-center justify-center bg-uno-black px-6 pb-20 pt-16 text-white">
      <div className="flex w-full max-w-2xl items-center justify-center gap-4">
        {exhibits.map((ex, i) => {
          const isCurrent = i === activeIndex
          const p = getEditorialPalette(ex.color)
          return (
            <button
              key={ex.id}
              type="button"
              onClick={() => {
                onStep(i)
                onSelect(i)
              }}
              className={`group relative flex aspect-[4/5] w-44 shrink-0 cursor-pointer flex-col justify-between rounded-2xl border-2 border-white bg-uno-card p-3.5 text-left transition sm:w-52 ${
                isCurrent
                  ? 'scale-105 shadow-[5px_5px_0_0_rgba(255,255,255,0.22)]'
                  : 'hidden opacity-60 hover:opacity-100 sm:flex'
              }`}
            >
              <div className="h-2 w-full rounded-sm" style={{ backgroundColor: p.primary }} />
              <div className="my-auto py-3 text-center">
                <span className="inline-block rounded-md border border-white/25 bg-uno-black px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.1em] text-white">
                  {ex.sessionBadge}
                </span>
                <p className="mt-3 font-display text-2xl font-bold leading-tight text-white">
                  {ex.teamName}
                </p>
                <p className="mt-1 font-mono text-xs font-extrabold text-uno-yellow">
                  {ex.totalPoints} PTS
                </p>
              </div>
              <div className="border-t border-dashed border-white/15 pt-2 font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                {ex.dateLabel}
              </div>
            </button>
          )
        })}
      </div>
      <p className="mt-4 font-mono text-[11px] text-ink-muted">
        2D Archive View · {active?.teamName}
      </p>
    </div>
  )
}

function EmptyHallOfFame({ fullScreen = false }) {
  return (
    <section
      aria-label="UNO Tournament Hall of Fame"
      className={`uno-panel relative flex w-full flex-col items-center justify-center overflow-hidden rounded-2xl px-6 py-16 text-center text-white ${
        fullScreen ? 'min-h-[calc(100svh-2rem)]' : 'min-h-[380px]'
      }`}
    >
      {/* 4-color UNO top ribbon */}
      <div aria-hidden="true" className="absolute inset-x-0 top-0 grid h-1.5 grid-cols-4">
        <span className="bg-uno-red" />
        <span className="bg-uno-yellow" />
        <span className="bg-uno-green" />
        <span className="bg-uno-blue" />
      </div>

      <div className="flex size-16 items-center justify-center rounded-2xl border-2 border-white bg-uno-black shadow-[4px_4px_0_0_var(--color-uno-yellow)]">
        <TrophyIcon className="size-7 text-uno-yellow" />
      </div>

      <span className="uno-stamp mt-5">HALL OF FAME · 3D GALLERY</span>

      <h2 className="mt-3 font-display text-3xl font-bold leading-tight text-white sm:text-4xl">
        Awaiting Exhibit 01
      </h2>

      <p className="mt-2.5 max-w-md text-sm leading-relaxed text-ink-muted">
        No tournament sessions have been completed yet. Once the first UNO champion is crowned, their framed champion card and plaque will appear inside the 3D curved gallery.
      </p>

      <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
        <Link
          to="/"
          className="inline-flex h-9 items-center rounded-full border-2 border-uno-yellow bg-uno-yellow px-4 font-mono text-[11px] font-bold uppercase tracking-[0.08em] text-uno-black shadow-[2px_2px_0_0_#FFFFFF] transition hover:-translate-x-[1px] hover:-translate-y-[1px]"
        >
          Back to Tournament
        </Link>
        {fullScreen && (
          <Link
            to="/leaderboards"
            className="inline-flex h-9 items-center rounded-full border border-white/25 bg-uno-elevated px-4 font-mono text-[11px] font-bold uppercase tracking-[0.08em] text-white transition hover:border-white"
          >
            View Leaderboards
          </Link>
        )}
      </div>
    </section>
  )
}

/**
 * Interactive 3D Curved UNO Tournament Hall of Fame Gallery.
 * Matches the Black UNO design system natively inside Leaderboards or full-viewport on `/hall-of-fame`.
 */
export default function HallOfFameGallery({
  past = [],
  fullScreen = false,
  onToggleBrowserFullscreen = null,
  isBrowserFullscreen = false,
}) {
  const { enabled: pref3DEnabled } = use3DPref()
  const exhibits = useMemo(() => buildChampionExhibits(past), [past])
  const [activeIndex, setActiveIndex] = useState(0)
  const [selectedIndex, setSelectedIndex] = useState(null)
  const [autoTour, setAutoTour] = useState(false)
  const [contextLost, setContextLost] = useState(false)
  const handleContextLost = useCallback(() => setContextLost(true), [])
  const show3D = pref3DEnabled && !contextLost

  const targetProgressRef = useRef(0)

  const safeActiveIndex = Math.min(activeIndex, Math.max(0, exhibits.length - 1))
  const safeSelectedIndex =
    selectedIndex != null && selectedIndex < exhibits.length ? selectedIndex : null

  const activeExhibit = exhibits[safeActiveIndex] ?? null
  const selectedExhibit = safeSelectedIndex != null ? exhibits[safeSelectedIndex] : null

  const goToIndex = useCallback(
    (nextIdx) => {
      if (exhibits.length === 0) return
      const clamped = Math.max(0, Math.min(exhibits.length - 1, nextIdx))
      setAutoTour(false)
      targetProgressRef.current = clamped
      setActiveIndex(clamped)
      setSelectedIndex((prev) => (prev != null ? clamped : prev))
    },
    [exhibits.length],
  )

  const handleSelect = useCallback((idx) => {
    if (idx != null) {
      setAutoTour(false)
      targetProgressRef.current = idx
      setActiveIndex(idx)
    }
    setSelectedIndex(idx)
  }, [])

  const handleStopAutoTour = useCallback(() => {
    setAutoTour(false)
  }, [])

  const handleToggleAutoTour = useCallback(() => {
    setSelectedIndex(null)
    setAutoTour((v) => !v)
  }, [])

  // Keyboard navigation + auto-tour stepping when using 2D fallback
  useEffect(() => {
    if (show3D || exhibits.length <= 1) return undefined
    const onKey = (e) => {
      const tag = e.target?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA') return
      if (e.key === 'ArrowRight') goToIndex(safeActiveIndex + 1)
      else if (e.key === 'ArrowLeft') goToIndex(safeActiveIndex - 1)
      else if (e.key === 'Escape' && safeSelectedIndex != null) setSelectedIndex(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [show3D, exhibits.length, safeActiveIndex, safeSelectedIndex, goToIndex])

  useEffect(() => {
    if (show3D || !autoTour || exhibits.length <= 1) return undefined
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % exhibits.length)
    }, 4200)
    return () => window.clearInterval(timer)
  }, [show3D, autoTour, exhibits.length])

  if (exhibits.length === 0) {
    return <EmptyHallOfFame fullScreen={fullScreen} />
  }

  const activePalette = getEditorialPalette(activeExhibit?.color)

  const fallbackView = (
    <FallbackCardStrip
      exhibits={exhibits}
      activeIndex={safeActiveIndex}
      onSelect={handleSelect}
      onStep={goToIndex}
    />
  )

  return (
    <section
      aria-label="3D UNO Tournament Hall of Fame Gallery"
      className={`relative w-full overflow-hidden bg-uno-black text-white select-none ${
        fullScreen
          ? 'h-[100svh] rounded-none border-0'
          : 'uno-panel h-[540px] rounded-2xl sm:h-[600px] lg:h-[640px]'
      }`}
    >
      {/* 3D Curved Museum Canvas (lazy-loaded) */}
      <div className="absolute inset-0">
        {show3D ? (
          <WebGLErrorBoundary fallback={fallbackView} onError={handleContextLost}>
            <Suspense fallback={<GalleryLoadingState />}>
              <HallOfFameCanvas
                exhibits={exhibits}
                targetProgressRef={targetProgressRef}
                selectedIndex={safeSelectedIndex}
                autoTour={autoTour}
                onActiveIndexChange={setActiveIndex}
                onSelect={handleSelect}
                onStopAutoTour={handleStopAutoTour}
                onContextLost={handleContextLost}
              />
            </Suspense>
          </WebGLErrorBoundary>
        ) : (
          fallbackView
        )}
      </div>

      {/* Top Museum Header Overlay */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex flex-wrap items-start justify-between gap-2 p-3 sm:p-5">
        <div className="pointer-events-auto inline-flex items-center gap-2.5 rounded-xl border border-white/22 bg-uno-card/90 px-3.5 py-2 shadow-[3px_3px_0_0_rgba(255,255,255,0.12)] backdrop-blur-xs">
          <span className="inline-grid size-8 place-items-center rounded-lg border border-uno-black bg-uno-yellow text-uno-black shadow-[2px_2px_0_0_rgba(255,255,255,0.28)]">
            <CrownIcon className="size-4" />
          </span>
          <div>
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-ink-muted">
              UNO Tournament · 3D Gallery
            </p>
            <h2 className="font-display text-lg font-bold leading-tight text-white sm:text-xl">
              Hall of Fame
            </h2>
          </div>
        </div>

        <div className="pointer-events-auto flex items-center gap-2">
          <span className="hidden items-center gap-1.5 rounded-full border border-white/20 bg-uno-card/85 px-3 py-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.08em] text-ink-muted backdrop-blur-xs md:inline-flex">
            Drag · Scroll ⇄ · ← → · Click card
          </span>

          {fullScreen ? (
            <>
              {onToggleBrowserFullscreen && (
                <button
                  type="button"
                  onClick={onToggleBrowserFullscreen}
                  className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border border-white/30 bg-uno-elevated/95 px-3 font-mono text-[10px] font-bold uppercase tracking-[0.08em] text-white transition hover:border-white hover:bg-white hover:text-uno-black"
                >
                  <MaximizeIcon className="size-3.5" />
                  <span className="hidden sm:inline">{isBrowserFullscreen ? 'Exit Full' : 'Fullscreen'}</span>
                </button>
              )}
              <Link
                to="/leaderboards"
                className="inline-flex h-8 items-center rounded-full border-2 border-uno-yellow bg-uno-yellow px-3.5 font-mono text-[10px] font-bold uppercase tracking-[0.08em] text-uno-black shadow-[2px_2px_0_0_#FFFFFF] transition hover:-translate-x-[1px] hover:-translate-y-[1px]"
              >
                ← Leaderboards
              </Link>
            </>
          ) : (
            <Link
              to="/hall-of-fame"
              title="Open full-screen Projector Hall of Fame"
              className="inline-flex h-8 items-center gap-1.5 rounded-full border border-white/30 bg-uno-elevated/95 px-3 font-mono text-[10px] font-bold uppercase tracking-[0.08em] text-white shadow-[2px_2px_0_0_rgba(255,255,255,0.16)] transition hover:-translate-x-[1px] hover:-translate-y-[1px] hover:border-white"
            >
              <MaximizeIcon className="size-3.5 text-uno-yellow" />
              <span>Projector View</span>
            </Link>
          )}
        </div>
      </div>

      {/* Right-Side Framer Motion Detail Modal */}
      <HallOfFameModal
        exhibit={selectedExhibit}
        index={safeSelectedIndex ?? 0}
        total={exhibits.length}
        onClose={() => setSelectedIndex(null)}
        onPrev={() => goToIndex((safeSelectedIndex ?? 0) - 1)}
        onNext={() => goToIndex((safeSelectedIndex ?? 0) + 1)}
      />

      {/* Clean Bottom HUD Bar: Previous / Active Exhibit Pill / Next + Projector Auto-Tour Toggle */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex items-center justify-center p-3 sm:p-4">
        <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-1.5 rounded-full border-[1.5px] border-white/25 bg-uno-card/95 p-1.5 shadow-[4px_4px_0_0_rgba(255,255,255,0.12)] backdrop-blur-xs sm:gap-2">
          <button
            type="button"
            onClick={() => goToIndex(safeActiveIndex - 1)}
            disabled={safeActiveIndex <= 0}
            aria-label="Previous champion exhibit"
            className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-full border border-white/20 bg-uno-elevated px-3 font-mono text-[11px] font-bold uppercase tracking-[0.08em] text-white transition hover:border-white hover:bg-white hover:text-uno-black disabled:cursor-not-allowed disabled:opacity-35"
          >
            <ChevronLeftIcon className="size-4" />
            <span className="hidden sm:inline">Previous</span>
          </button>

          {/* Active champion pill — click to zoom & inspect details */}
          {activeExhibit && (
            <button
              type="button"
              onClick={() =>
                handleSelect(safeSelectedIndex === safeActiveIndex ? null : safeActiveIndex)
              }
              className="inline-flex h-9 max-w-[230px] cursor-pointer items-center gap-2 rounded-full border border-white/25 bg-uno-black px-3.5 text-left transition hover:border-white sm:max-w-[300px]"
            >
              <span
                aria-hidden="true"
                className="size-2.5 shrink-0 rounded-full border border-white/40"
                style={{ backgroundColor: activePalette.primary }}
              />
              <span className="truncate font-mono text-[11px] font-bold uppercase tracking-[0.06em] text-white">
                {activeExhibit.sessionBadge} · {activeExhibit.teamName}
              </span>
              <span className="shrink-0 font-mono text-[10px] font-semibold tabular-nums text-ink-muted">
                {safeActiveIndex + 1}/{exhibits.length}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={() => goToIndex(safeActiveIndex + 1)}
            disabled={safeActiveIndex >= exhibits.length - 1}
            aria-label="Next champion exhibit"
            className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-full border border-white/20 bg-uno-elevated px-3 font-mono text-[11px] font-bold uppercase tracking-[0.08em] text-white transition hover:border-white hover:bg-white hover:text-uno-black disabled:cursor-not-allowed disabled:opacity-35"
          >
            <span className="hidden sm:inline">Next</span>
            <ChevronRightIcon className="size-4" />
          </button>

          <span aria-hidden="true" className="hidden h-5 w-px bg-white/18 sm:inline-block" />

          {/* Projector Auto-Tour Toggle */}
          <button
            type="button"
            onClick={handleToggleAutoTour}
            disabled={exhibits.length <= 1}
            aria-pressed={autoTour}
            title="Slowly glide between past tournament champions for the big screen"
            className={`inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border px-3.5 font-mono text-[11px] font-bold uppercase tracking-[0.08em] transition disabled:cursor-not-allowed disabled:opacity-40 ${
              autoTour
                ? 'border-uno-yellow bg-uno-yellow text-uno-black shadow-[2px_2px_0_0_#FFFFFF]'
                : 'border-white/20 bg-uno-elevated text-white hover:border-white'
            }`}
          >
            <TvIcon className="size-3.5" />
            <span>Auto-Tour</span>
            {autoTour && (
              <span
                aria-hidden="true"
                className="size-2 rounded-full bg-uno-black animate-live-pulse"
              />
            )}
          </button>
        </div>
      </div>
    </section>
  )
}
