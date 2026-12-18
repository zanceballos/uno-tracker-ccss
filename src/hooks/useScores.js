import { useEffect, useState } from 'react'
import { collection, onSnapshot } from 'firebase/firestore'
import { db } from '../firebase'

// Subscribes to scores for the given session ID.
// Firestore rules allow public read on sessions/{sid}/scores, enabling live FotMob-style form, wins, and tie-break stats.
export default function useScores(sessionId) {
  const [state, setState] = useState({ id: null, scores: {} })

  useEffect(() => {
    if (!sessionId) return
    return onSnapshot(
      collection(db, 'sessions', sessionId, 'scores'),
      (snap) => setState({
        id: sessionId,
        scores: Object.fromEntries(snap.docs.map((d) => [d.id, d.data()])),
      }),
      () => setState({ id: sessionId, scores: {} }),
    )
  }, [sessionId])

  return sessionId && state.id === sessionId ? state.scores : {}
}
