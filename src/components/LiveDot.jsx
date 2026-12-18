export default function LiveDot({ connected, label }) {
  return (
    <span
      role="status"
      className={`inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider ${
        connected ? 'text-uno-green' : 'text-uno-yellow'
      }`}
    >
      <span className={`size-2 rounded-full ${connected ? 'bg-uno-green animate-live-pulse' : 'bg-uno-yellow'}`} />
      {label ?? (connected ? 'Live' : 'Offline')}
    </span>
  )
}
