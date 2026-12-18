import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import HallOfFameGallery from '../components/hallOfFame/HallOfFameGallery'
import { HallOfFame, OverallPlayers, PastBoards } from '../components/LeaderboardSections'
import Modal from '../components/Modal'
import TeamDetails from '../components/TeamDetails'
import { MaskedHeadline } from '../components/motion/TactilePrimitives'
import usePast from '../hooks/usePast'
import { cardSnap, directionalSheetVariants, getTabDirection } from '../lib/motion'

const TABS = [
  { id: 'hall', num: '01', label: 'Champions' },
  { id: 'past', num: '02', label: 'Sessions' },
  { id: 'players', num: '03', label: 'Players' },
]
const TAB_ORDER = TABS.map((t) => t.id)

export default function Leaderboards() {
  const { past, ranking } = usePast()
  const [tabState, setTabState] = useState({ id: 'hall', dir: 1 })
  const [detail, setDetail] = useState(null)

  const tab = tabState.id
  const setTab = (nextId) => {
    setTabState((prev) => ({
      id: nextId,
      dir: getTabDirection(TAB_ORDER, prev.id, nextId),
    }))
  }

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="uno-stamp">ARCHIVE · STANDINGS</span>
          <MaskedHeadline
            as="h1"
            text="Leaderboards"
            className="mt-2 font-display text-3xl font-bold text-white sm:text-4xl"
          />
          <p className="mt-1 text-sm text-ink-muted">
            Champions, past tournament podiums, and all-time player rankings.
          </p>
        </div>

        <div role="tablist" aria-label="Leaderboard sections" className="inline-grid w-full grid-cols-3 gap-1 rounded-full border-2 border-white/25 bg-uno-card p-1 sm:w-auto">
          {TABS.map((t) => {
            const active = tab === t.id
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(t.id)}
                className={`relative min-h-9 cursor-pointer rounded-full px-3 font-mono text-[11px] font-bold uppercase tracking-[0.08em] transition-colors sm:px-4 sm:text-xs ${
                  active ? 'text-uno-black' : 'text-ink-muted hover:text-white'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="lb-view-pill"
                    transition={cardSnap}
                    aria-hidden="true"
                    className="absolute inset-0 rounded-full bg-white"
                  />
                )}
                <span className="relative z-10">
                  <span className="hidden sm:inline opacity-60">{t.num} · </span>{t.label}
                </span>
              </button>
            )
          })}
        </div>
      </div>

      <AnimatePresence mode="wait" custom={tabState.dir}>
        <motion.div
          key={tab}
          custom={tabState.dir}
          variants={directionalSheetVariants}
          initial="enter"
          animate="center"
          exit="exit"
        >
          {tab === 'hall' && (
            <div className="flex flex-col gap-6">
              <HallOfFameGallery past={past} />
              <HallOfFame past={past} onSelect={setDetail} />
            </div>
          )}
          {tab === 'past' && <PastBoards past={past} onSelect={setDetail} />}
          {tab === 'players' && <OverallPlayers ranking={ranking} limit={40} />}
        </motion.div>
      </AnimatePresence>

      {detail && (
        <Modal title="Team Details" onClose={() => setDetail(null)}>
          <TeamDetails team={detail} />
        </Modal>
      )}
    </div>
  )
}
