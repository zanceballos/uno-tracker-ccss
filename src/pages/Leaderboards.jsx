import { useState } from 'react'
import HallOfFameGallery from '../components/hallOfFame/HallOfFameGallery'
import { HallOfFame, OverallPlayers, PastBoards } from '../components/LeaderboardSections'
import Modal from '../components/Modal'
import TeamDetails from '../components/TeamDetails'
import usePast from '../hooks/usePast'

const TABS = [
  { id: 'hall', num: '01', label: 'Champions' },
  { id: 'past', num: '02', label: 'Sessions' },
  { id: 'players', num: '03', label: 'Players' },
]

export default function Leaderboards() {
  const { past, ranking } = usePast()
  const [tab, setTab] = useState('hall')
  const [detail, setDetail] = useState(null)

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="uno-stamp">ARCHIVE · STANDINGS</span>
          <h1 className="mt-2 font-display text-3xl font-bold text-white sm:text-4xl">Leaderboards</h1>
          <p className="mt-1 text-sm text-ink-muted">
            Champions, past tournament podiums, and all-time player rankings.
          </p>
        </div>

        <div role="tablist" aria-label="Leaderboard sections" className="inline-grid w-full grid-cols-3 gap-1 rounded-full border-2 border-white/25 bg-uno-card p-1 sm:w-auto">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className={`min-h-9 cursor-pointer rounded-full px-3 font-mono text-[11px] font-bold uppercase tracking-[0.08em] transition sm:px-4 sm:text-xs ${
                tab === t.id ? 'bg-white text-uno-black' : 'text-ink-muted hover:text-white'
              }`}
            >
              <span className="hidden sm:inline opacity-60">{t.num} · </span>{t.label}
            </button>
          ))}
        </div>
      </div>

      {tab === 'hall' && (
        <div className="flex flex-col gap-6">
          <HallOfFameGallery past={past} />
          <HallOfFame past={past} onSelect={setDetail} />
        </div>
      )}
      {tab === 'past' && <PastBoards past={past} onSelect={setDetail} />}
      {tab === 'players' && <OverallPlayers ranking={ranking} limit={40} />}

      {detail && (
        <Modal title="Team Details" onClose={() => setDetail(null)}>
          <TeamDetails team={detail} />
        </Modal>
      )}
    </div>
  )
}
