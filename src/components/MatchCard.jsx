import { motion } from 'framer-motion'
import { firstName } from '../firstName'
import { CheckIcon } from './Icons'
import NameList from './NameList'
import TeamBadge from './TeamBadge'
import { useMotionPref } from './motion/motionContext'
import { resolveTeamColor } from './teamColors'

const STRIPS = ['uno-strip-red', 'uno-strip-blue', 'uno-strip-green', 'uno-strip-yellow']

export default function MatchCard({
  index,
  teams,
  score = null,
  myTeamId = null,
  myPlayerId = null,
  squads = null,
  players = [],
  isLive = false,
  projector = false,
}) {
  const { reduced } = useMotionPref()
  const scored = Boolean(score)
  const activePlaying = isLive && !scored
  const playersById = new Map((Array.isArray(players) ? players : []).map((p) => [p.id, p]))
  const hasMySquad = Boolean(
    myPlayerId &&
    squads &&
    Object.values(squads).some((ids) => Array.isArray(ids) && ids.includes(myPlayerId)),
  )
  const hasMine = hasMySquad || (!squads && teams.some((t) => t.id === myTeamId)) || (!myPlayerId && teams.some((t) => t.id === myTeamId))
  const strip = STRIPS[index % STRIPS.length]

  return (
    <section
      className={`relative overflow-hidden rounded-2xl bg-uno-card ${
        hasMine ? 'uno-panel-yellow' : 'uno-panel'
      }`}
    >
      {/* Active Table Heartbeat: subtle calm border-accent cadence on unfinished live tables */}
      {activePlaying && (
        <motion.span
          aria-hidden="true"
          animate={reduced ? { opacity: 0.85 } : { opacity: [0.3, 1, 0.3] }}
          transition={reduced ? { duration: 0 } : { duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
          className="pointer-events-none absolute inset-0 z-10 rounded-2xl border-2 border-uno-green"
        />
      )}

      {/* Crisp geometric UNO diagonal top trim (inspired by reference poster cards) */}
      <div aria-hidden="true" className={`h-2.5 w-full border-b border-white/20 ${strip}`} />

      <div className={`flex items-center justify-between gap-2 border-b border-dashed border-white/18 bg-uno-elevated/60 ${
        projector ? 'px-5 py-3.5' : 'px-4 py-3'
      }`}>
        <div className="flex items-center gap-2">
          <span className="font-mono text-xs font-bold text-ink-muted">0{index + 1}</span>
          <h3 className={`font-display font-bold text-white ${projector ? 'text-2xl' : 'text-lg'}`}>
            Table {index + 1}
          </h3>
          {hasMine && (
            <span className="rounded-md border border-uno-black bg-uno-yellow px-2 py-0.5 font-mono text-[10px] font-extrabold uppercase tracking-wider text-uno-black">
              Your Table
            </span>
          )}
        </div>

        {scored ? (
          <span className={`inline-flex items-center gap-1 font-mono font-bold uppercase tracking-wider text-uno-green ${
            projector ? 'text-xs' : 'text-[11px]'
          }`}>
            <CheckIcon className="size-3.5" />
            Scored
          </span>
        ) : isLive ? (
          <span className={`inline-flex items-center gap-1.5 font-mono font-bold uppercase tracking-wider text-uno-green ${
            projector ? 'text-xs' : 'text-[11px]'
          }`}>
            <span className="size-2 rounded-full bg-uno-green animate-live-pulse" />
            Playing
          </span>
        ) : (
          <span className={`font-mono font-bold uppercase tracking-wider text-ink-muted ${
            projector ? 'text-xs' : 'text-[11px]'
          }`}>
            Seated
          </span>
        )}
      </div>

      <ul className="divide-y divide-white/10">
        {teams.map((tm) => {
          const c = resolveTeamColor(tm)
          const ptsAwarded = score?.award?.[tm.id]
          const cardsLeft = score?.cards?.[tm.id]
          const isWinner = scored && (score.winnerId === tm.id || score.leaders?.includes(tm.id))
          const isMine = tm.id === myTeamId
          const squadIds = score?.participants?.[tm.id] ?? squads?.[tm.id]
          const squadNames = Array.isArray(squadIds) && squadIds.length > 0
            ? squadIds.map((pid) => playersById.get(pid)).filter(Boolean).map((p) => firstName(p.name))
            : null
          const displayTeam = squadNames?.length ? { ...tm, members: squadNames } : tm

          return (
            <li
              key={tm.id}
              className={`relative flex items-center justify-between gap-3 ${
                projector ? 'px-5 py-4 pl-6' : 'px-4 py-3.5 pl-5'
              } ${isMine ? 'bg-white/8' : ''}`}
            >
              <span aria-hidden="true" className={`absolute bottom-2 left-0 top-2 w-1.5 rounded-r-full ${c.bar}`} />

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <div className="min-w-0 max-w-full">
                    <TeamBadge
                      color={tm.color}
                      colorIndex={tm.colorIndex}
                      name={tm.name}
                      size={projector ? 'projector' : 'md'}
                      pill
                    />
                  </div>
                  {isWinner && (
                    <span className={`rounded-md bg-uno-yellow font-mono font-extrabold uppercase tracking-wider text-uno-black ${
                      projector ? 'px-2.5 py-0.5 text-xs' : 'px-2 py-0.5 text-[10px]'
                    }`}>
                      {score.wentOut ? 'Went Out' : 'Top'}
                    </span>
                  )}
                </div>
                <NameList
                  team={displayTeam}
                  inline
                  className={`mt-1.5 text-ink-muted ${projector ? 'text-lg' : 'text-xs'}`}
                />
              </div>

              <div className="shrink-0 text-right">
                {scored ? (
                  <>
                    <span className={`block font-mono font-extrabold tabular-nums leading-none ${
                      ptsAwarded === 3 ? 'text-uno-green' : ptsAwarded === 2 ? 'text-uno-yellow' : 'text-white'
                    } ${projector ? 'text-3xl' : 'text-xl'}`}>
                      +{ptsAwarded ?? 0}
                    </span>
                    <span className={`mt-1 block font-mono font-semibold tabular-nums text-ink-muted ${
                      projector ? 'text-xs' : 'text-[10px]'
                    }`}>
                      {Number.isFinite(cardsLeft) ? `${cardsLeft} card${cardsLeft === 1 ? '' : 's'}` : ''}
                    </span>
                  </>
                ) : (
                  <>
                    <span className={`block font-mono font-extrabold tabular-nums leading-none text-white ${
                      projector ? 'text-3xl' : 'text-xl'
                    }`}>
                      {tm.points ?? 0}
                    </span>
                    <span className={`mt-0.5 block font-mono font-bold uppercase tracking-wider text-ink-muted ${
                      projector ? 'text-xs' : 'text-[10px]'
                    }`}>
                      pts
                    </span>
                  </>
                )}
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
