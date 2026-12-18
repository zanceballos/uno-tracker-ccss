import TeamBadge from '../components/TeamBadge'
import TeamCard from '../components/TeamCard'
import { resolveTeamColor } from '../components/teamColors'
import { useApp } from '../context'

export default function Waiting() {
  const { session, teams, myTeam } = useApp()
  const activeTeams = teams.filter((t) => t.members?.length)
  const myColor = myTeam ? resolveTeamColor(myTeam) : null

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <section className="uno-panel overflow-hidden rounded-2xl">
        <div aria-hidden="true" className="uno-strip-yellow h-2 w-full border-b border-white/15" />
        <div className="p-5 sm:p-6">
          <span className="uno-stamp border-uno-yellow/40 bg-uno-yellow/15 text-uno-yellow">
            01 / REGISTRATION CLOSED
          </span>
          <h1 className="mt-2.5 font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
            Teams are locked!
          </h1>
          <p className="mt-1 text-sm text-ink-muted sm:text-base">
            Check your teammates below. Round 1 tables for {session?.name ?? 'the tournament'} will appear here automatically.
          </p>

          {myTeam && (
            <div className="uno-panel-yellow relative mt-5 flex flex-wrap items-center justify-between gap-3 overflow-hidden rounded-2xl p-4 pl-5">
              <span aria-hidden="true" className={`absolute bottom-2 left-0 top-2 w-1.5 rounded-r-full ${myColor.bar}`} />
              <div>
                <p className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-ink-muted">YOUR TEAM</p>
                <TeamBadge color={myTeam.color} colorIndex={myTeam.colorIndex} name={myTeam.name} size="md" pill className="mt-1.5" />
              </div>
              <p className="text-sm font-bold text-white/95">{myTeam.members.join(', ')}</p>
            </div>
          )}
        </div>
      </section>

      <div>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="uno-stamp">02 / ROSTER · {activeTeams.length} ACTIVE</span>
            <h2 className="mt-2 font-display text-2xl font-bold text-white">Confirmed Teams</h2>
          </div>
        </div>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {teams.map((t) => (
            <TeamCard key={t.id} team={t} roster colorIndex={t.colorIndex} highlight={t.id === myTeam?.id} />
          ))}
        </ul>
      </div>
    </div>
  )
}
