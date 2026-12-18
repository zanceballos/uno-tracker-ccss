import { useEffect, useState } from 'react'

export default function useCountdownTo(ts) {
  const end = ts?.toMillis ? ts.toMillis() : ts ?? null
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    if (end == null) return undefined
    const tick = () => setNow(Date.now())
    const immediate = setTimeout(tick, 0)
    const id = setInterval(() => {
      const current = Date.now()
      setNow(current)
      if (current >= end + 1000) clearInterval(id)
    }, 1000)
    return () => {
      clearTimeout(immediate)
      clearInterval(id)
    }
  }, [end])

  return end == null ? null : Math.max(0, Math.round((end - now) / 1000))
}
