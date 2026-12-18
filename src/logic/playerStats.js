import { roundLabel } from './participants.js'

const DEFAULT_ROUNDS = 2
const cardVal = (x) => (Number.isFinite(x) ? x : 1e9)

const scoreOrder = (k) => {
  const [r, t] = String(k).split('_')
  return (r === 'playoff' ? 90 : r === 'final' ? 99 : Number(r) || 0) * 100 + (Number(t) || 0)
}

function rankActiveTeams(teams, session, scores) {
  const last = String(session?.rounds ?? DEFAULT_ROUNDS)
  const lastCards = {}
  for (const [k, v] of Object.entries(scores ?? {})) {
    if (k.startsWith(`${last}_`)) Object.assign(lastCards, v?.cards ?? {})
  }
  return teams
    .map((t) => ({ ...t, cards: lastCards[t.id] }))
    .sort((a, b) => (b.points ?? 0) - (a.points ?? 0) || cardVal(a.cards) - cardVal(b.cards))
}

/**
 * Pure, unit-testable player stats aggregator.
 * Pulls every real metric available across the current live session (`session`, `teamsById`, `scores`)
 * and past completed sessions (`past` from `pastSessions` collection).
 */
export function computePlayerStats(seat, { session = null, teamsById = {}, scores = {}, past = [] } = {}) {
  if (!seat) return null

  const team = teamsById[seat.teamId] ?? null
  const activeTeams = Object.values(teamsById).filter((t) => t?.members?.length)
  const ranked = activeTeams.length ? rankActiveTeams(activeTeams, session, scores) : []
  const rankIdx = ranked.findIndex((t) => t.id === seat.teamId)
  const teamRank = rankIdx >= 0 ? rankIdx + 1 : null
  const totalActiveTeams = ranked.length

  const sortedKeys = Object.keys(scores ?? {}).sort((a, b) => scoreOrder(a) - scoreOrder(b))

  const playedRounds = []
  const teamHistory = []
  let playerWins = 0
  let playerWentOut = 0
  let teamWins = 0
  let teamWentOut = 0
  let bestCards = null

  for (const key of sortedKeys) {
    const sc = scores[key]
    if (!sc) continue
    const label = roundLabel(key)
    const tableNum = Number(String(key).split('_')[1]) + 1
    const teamInScore =
      (sc.award && Object.prototype.hasOwnProperty.call(sc.award, seat.teamId)) ||
      (sc.cards && Object.prototype.hasOwnProperty.call(sc.cards, seat.teamId)) ||
      Boolean(sc.participants?.[seat.teamId]?.length)

    if (!teamInScore) continue

    const participantIds = sc.participants?.[seat.teamId] ?? []
    const didPlay = participantIds.includes(seat.id)
    const pts = sc.award?.[seat.teamId] ?? 0
    const cardsLeft = Number.isFinite(sc.cards?.[seat.teamId]) ? sc.cards[seat.teamId] : null
    const won = sc.winnerId === seat.teamId || Boolean(sc.leaders?.includes(seat.teamId))
    const wentOut = Boolean(sc.wentOut && sc.winnerId === seat.teamId)

    if (won) teamWins++
    if (wentOut) teamWentOut++
    if (cardsLeft != null && (bestCards == null || cardsLeft < bestCards)) {
      bestCards = cardsLeft
    }

    if (didPlay) {
      playedRounds.push({ key, label, tableNum, pts, cardsLeft, won, wentOut })
      if (won) playerWins++
      if (wentOut) playerWentOut++
    }

    teamHistory.push({ key, label, tableNum, pts, cardsLeft, won, wentOut, didPlay })
  }

  // Pull all-time career stats from completed pastSessions matching first name (case-insensitive)
  const normName = String(seat.name ?? '').trim().toLowerCase()
  let pastSessionsCount = 0
  let pastPoints = 0
  let pastRoundsPlayed = 0
  let pastChampionships = 0

  if (normName && Array.isArray(past)) {
    for (const ps of past) {
      const playerRec = (ps.players ?? []).find(
        (p) => String(p.name ?? '').trim().toLowerCase() === normName,
      )
      const partRec = (ps.participation ?? []).find(
        (p) => String(p.name ?? '').trim().toLowerCase() === normName,
      )

      if (playerRec || partRec) {
        pastSessionsCount++
        pastPoints += Number(playerRec?.points ?? 0)
        pastRoundsPlayed += Number(partRec?.played ?? 0)

        const champ = ps.standings?.[0]
        if (
          champ?.members?.some((m) => String(m ?? '').trim().toLowerCase() === normName)
        ) {
          pastChampionships++
        }
      }
    }
  }

  const currentTeamPoints = (team?.points ?? 0) + (team?.finalAward ?? 0)
  const teammates = (team?.members ?? []).filter(
    (m) => String(m ?? '').trim().toLowerCase() !== normName,
  )

  return {
    playerId: seat.id,
    name: seat.name,
    displayName: seat.displayName,
    teamId: seat.teamId,
    teamName: team?.name ?? seat.teamName,
    teamHex: seat.teamHex,
    teamInk: seat.teamInk,
    isMyTeam: seat.isMyTeam,
    side: seat.side,
    // Current session stats
    roundsPlayedThisSession: playedRounds.length,
    playedRounds,
    playerWins,
    playerWentOut,
    teamPoints: currentTeamPoints,
    teamRank,
    totalActiveTeams,
    teamGamesScored: teamHistory.length,
    teamWins,
    teamWentOut,
    bestCards,
    teamHistory,
    teammates,
    // All-time career stats (pastSessions + current)
    hasPastHistory: pastSessionsCount > 0,
    pastSessionsCount,
    pastRoundsPlayed,
    totalCareerRounds: pastRoundsPlayed + playedRounds.length,
    pastPoints,
    totalCareerPoints: pastPoints + currentTeamPoints,
    pastChampionships,
  }
}
