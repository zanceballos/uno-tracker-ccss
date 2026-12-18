import { useState } from 'react'
import { Link } from 'react-router-dom'
import Button from '../components/Button'
import { CrownIcon, TvIcon } from '../components/Icons'
import NameList from '../components/NameList'
import Podium from '../components/Podium'
import StandingsTable from '../components/StandingsTable'
import TeamBadge from '../components/TeamBadge'
import TournamentBracket from '../components/TournamentBracket'
import ChampionCeremony from '../components/motion/ChampionCeremony'
import { MaskedHeadline, RollingNumber } from '../components/motion/TactilePrimitives'
import UnoCardShowcase from '../components/three/UnoCardShowcase'
import { useApp } from '../context'
import { fmtDate } from '../fmtDate'
import { finalOrder } from '../logic/ranking'
import { formatTeamHeading } from '../logic/teamName'

export default function Results({ scores = {} }) {
  const { session, teams, myTeam } = useApp()
  const [ceremonyOpen, setCeremonyOpen] = useState(false)
  const ranked = finalOrder(teams.filter((t) => t.members?.length))
  const champion = ranked[0] ?? null
  const podiumItems = ranked.map((t) => ({
    ...t,
    sub: t.finalAward != null ? `Final: +${t.finalAward} pts` : undefined,
    highlight: t.id === myTeam?.id,
  }))

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      {champion && (
        <div className="uno-wild-frame rounded-3xl">
          <section className="rounded-[21px] bg-uno-black p-6 sm:p-8">
            <div className="grid items-center gap-6 md:grid-cols-[1fr_15rem] lg:grid-cols-[1fr_16rem] lg:gap-8">
              <div>
                <div className="flex flex-wrap items-center gap-3">
                  <span className="inline-flex items-center gap-1.5 rounded-md bg-uno-yellow px-3 py-1 font-mono text-[11px] font-extrabold uppercase tracking-[0.12em] text-uno-black">
                    <CrownIcon className="size-3.5" />
                    Tournament Champion
                  </span>
                  <span className="font-mono text-xs text-ink-muted">
                    {session?.name} · {fmtDate(session?.date)}
                  </span>
                </div>

                <MaskedHeadline
                  as="h1"
                  text={formatTeamHeading(champion.name)}
                  className="mt-4 break-words font-display text-4xl font-bold text-white sm:text-5xl"
                />

                <div className="mt-3 flex flex-wrap items-center gap-3">
                  <TeamBadge color={champion.color} colorIndex={champion.colorIndex} name={champion.name} size="md" pill />
                  <span className="font-mono text-base font-extrabold tabular-nums text-uno-yellow">
                    <RollingNumber value={champion.points ?? 0} /> PTS
                    {champion.finalAward != null ? ` · +${champion.finalAward} FINAL` : ''}
                  </span>
                </div>

                <NameList team={champion} inline={false} className="mt-4" />

                <div className="mt-6 flex flex-wrap gap-3 border-t border-dashed border-white/20 pt-5">
                  <Button variant="yellow" size="md" onClick={() => setCeremonyOpen(true)}>
                    <CrownIcon className="size-4" />
                    Play Champion Ceremony
                  </Button>
                  <Link
                    to="/display?ceremony=1"
                    className="inline-flex h-10 items-center gap-2 whitespace-nowrap rounded-full border-2 border-white bg-white px-5 font-mono text-xs font-bold uppercase tracking-[0.1em] text-uno-black shadow-[3px_3px_0_0_#FFDE00] transition hover:-translate-y-[2px] active:translate-y-[1px]"
                  >
                    <TvIcon className="size-4" />
                    Show on Projector ↗
                  </Link>
                  <Link
                    to="/hall-of-fame"
                    className="inline-flex h-10 items-center whitespace-nowrap rounded-full border-2 border-white/60 bg-uno-elevated px-5 font-mono text-xs font-bold uppercase tracking-[0.1em] text-white shadow-[3px_3px_0_0_rgba(255,255,255,0.22)] transition hover:-translate-y-[2px] active:translate-y-[1px]"
                  >
                    3D Hall of Fame →
                  </Link>
                </div>
              </div>

              <div className="flex justify-center">
                <UnoCardShowcase mode="champion" champion={champion} />
              </div>
            </div>
          </section>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,24rem)_1fr] lg:items-start">
        <section className="uno-panel rounded-2xl p-5">
          <span className="uno-stamp">01 / PODIUM</span>
          <h2 className="mb-5 mt-2 font-display text-2xl font-bold text-white">Final Podium</h2>
          <Podium items={podiumItems} />
        </section>

        <div>
          <h2 className="mb-3 font-display text-2xl font-bold text-white">Final Standings</h2>
          <StandingsTable
            session={session}
            teams={teams}
            scores={scores}
            highlightId={myTeam?.id}
            finalMode
          />
        </div>
      </div>

      <TournamentBracket session={session} teams={teams} scores={scores} />

      <ChampionCeremony
        open={ceremonyOpen && Boolean(champion)}
        session={session}
        rankedTeams={ranked}
        scores={scores}
        onClose={() => setCeremonyOpen(false)}
      />
    </div>
  )
}
