import { DEFAULT_ROUNDS } from './flow.js'

const c = (x) => (Number.isFinite(x) ? x : 1e9)
const pts = (t) => Number(t?.points ?? 0)
const roundPpg = (p, played) => (played > 0 ? Math.round((p / played) * 10000) / 10000 : 0)

const cmpStandard = (a, b) => pts(b) - pts(a) || c(a.cards) - c(b.cards)
const cmpAverage = (a, b) =>
  (b.ppg - a.ppg) ||
  (pts(b) - pts(a)) ||
  ((b.wins ?? 0) - (a.wins ?? 0)) ||
  (c(a.cards) - c(b.cards))

const stableTie = (a, b) =>
  (Number(a?.number ?? 0) - Number(b?.number ?? 0)) ||
  String(a?.id ?? '').localeCompare(String(b?.id ?? ''))

// Counts how many Bye (resting) rounds each team has had across recorded rounds.
export function computeTeamByeCounts(teams, session = null) {
  const byes = Object.fromEntries((teams ?? []).map((t) => [t.id, 0]))
  const meta = session?.roundMeta ?? {}
  for (const roundKey of ['1', '2', '3']) {
    const byeIds = meta[roundKey]?.byeTeamIds
    if (Array.isArray(byeIds)) {
      for (const tid of byeIds) {
        if (tid in byes) byes[tid] += 1
      }
    }
  }
  return byes
}

// Computes cumulative league standings metrics (games played, unique rounds played, 1st-place wins, Byes, PPG, form).
export function computeTeamStandingsStats(teams, scores = {}, session = null) {
  const byes = computeTeamByeCounts(teams, session)
  const stats = Object.fromEntries(
    (teams ?? []).map((t) => [
      t.id,
      { played: 0, roundsPlayed: 0, wins: 0, byes: byes[t.id] ?? 0, ppg: 0, form: [], _rounds: new Set() },
    ]),
  )
  const leagueKeys = Object.keys(scores ?? {})
    .filter((k) => /^\d+_/.test(k))
    .sort((a, b) => {
      const [ar, at] = a.split('_').map(Number)
      const [br, bt] = b.split('_').map(Number)
      return ar - br || at - bt
    })

  for (const k of leagueKeys) {
    const s = scores[k]
    const roundStr = k.split('_')[0]
    for (const [tid, awardPts] of Object.entries(s?.award ?? {})) {
      if (!stats[tid]) continue
      stats[tid].played += 1
      stats[tid]._rounds.add(roundStr)
      if (awardPts === 3) stats[tid].wins += 1
      stats[tid].form.push({ key: k, round: roundStr, pts: awardPts })
    }
  }

  for (const t of teams ?? []) {
    const st = stats[t.id]
    if (!st) continue
    st.roundsPlayed = st._rounds.size
    st.ppg = roundPpg(pts(t), st.played)
    delete st._rounds
  }

  return stats
}

// True when active teams have unequal games played because of an active/incomplete Bye rotation.
export function hasUnevenByeGames(teams, session, scores = {}) {
  const active = (teams ?? []).filter((t) => t.members?.length)
  if (active.length < 2) return false
  const stats = computeTeamStandingsStats(active, scores, session)
  const hasAnyBye = active.some((t) => (stats[t.id]?.byes ?? 0) > 0)
  if (!hasAnyBye) return false
  const playedCounts = active.map((t) => stats[t.id]?.played ?? 0).filter((n) => n > 0)
  if (playedCounts.length < 2) return false
  return Math.min(...playedCounts) !== Math.max(...playedCounts)
}

export function rankLeague(teams, lastCards = {}, options = {}) {
  const { stats = null, useAverage = false } = options ?? {}
  const comparator = useAverage ? cmpAverage : cmpStandard
  return teams
    .map((t) => {
      const st = stats?.[t.id]
      const played = st?.played ?? 0
      return {
        ...t,
        cards: lastCards?.[t.id],
        played,
        wins: st?.wins ?? 0,
        byes: st?.byes ?? 0,
        ppg: st?.ppg ?? roundPpg(pts(t), played),
      }
    })
    .sort((a, b) => comparator(a, b) || stableTie(a, b))
}

export function findCut(ranked, n = 3, useAverage = false) {
  const comparator = useAverage ? cmpAverage : cmpStandard
  if (ranked.length <= n) return { finalists: ranked, tie: null }
  const edge = ranked[n - 1]
  if (comparator(edge, ranked[n]) !== 0) return { finalists: ranked.slice(0, n), tie: null }
  const above = ranked.filter((t) => comparator(t, edge) < 0)
  return { finalists: above, tie: { teams: ranked.filter((t) => comparator(t, edge) === 0), spots: n - above.length } }
}

// Sums a team's remaining cards across all tables in the last league round (supports Split-Squad 2 tables/round).
export function lastCardsOf(session, scores = {}) {
  const last = String(session?.rounds ?? DEFAULT_ROUNDS)
  const lastCards = {}
  for (const [k, v] of Object.entries(scores ?? {})) {
    if (!k.startsWith(`${last}_`)) continue
    for (const [tid, cardsVal] of Object.entries(v?.cards ?? {})) {
      if (!Number.isFinite(cardsVal)) continue
      lastCards[tid] = (lastCards[tid] ?? 0) + cardsVal
    }
  }
  return lastCards
}

// Best-ranked team (with players) that isn't in `taken`. Used when a finalist team leaves: the next one steps in.
export function nextInLine(session, teams, scores, taken) {
  const active = teams.filter((t) => t.members?.length)
  const useAverage = hasUnevenByeGames(active, session, scores)
  const stats = useAverage ? computeTeamStandingsStats(active, scores, session) : null
  return rankLeague(active, lastCardsOf(session, scores), { stats, useAverage }).find((t) => !taken.has(t.id)) ?? null
}

// Auto-promotes the next qualified active team into the Grand Final if a seated finalist team
// loses all players (withdrawn/deleted) before the Grand Final has been scored.
export function reconcileFinalSeating(session, teams, scores = {}) {
  if (session?.status !== 'final' || scores?.final_0) return { changed: false, tables: null, promoted: [], removed: [] }
  const finalTables = session?.seating?.final
  if (!Array.isArray(finalTables) || !finalTables.length) return { changed: false, tables: null, promoted: [], removed: [] }

  const activeById = new Map(teams.filter((t) => t.members?.length).map((t) => [t.id, t]))
  const seated = new Set(finalTables.flatMap((t) => t.teams ?? []))
  const promoted = []
  const removed = []
  let changed = false

  const nextTables = finalTables.map((table) => {
    const nextTeamIds = []
    for (const tid of table.teams ?? []) {
      if (activeById.has(tid)) {
        nextTeamIds.push(tid)
      } else {
        changed = true
        removed.push(tid)
        const sub = nextInLine(session, teams, scores, seated)
        if (sub) {
          seated.add(sub.id)
          nextTeamIds.push(sub.id)
          promoted.push(sub)
        }
      }
    }
    return { teams: nextTeamIds }
  })

  return { changed, tables: changed ? nextTables : null, promoted, removed }
}

export function finalistPlan(session, teams, scores, n = 3) {
  const active = teams.filter((t) => t.members?.length)
  const lastCards = lastCardsOf(session, scores)
  const useAverage = hasUnevenByeGames(active, session, scores)
  const stats = useAverage ? computeTeamStandingsStats(active, scores, session) : null
  const { finalists, tie } = findCut(rankLeague(active, lastCards, { stats, useAverage }), n, useAverage)
  if (!tie) return { finalists, tie: null, state: 'clear', useAverage }
  if (tie.teams.length > 3) return { finalists, tie, state: 'blocked', useAverage }
  const po = scores?.playoff_0
  if (!po) return { finalists, tie, state: 'needsPlayoff', useAverage }
  const key = (t) => [po.award?.[t.id] ?? 0, c(po.cards?.[t.id])]
  const order = [...tie.teams].sort((a, b) => key(b)[0] - key(a)[0] || key(a)[1] - key(b)[1] || stableTie(a, b))
  const [e, x] = [key(order[tie.spots - 1]), key(order[tie.spots])]
  if (e[0] === x[0] && e[1] === x[1]) return { finalists, tie, state: 'blocked', useAverage }
  return { finalists: [...finalists, ...order.slice(0, tie.spots)], tie, state: 'resolved', useAverage }
}

export function finalOrder(teams) {
  const has = (t) => t.finalAward != null
  return [...teams].sort((a, b) =>
    (has(b) - has(a)) ||
    (has(a)
      ? (b.finalAward - a.finalAward) || (c(a.finalCards) - c(b.finalCards)) || (pts(b) - pts(a))
      : pts(b) - pts(a)) ||
    stableTie(a, b),
  )
}

// Bullet points explaining a tie at the finalist cut (admin page). null = no tie at the cut.
export function finalistNote(session, teams, scores, n = 3) {
  const active = teams.filter((t) => t.members?.length)
  const useAverage = hasUnevenByeGames(active, session, scores)
  const stats = useAverage ? computeTeamStandingsStats(active, scores, session) : null
  const ranked = rankLeague(active, lastCardsOf(session, scores), { stats, useAverage })
  const comparator = useAverage ? cmpAverage : cmpStandard
  if (ranked.length <= n) return null
  const sameMetric = useAverage ? ranked[n - 1].ppg === ranked[n].ppg : pts(ranked[n - 1]) === pts(ranked[n])
  if (!sameMetric) return null
  const level = ranked.filter((t) => (useAverage ? t.ppg === ranked[n - 1].ppg : pts(t) === pts(ranked[n - 1])))
  const cards = (t) => (Number.isFinite(t.cards) ? `${t.cards} card${t.cards === 1 ? '' : 's'} left` : 'no cards recorded')
  const head = useAverage
    ? `${level.map((t) => t.name).join(', ')} are level on ${ranked[n - 1].ppg.toFixed(2)} pts/game.`
    : `${level.map((t) => t.name).join(', ')} are level on ${pts(ranked[n - 1])} points.`
  if (comparator(ranked[n - 1], ranked[n]) === 0) {
    return [head, 'They also have the same cards left in the last round.', scores?.playoff_0 ? 'A play-off game decided the last finalist spot.' : 'A play-off game decides the last finalist spot.']
  }
  return [
    head,
    'The team with fewer cards left in the last round goes through.',
    ...level.map((t) => `${t.name}: ${cards(t)} → ${ranked.indexOf(t) < n ? 'goes to the final' : 'misses out'}`),
  ]
}
