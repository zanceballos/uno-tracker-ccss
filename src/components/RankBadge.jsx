const MEDALS = {
  1: 'bg-uno-yellow text-uno-black border-white',
  2: 'bg-uno-silver text-uno-black border-white',
  3: 'bg-uno-orange text-uno-black border-white',
}

export default function RankBadge({ rank, size = 'md' }) {
  const style = MEDALS[rank] ?? 'bg-uno-elevated text-ink-muted border-white/20'
  const dim = size === 'projector'
    ? 'size-10 text-lg rounded-full'
    : size === 'sm'
      ? 'size-6 text-xs rounded-full'
      : 'size-8 text-sm rounded-full'

  return (
    <span
      aria-label={`Rank ${rank}`}
      className={`inline-grid shrink-0 place-items-center border font-mono font-extrabold tabular-nums ${dim} ${style}`}
    >
      {rank}
    </span>
  )
}
