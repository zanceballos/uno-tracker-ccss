import { motion } from 'framer-motion'
import { SAFE_VIEWPORT, cardDeal } from '../lib/motion'
import { CrownIcon } from './Icons'
import NameList from './NameList'
import TeamBadge from './TeamBadge'
import { RollingNumber } from './motion/TactilePrimitives'
import { resolveTeamColor } from './teamColors'

const SLOTS = [
  {
    place: '1ST',
    num: '01',
    order: 'order-2',
    delay: 0.14,
    height: 'min-h-36 sm:min-h-40',
    projHeight: 'min-h-52',
    pedestal: 'bg-uno-yellow text-uno-black border-2 border-white shadow-[4px_0_0_0_rgba(255,255,255,0.22)]',
    subColor: 'text-uno-black/75',
  },
  {
    place: '2ND',
    num: '02',
    order: 'order-1',
    delay: 0.06,
    height: 'min-h-28 sm:min-h-32',
    projHeight: 'min-h-40',
    pedestal: 'bg-uno-silver text-uno-black border-2 border-white shadow-[4px_0_0_0_rgba(255,255,255,0.16)]',
    subColor: 'text-uno-black/70',
  },
  {
    place: '3RD',
    num: '03',
    order: 'order-3',
    delay: 0,
    height: 'min-h-24 sm:min-h-28',
    projHeight: 'min-h-32',
    pedestal: 'bg-uno-orange text-uno-black border-2 border-white shadow-[4px_0_0_0_rgba(255,255,255,0.16)]',
    subColor: 'text-uno-black/75',
  },
]

export default function Podium({ items, date, onSelect, projector = false }) {
  const top = items.slice(0, 3)
  if (!top.length) return null
  const Tag = onSelect ? 'button' : 'div'

  return (
    <div>
      {date && (
        <div className="mb-4 flex justify-center">
          <span className="uno-stamp">PLAYED · {date}</span>
        </div>
      )}
      <ol
        aria-label="Top three teams"
        className="grid grid-cols-3 items-end gap-2.5 border-b-2 border-dashed border-white/25 pb-0 sm:gap-4"
      >
        {top.map((t, i) => {
          const s = SLOTS[i]
          const c = resolveTeamColor(t)
          return (
            <motion.li
              key={t.id ?? `${t.name}-${i}`}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={SAFE_VIEWPORT}
              transition={{ ...cardDeal, delay: s.delay }}
              className={`flex min-w-0 flex-col items-center ${s.order}`}
            >
              <Tag
                type={onSelect ? 'button' : undefined}
                onClick={onSelect ? () => onSelect(t) : undefined}
                className={`mb-2.5 flex w-full min-w-0 flex-col items-center text-center ${
                  onSelect ? 'cursor-pointer rounded-xl p-1.5 transition hover:bg-white/8' : ''
                }`}
              >
                {i === 0 && (
                  <span className="mb-1.5 inline-flex size-8 items-center justify-center rounded-full border-2 border-white bg-uno-yellow text-uno-black shadow-[2px_2px_0_0_rgba(255,255,255,0.25)]">
                    <CrownIcon className={projector ? 'size-5' : 'size-4'} />
                  </span>
                )}
                <TeamBadge
                  color={t.color}
                  colorIndex={t.colorIndex}
                  name={t.name}
                  size={projector ? 'lg' : 'sm'}
                  pill
                  className="max-w-full"
                />
                {t.members?.length > 0 && (
                  <NameList
                    team={t}
                    center
                    inline
                    className={`mt-1.5 block w-full truncate font-medium text-ink-muted ${
                      projector ? 'text-base' : 'text-xs'
                    }`}
                  />
                )}
                {t.sub && (
                  <span className={`mt-1 font-mono font-bold uppercase tracking-wider text-uno-yellow ${projector ? 'text-xs' : 'text-[10px]'}`}>
                    {t.sub}
                  </span>
                )}
              </Tag>

              <div
                className={`relative flex w-full flex-col items-center justify-center overflow-hidden rounded-t-2xl border-b-0 px-2 py-3 text-center ${
                  projector ? s.projHeight : s.height
                } ${s.pedestal} ${t.highlight ? 'ring-2 ring-uno-yellow ring-offset-2 ring-offset-uno-black' : ''}`}
              >
                <span aria-hidden="true" className={`absolute inset-x-0 top-0 h-2 ${c.bar}`} />
                <span className={`font-mono font-extrabold uppercase tracking-[0.12em] ${projector ? 'text-base' : 'text-xs'}`}>
                  {s.num} · {s.place}
                </span>
                <span className={`mt-1 font-mono font-extrabold tabular-nums leading-none ${
                  projector ? 'text-5xl xl:text-6xl' : 'text-3xl sm:text-4xl'
                }`}>
                  <RollingNumber value={t.points ?? 0} />
                </span>
                <span className={`mt-1 font-mono font-bold uppercase tracking-[0.12em] ${s.subColor} ${
                  projector ? 'text-xs' : 'text-[10px]'
                }`}>
                  PTS
                </span>
              </div>
            </motion.li>
          )
        })}
      </ol>
    </div>
  )
}
