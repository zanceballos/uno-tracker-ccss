import { deleteDoc, doc, runTransaction } from 'firebase/firestore'
import { db } from './firebase'

export async function leaveTeam(sid, uid, teamId) {
  if (!teamId) await deleteDoc(doc(db, 'sessions', sid, 'players', uid))
  else await runTransaction(db, async (tx) => {
    const teamRef = doc(db, 'sessions', sid, 'teams', teamId)
    const snap = await tx.get(teamRef)
    const size = snap.exists() ? (snap.data()?.size ?? 0) : 0
    tx.delete(doc(db, 'sessions', sid, 'players', uid))
    if (snap.exists() && size > 0) tx.update(teamRef, { size: size - 1 })
  })
  localStorage.removeItem('uno-reg')
}
