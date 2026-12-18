import NameList from './NameList'
import RankBadge from './RankBadge'
import TeamBadge from './TeamBadge'
import { resolveTeamColor } from './teamColors'

// Tactile UNO Team Card: crisp offset border, UNO color bar, and monospace stats.
export default function TeamCard({ team, rank, colorIndex, highlight, table, roster }) {
  const c = colorIndex != null ? resolveTeamColor(colorIndex) : resolveTeamColor(team)
  const count = team.members?.length ?? 0

  return (
    <li
      className={`relative flex items-stretch overflow-hidden rounded-2xl ${
        highlight ? 'uno-panel-yellow' : 'uno-panel'
      }`}
    >
      <div aria-hidden="true" className={`w-1.5 shrink-0 ${c.bar}`} />

      <div className="flex min-w-0 flex-1 items-center justify-between gap-3 p-4">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            {!roster && rank != null && <RankBadge rank={rank} size="sm" />}
            <TeamBadge color={team.color} colorIndex={colorIndex ?? team.colorIndex} name={team.name} size="md" pill />
            {highlight && (
              <span className="rounded-md bg-uno-yellow px-2 py-0.5 font-mono text-[10px] font-extrabold uppercase tracking-[0.08em] text-uno-black">
                YOUR TEAM
              </span>
            )}
            {table != null && (
              <span className="rounded-md border border-white/25 bg-uno-elevated px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.08em] text-white">
                TABLE {table}
              </span>
            )}
          </div>

          <div className="mt-2.5">
            {count > 0 ? (
              <NameList team={team} inline className="text-sm font-medium text-ink-muted" />
            ) : (
              <p className="text-sm text-ink-subtle">No players yet</p>
            )}
          </div>
        </div>

        {roster ? (
          <div className="flex shrink-0 flex-col items-end gap-1.5">
            <span className="font-mono text-xs font-extrabold tabular-nums text-white">{count}/4</span>
            <div className="flex gap-1" aria-hidden="true">
              {[0, 1, 2, 3].map((idx) => (
                <span key={idx} className={`size-2 rounded-full ${idx < count ? c.bar : 'bg-white/15'}`} />
              ))}
            </div>
          </div>
        ) : (
          <div className="shrink-0 text-right">
            <span className="block font-mono text-2xl font-extrabold tabular-nums leading-none text-white sm:text-3xl">
              {team.points ?? 0}
            </span>
            <span className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-ink-muted">PTS</span>
          </div>
        )}
      </div>
    </li>
  )
}
