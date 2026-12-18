import { collection, deleteDoc, deleteField, doc, getDocs, increment, runTransaction, serverTimestamp, setDoc, Timestamp, updateDoc, writeBatch } from 'firebase/firestore'
import { resolveTeamColor, unoColorIndexFor, unoColorTokenFor } from '../components/teamColors'
import { db } from '../firebase'
import { lowestPoints } from '../logic/late'
import { assignTables, computeByePriority } from '../logic/tables'
import { finalOrder, finalistPlan, reconcileFinalSeating } from '../logic/ranking'
import { resolveResult } from '../logic/scoring'
import { DEFAULT_ROUNDS } from '../logic/flow'
import { firstName } from '../firstName'
import { DEFAULT_PER_TEAM, summarize } from '../logic/participants'
import { defaultTeamName, validateTeamName } from '../logic/teamName'

export const ROUND_SECONDS = 900
const KEY = { round1: '1', round2: '2', round3: '3', final: 'final' }
const sref = (sid, ...p) => doc(db, 'sessions', sid, ...p)

export async function createSession({ name, date, teamCount, mode = 'choose' }) {
  const ref = doc(collection(db, 'sessions'))
  const b = writeBatch(db)
  b.set(ref, { name, date: Timestamp.fromDate(new Date(date)), status: 'upcoming', mode, rounds: DEFAULT_ROUNDS, format: { playersPerTeam: DEFAULT_PER_TEAM }, deleted: false, seating: {}, roundEndsAt: null, createdAt: serverTimestamp() })
  for (let i = 1; i <= teamCount; i++) {
    const colorIndex = unoColorIndexFor(i)
    const color = unoColorTokenFor(i)
    b.set(doc(ref, 'teams', `t${i}`), {
      number: i,
      name: defaultTeamName({ number: i, color, colorIndex }),
      color,
      colorIndex,
      size: 0,
      points: 0,
    })
  }
  b.set(doc(db, 'meta', 'active'), { sessionId: ref.id })
  await b.commit()
}

export async function advance(session, teams, next, scores = {}, { rounds } = {}) {
  const effectiveSession = rounds != null ? { ...session, rounds } : session
  const patch = { status: next, roundEndsAt: null }
  if (rounds != null) patch.rounds = rounds
  const active = teams.filter((t) => t.members?.length)
  let warning = null
  if (next.startsWith('round')) {
    const history = ['1', '2', '3'].map((k) => effectiveSession.seating?.[k]).filter(Boolean).map((r) => r.map((t) => t.teams))
    const activeIds = active.map((t) => t.id)
    const priority = computeByePriority(activeIds, history)
    const res = assignTables(activeIds, history, Math.random, priority)
    warning = res.warning
    patch[`seating.${KEY[next]}`] = res.tables.map((t) => ({ teams: t }))
  } else if (next === 'playoff' || next === 'final') {
    const plan = finalistPlan(effectiveSession, teams, scores)
    const group = next === 'playoff' ? plan.tie?.teams : plan.finalists
    if (!group?.length) throw new Error('No teams to seat')
    patch[`seating.${next}`] = [{ teams: group.map((t) => t.id) }]
  }
  if (next === 'round1') {
    // Teams nobody joined are removed when play starts, so late joiners use "Open another team" (starts level with the lowest team).
    const b = writeBatch(db)
    b.update(sref(session.id), patch)
    teams.filter((t) => !t.members?.length).forEach((t) => b.delete(sref(session.id, 'teams', t.id)))
    await b.commit()
  } else await updateDoc(sref(session.id), patch)
  return warning
}

export const setSeating = (session, round, tables) => updateDoc(sref(session.id), { [`seating.${round}`]: tables })

export const seatTeam = (session, round, tables, index, teamId) =>
  updateDoc(sref(session.id), { [`seating.${round}`]: tables.map((t, i) => (i === index ? { teams: [...t.teams, teamId] } : t)) })

export const startTimer = (sid) =>
  updateDoc(sref(sid), { roundEndsAt: Timestamp.fromMillis(Date.now() + ROUND_SECONDS * 1000) })

export const endRound = (sid) => updateDoc(sref(sid), { roundEndsAt: Timestamp.now() })

export const setPlayersPerTeam = (sid, n) => updateDoc(sref(sid), { 'format.playersPerTeam': n })

export const setRounds = (sid, rounds) => updateDoc(sref(sid), { rounds })

// winnerId (went out first) is optional: with no one out, the fewest cards gets 2 points and the rest 1. participants: { teamId: [playerId] }.
export async function saveScore(sid, key, entries, winnerId, old, participants = null) {
  const res = resolveResult(entries, winnerId || null)
  if (!res.ok) throw new Error(res.error)
  const { award } = res
  entries = res.entries
  winnerId = res.winnerId
  const { leaders, outId } = res
  const b = writeBatch(db)
  for (const e of entries) {
    if (/^\d_/.test(key)) {
      const delta = award[e.id] - (old?.award?.[e.id] ?? 0)
      if (delta) b.update(sref(sid, 'teams', e.id), { points: increment(delta) })
    } else if (key.startsWith('final')) {
      b.update(sref(sid, 'teams', e.id), { finalAward: award[e.id], finalCards: e.cards })
    }
  }
  b.set(sref(sid, 'scores', key), { award, winnerId, leaders, wentOut: !!outId, cards: Object.fromEntries(entries.map((e) => [e.id, e.cards])), ...(participants ? { participants } : {}) })
  await b.commit()
}

export async function finish(session, teams, players, scores = {}) {
  const ranked = finalOrder(teams.filter((t) => t.members?.length))
  const { winners, participation } = summarize(scores, teams, players)
  const credit = (teamId) => {
    const t = teams.find((x) => x.id === teamId)
    return (t?.points ?? 0) + (t?.finalAward ?? 0)
  }
  const b = writeBatch(db)
  b.set(doc(db, 'pastSessions', session.id), {
    name: session.name,
    date: session.date,
    standings: ranked.map((t) => {
      const resolved = resolveTeamColor(t)
      return {
        id: t.id,
        number: t.number ?? null,
        name: t.name,
        points: t.points,
        finalAward: t.finalAward ?? null,
        color: t.color ?? resolved.token,
        colorIndex: t.colorIndex ?? resolved.index,
        members: t.members,
      }
    }),
    players: players.map((p) => ({ name: firstName(p.name), points: credit(p.teamId) })),
    winners: winners.map((w) => ({ round: w.round, table: w.table, teamIds: w.teamIds, team: w.team, members: w.members, points: w.points })),
    participation: participation.map((p) => ({ name: firstName(p.name), teamId: p.teamId, team: p.team, played: p.rounds.length })),
    finishedAt: serverTimestamp(),
  })
  b.update(sref(session.id), { status: 'done', roundEndsAt: null })
  await b.commit()
}

export async function adjustPoints(sid, team, to) {
  const b = writeBatch(db)
  b.update(sref(sid, 'teams', team.id), { points: to })
  b.set(doc(collection(db, 'sessions', sid, 'adjustments')), { teamId: team.id, team: team.name, from: team.points, to, at: serverTimestamp() })
  await b.commit()
}

// resetTo: set when the team was empty during play, so it restarts level with the lowest team instead of keeping old points.
export async function addWalkIn(sid, name, teamId, resetTo = null) {
  const b = writeBatch(db)
  b.set(doc(collection(db, 'sessions', sid, 'players')), { name, teamId, points: 0, createdAt: serverTimestamp() })
  b.update(sref(sid, 'teams', teamId), { size: increment(1), ...(resetTo != null ? { points: resetTo } : {}) })
  await b.commit()
}

export const reopenRegistration = (sid) => updateDoc(sref(sid), { status: 'registration' })

export const goBack = (sid, prev) =>
  updateDoc(sref(sid), { status: prev, roundEndsAt: /^round|^playoff/.test(prev) ? Timestamp.now() : null })

export async function undoScore(sid, key, old) {
  const b = writeBatch(db)
  for (const [id, a] of Object.entries(old?.award ?? {})) {
    if (/^\d_/.test(key) && a) b.update(sref(sid, 'teams', id), { points: increment(-a) })
    else if (key.startsWith('final')) b.update(sref(sid, 'teams', id), { finalAward: deleteField(), finalCards: deleteField() })
  }
  b.delete(sref(sid, 'scores', key))
  await b.commit()
}

function applyFinalAutoPromotion(batch, sid, context, emptiedTeamId) {
  if (!emptiedTeamId || !context?.session || !Array.isArray(context.teams)) return []
  const updatedTeams = context.teams.map((t) =>
    t.id === emptiedTeamId ? { ...t, members: [] } : t,
  )
  const rec = reconcileFinalSeating(context.session, updatedTeams, context.scores ?? {})
  if (rec.changed && rec.tables) {
    batch.update(sref(sid), { 'seating.final': rec.tables })
  }
  return rec.promoted
}

export async function movePlayer(sid, player, toId, resetTo = null, context = null) {
  if (player.teamId === toId) return { promoted: [] }
  const b = writeBatch(db)
  b.update(sref(sid, 'players', player.id), { teamId: toId })
  let emptiedTeamId = null
  if (player.teamId) {
    const srcTeam = context?.teams?.find((t) => t.id === player.teamId)
    const srcCount = context?.players
      ? context.players.filter((p) => p.teamId === player.teamId).length
      : (srcTeam?.members?.length ?? srcTeam?.size ?? 1)
    if (srcCount > 0) b.update(sref(sid, 'teams', player.teamId), { size: increment(-1) })
    if (srcCount <= 1) emptiedTeamId = player.teamId
  }
  b.update(sref(sid, 'teams', toId), { size: increment(1), ...(resetTo != null ? { points: resetTo } : {}) })
  const promoted = applyFinalAutoPromotion(b, sid, context, emptiedTeamId)
  await b.commit()
  return { promoted }
}

export async function removePlayer(sid, player, context = null) {
  const b = writeBatch(db)
  b.delete(sref(sid, 'players', player.id))
  let emptiedTeamId = null
  if (player.teamId) {
    const srcTeam = context?.teams?.find((t) => t.id === player.teamId)
    const srcCount = context?.players
      ? context.players.filter((p) => p.teamId === player.teamId).length
      : (srcTeam?.members?.length ?? srcTeam?.size ?? 1)
    if (srcCount > 0) b.update(sref(sid, 'teams', player.teamId), { size: increment(-1) })
    if (srcCount <= 1) emptiedTeamId = player.teamId
  }
  const promoted = applyFinalAutoPromotion(b, sid, context, emptiedTeamId)
  await b.commit()
  return { promoted }
}

export async function resetAll() {
  const wipe = async (colRef) => {
    const docs = (await getDocs(colRef)).docs
    for (let i = 0; i < docs.length; i += 400) {
      const b = writeBatch(db)
      docs.slice(i, i + 400).forEach((d) => b.delete(d.ref))
      await b.commit()
    }
  }
  for (const s of (await getDocs(collection(db, 'sessions'))).docs)
    for (const sub of ['teams', 'players', 'scores', 'adjustments']) await wipe(collection(s.ref, sub))
  await wipe(collection(db, 'sessions'))
  await wipe(collection(db, 'pastSessions'))
  await deleteDoc(doc(db, 'meta', 'active'))
}

export const setActive = (sessionId) => setDoc(doc(db, 'meta', 'active'), { sessionId })

export async function addTeam(sid, teams, started) {
  const number = Math.max(0, ...teams.map((t) => t.number)) + 1
  const colorIndex = unoColorIndexFor(number)
  const color = unoColorTokenFor(number)
  const name = defaultTeamName({ number, color, colorIndex })
  await setDoc(sref(sid, 'teams', `t${number}`), {
    number,
    name,
    color,
    colorIndex,
    size: 0,
    points: started ? lowestPoints(teams) : 0,
  })
  return name
}

// groups: [[playerId]] (from autoAssign). teamIds: teams the groups go into, in order; extra teams are created.
export async function applyGroups(sid, teams, players, groups, teamIds) {
  const b = writeBatch(db)
  const ids = [...teamIds]
  const fresh = []
  let number = Math.max(0, ...teams.map((t) => t.number))
  while (ids.length < groups.length) {
    number++
    const colorIndex = unoColorIndexFor(number)
    const color = unoColorTokenFor(number)
    fresh.push({ id: `t${number}`, number, name: defaultTeamName({ number, color, colorIndex }), color, colorIndex })
    ids.push(`t${number}`)
  }
  const to = {}
  groups.forEach((g, i) => g.forEach((pid) => { to[pid] = ids[i] }))
  const size = Object.fromEntries([...teams, ...fresh].map((t) => [t.id, 0]))
  for (const p of players) { const tid = p.id in to ? to[p.id] : p.teamId; if (tid) size[tid]++ }
  for (const [pid, tid] of Object.entries(to)) b.update(sref(sid, 'players', pid), { teamId: tid })
  for (const t of teams) b.update(sref(sid, 'teams', t.id), { size: size[t.id] })
  for (const t of fresh) b.set(sref(sid, 'teams', t.id), { number: t.number, name: t.name, color: t.color, colorIndex: t.colorIndex, size: size[t.id], points: 0 })
  await b.commit()
}

export const renamePlayer = (sid, pid, name) => updateDoc(sref(sid, 'players', pid), { name })

/**
 * Atomically updates a team's custom display name while permanently preserving its immutable UNO color & team ID.
 * Falls back to the team's default color name (e.g. "Yellow 2") if cleared, enforces 1–24 chars & uniqueness,
 * and propagates the rename to `pastSessions/{sid}` if the session is already archived in Hall of Fame.
 */
export async function renameTeam(sid, teamId, rawName) {
  const teamSnaps = await getDocs(collection(db, 'sessions', sid, 'teams'))
  const teamIds = Array.from(new Set([teamId, ...teamSnaps.docs.map((d) => d.id)]))
  const pastRef = doc(db, 'pastSessions', sid)

  return runTransaction(db, async (tx) => {
    const snaps = await Promise.all(teamIds.map((id) => tx.get(sref(sid, 'teams', id))))
    const pastSnap = await tx.get(pastRef)

    const liveTeams = snaps
      .filter((s) => s.exists())
      .map((s) => ({ id: s.id, ...s.data() }))

    const target = liveTeams.find((t) => t.id === teamId)
    if (!target) throw new Error('Team no longer exists.')

    const res = validateTeamName(rawName, target, liveTeams)
    if (!res.ok) throw new Error(res.error)

    const prevName = target.name || defaultTeamName(target)
    if (res.name === target.name) {
      return { name: res.name, fellBackToDefault: res.fellBackToDefault, unchanged: true }
    }

    // Strictly update ONLY `name` — `color`, `colorIndex`, `number`, and `id` remain permanently locked.
    tx.update(sref(sid, 'teams', teamId), { name: res.name })

    // If this session is already archived to Hall of Fame, keep historical plaques/modals in sync.
    if (pastSnap.exists()) {
      const pastData = pastSnap.data()
      const nameMap = Object.fromEntries(liveTeams.map((t) => [t.id, t.id === teamId ? res.name : t.name]))
      const patch = {}

      if (Array.isArray(pastData.standings)) {
        patch.standings = pastData.standings.map((entry) => {
          const matchesId = entry?.id != null && entry.id === teamId
          const matchesLegacy = entry?.id == null && entry?.name === prevName
          if (!matchesId && !matchesLegacy) return entry
          return { ...entry, id: entry.id ?? teamId, name: res.name }
        })
      }

      if (Array.isArray(pastData.winners)) {
        patch.winners = pastData.winners.map((w) => {
          if (Array.isArray(w?.teamIds) && w.teamIds.includes(teamId)) {
            return { ...w, team: w.teamIds.map((id) => nameMap[id] ?? id).join(' & ') }
          }
          if (!w?.teamIds && w?.team === prevName) {
            return { ...w, team: res.name }
          }
          return w
        })
      }

      if (Array.isArray(pastData.participation)) {
        patch.participation = pastData.participation.map((p) => {
          const matchesId = p?.teamId != null && p.teamId === teamId
          const matchesLegacy = p?.teamId == null && p?.team === prevName
          if (!matchesId && !matchesLegacy) return p
          return { ...p, team: res.name }
        })
      }

      if (Object.keys(patch).length > 0) {
        tx.update(pastRef, patch)
      }
    }

    return { name: res.name, fellBackToDefault: res.fellBackToDefault, unchanged: false }
  })
}

export const updateSession = (sid, { name, date, mode }) =>
  updateDoc(sref(sid), { name, mode, date: Timestamp.fromDate(new Date(date)) })

// The session is hidden (soft delete). Its past-leaderboard entry is removed, so Hall of fame and Overall players (summed from past sessions) drop its points too.
export async function deleteSession(sid, { wasActive, nextId }) {
  const b = writeBatch(db)
  b.update(sref(sid), { deleted: true })
  b.delete(doc(db, 'pastSessions', sid))
  if (wasActive) nextId ? b.set(doc(db, 'meta', 'active'), { sessionId: nextId }) : b.delete(doc(db, 'meta', 'active'))
  await b.commit()
}
