import { Navigate } from 'react-router-dom'
import { useApp } from '../context'
import useScores from '../hooks/useScores'
import Live from './Live'
import Results from './Results'
import Waiting from './Waiting'

export default function Play() {
  const { session, loading } = useApp()
  const scores = useScores(session?.id)

  if (loading) {
    return (
      <div className="flex flex-col gap-4 py-8">
        <div className="h-24 animate-pulse rounded-3xl border border-white/10 bg-uno-card" />
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="h-64 animate-pulse rounded-3xl border border-white/10 bg-uno-card" />
          <div className="h-64 animate-pulse rounded-3xl border border-white/10 bg-uno-card" />
        </div>
      </div>
    )
  }

  const s = session?.status
  if (s === 'closed') return <Waiting />
  if (['round1', 'round2', 'round3', 'playoff', 'final'].includes(s)) return <Live scores={scores} />
  if (s === 'done') return <Results scores={scores} />
  return <Navigate to="/" replace />
}
