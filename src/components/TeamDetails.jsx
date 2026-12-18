import { fmtDate } from '../fmtDate'
import { resolveTeamColor } from './teamColors'

export default function TeamDetails({ team }) {
  const c = team.color != null || team.colorIndex != null ? resolveTeamColor(team) : null
  return (
    <div>
      <div className="flex items-center gap-3.5">
        {c && (
          <span className={`inline-grid size-12 shrink-0 place-items-center rounded-full border-2 border-white font-display text-xl font-extrabold shadow-[2px_2px_0_0_rgba(255,255,255,0.2)] ${c.bg} ${c.text}`}>
            {c.letter}
          </span>
        )}
        <div className="min-w-0">
          <p className="truncate font-display text-2xl font-extrabold tracking-tight text-white">{team.name}</p>
          <div className="mt-0.5 flex flex-wrap items-center gap-2">
            {c && (
              <span className="inline-flex items-center gap-1 rounded-full border border-white/20 bg-uno-black px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.08em] text-ink-muted">
                <span aria-hidden="true" className={`size-2 rounded-full ${c.bar}`} />
                {c.name} Team
              </span>
            )}
            {team.session && (
              <p className="font-mono text-[11px] uppercase tracking-[0.1em] text-ink-muted">
                {team.session}{team.date ? ` · ${fmtDate(team.date)}` : ''}
              </p>
            )}
          </div>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-2 divide-x divide-dashed divide-white/18 border-y border-dashed border-white/18 py-3.5">
        <div className="pr-4">
          <p className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-ink-muted">LEAGUE PTS</p>
          <p className="mt-1 font-mono text-3xl font-extrabold tabular-nums text-white">{team.points ?? 0}</p>
        </div>
        <div className="pl-4">
          <p className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-ink-muted">FINAL ROUND</p>
          <p className="mt-1 font-mono text-3xl font-extrabold tabular-nums text-uno-yellow">
            {team.finalAward != null ? `+${team.finalAward}` : '—'}
          </p>
        </div>
      </div>

      <h3 className="mb-2.5 mt-5 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-ink-muted">
        ROSTER ({team.members?.length ?? 0})
      </h3>
      {team.members?.length ? (
        <ul className="grid gap-2 sm:grid-cols-2">
          {team.members.map((m, i) => (
            <li
              key={`${m}${i}`}
              className="flex items-center gap-2.5 rounded-xl border border-white/20 bg-uno-black px-3 py-2 text-sm font-bold text-white"
            >
              <span className="font-mono text-[11px] font-bold tabular-nums text-uno-yellow">
                {String(i + 1).padStart(2, '0')}
              </span>
              <span className="truncate">{m}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-ink-muted">Player names were not saved for this session.</p>
      )}
    </div>
  )
}
