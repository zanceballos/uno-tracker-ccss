export default function NameList({ team, inline = true, center = false, className = '' }) {
  const names = team?.members?.length ? team.members : [team?.name].filter(Boolean)
  if (!names.length) return null

  if (inline) {
    return (
      <span className={`block leading-snug ${center ? 'text-center' : ''} ${className}`}>
        {names.join(', ')}
      </span>
    )
  }

  return (
    <span role="list" className={`flex flex-wrap gap-1.5 ${center ? 'justify-center' : ''} ${className}`}>
      {names.map((n, i) => (
        <span
          role="listitem"
          key={`${n}${i}`}
          className="inline-flex items-center rounded-full border border-white/18 bg-uno-elevated px-3 py-1 text-sm font-bold text-white"
        >
          {n}
        </span>
      ))}
    </span>
  )
}
