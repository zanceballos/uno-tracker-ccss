import { FORMAT_META } from './modes.js'
import {
  buildTablePlayers,
  collectRecentNeighborPairs,
  computeAlternatingSeating,
  extractNeighborPairs,
} from './seating.js'

export const MAX_TABLES = 3
export const MAX_PER_TABLE = 3
export const SPLIT_SQUAD_MIN_PLAYERS = 4

export function tableSizes(n) {
  if (n <= 0) return []
  const count = Math.min(MAX_TABLES, Math.max(1, Math.floor(n / 2)))
  const sizes = Array(count).fill(Math.min(2, n))
  let left = Math.min(n, count * MAX_PER_TABLE) - sizes.reduce((a, b) => a + b, 0)
  for (let i = 0; left > 0; i = (i + 1) % count) {
    if (sizes[i] < MAX_PER_TABLE) { sizes[i]++; left-- }
  }
  return sizes.sort((a, b) => b - a)
}

const shuffle = (arr, rng) => {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

const pairKey = (a, b) => (a < b ? `${a}|${b}` : `${b}|${a}`)

// Returns active team IDs that have played fewer rounds than the highest-played team in `history`,
// ensuring cumulative Bye fairness so no team sits out twice before everyone else has sat out once.
export function computeByePriority(teamIds, history = []) {
  if (!history.length || !teamIds.length) return []
  const played = Object.fromEntries(teamIds.map((id) => [id, 0]))
  for (const round of history) {
    const seenThisRound = new Set()
    for (const table of round ?? []) {
      for (const id of table ?? []) {
        if (id in played && !seenThisRound.has(id)) {
          played[id] += 1
          seenThisRound.add(id)
        }
      }
    }
  }
  const maxPlayed = Math.max(0, ...Object.values(played))
  return teamIds.filter((id) => played[id] < maxPlayed)
}

export function assignTables(teamIds, history = [], rng = Math.random, priority = []) {
  const seated = teamIds.length
  if (seated === 0) {
    return { tables: [], casual: [], warning: null, repeatPairs: 0 }
  }
  const sizes = tableSizes(seated)
  const met = new Map()
  for (const round of history)
    for (const table of round)
      for (let i = 0; i < table.length; i++)
        for (let j = i + 1; j < table.length; j++)
          met.set(pairKey(table[i], table[j]), (met.get(pairKey(table[i], table[j])) ?? 0) + 1)

  const cap = sizes.reduce((a, b) => a + b, 0)
  const prioritySet = new Set(priority)
  const pool = [...shuffle(teamIds.filter((id) => prioritySet.has(id)), rng), ...shuffle(teamIds.filter((id) => !prioritySet.has(id)), rng)]
  const chosen = pool.slice(0, cap)
  const extra = pool.slice(cap)

  let best = null
  let bestScore = Infinity
  for (let attempt = 0; attempt < 300 && bestScore > 0; attempt++) {
    const order = shuffle(chosen, rng)
    const tables = []
    let at = 0
    for (const s of sizes) { tables.push(order.slice(at, at + s)); at += s }
    let score = 0
    for (const t of tables)
      for (let i = 0; i < t.length; i++)
        for (let j = i + 1; j < t.length; j++) score += met.get(pairKey(t[i], t[j])) ?? 0
    if (score < bestScore) { best = { tables, extra }; bestScore = score }
  }

  const casualNeeded = best.extra.length > 0
  return {
    tables: best.tables,
    casual: best.extra,
    warning: casualNeeded ? `${teamIds.length} teams: add a casual non-scoring table for ${best.extra.length} team(s).` : null,
    repeatPairs: bestScore,
  }
}

function activeRosterFor(team, players = []) {
  const fromPlayers = (Array.isArray(players) ? players : []).filter((p) => p.teamId === team.id)
  if (fromPlayers.length > 0) return fromPlayers
  return (Array.isArray(team?.members) ? team.members : []).map((name, idx) => ({
    id: `${team.id}_m${idx}`,
    name,
    teamId: team.id,
  }))
}

/**
 * Automatically selects the ideal league matchmaking format from active team/player counts,
 * while honoring any valid organiser override (`auto`, `split-squad`, `round-robin-bye`, `three-way`).
 */
export function detectMatchmakingFormat({ teams = [], players = [], preferredMode = 'auto' } = {}) {
  const activeTeams = (Array.isArray(teams) ? teams : []).filter((t) => activeRosterFor(t, players).length > 0)

  if (activeTeams.length !== 3) {
    return {
      format: 'standard',
      label: FORMAT_META.standard.badge,
      shortLabel: FORMAT_META.standard.short,
      tone: FORMAT_META.standard.tone,
      eligibleForSplitSquad: false,
      isThreeTeam: false,
      overridden: false,
      fallbackNote: null,
      reason:
        activeTeams.length > 9
          ? `${activeTeams.length} teams — 3 scored tables with fair Cheering Squad rotation.`
          : 'Anti-repeat opponent & seat shuffling across rounds.',
    }
  }

  const rosters = activeTeams.map((t) => activeRosterFor(t, players))
  const eligibleForSplitSquad = rosters.every((r) => r.length >= SPLIT_SQUAD_MIN_PLAYERS)
  const mode = preferredMode || 'auto'

  if (mode === 'three-way') {
    return {
      format: 'three-way',
      label: FORMAT_META['three-way'].badge,
      shortLabel: FORMAT_META['three-way'].short,
      tone: FORMAT_META['three-way'].tone,
      eligibleForSplitSquad,
      isThreeTeam: true,
      overridden: true,
      fallbackNote: null,
      reason: 'All 3 teams share 1 table with anti-repeat seat order rotation each round.',
    }
  }

  if (mode === 'split-squad' || (mode === 'auto' && eligibleForSplitSquad)) {
    if (eligibleForSplitSquad) {
      return {
        format: 'split-squad',
        label: FORMAT_META['split-squad'].badge,
        shortLabel: FORMAT_META['split-squad'].short,
        tone: FORMAT_META['split-squad'].tone,
        eligibleForSplitSquad: true,
        isThreeTeam: true,
        overridden: mode === 'split-squad',
        fallbackNote: null,
        reason: '3 parallel 2-team tables (A vs B, B vs C, C vs A) — everyone plays every round.',
      }
    }
    return {
      format: 'round-robin-bye',
      label: FORMAT_META['round-robin-bye'].badge,
      shortLabel: FORMAT_META['round-robin-bye'].short,
      tone: FORMAT_META['round-robin-bye'].tone,
      eligibleForSplitSquad: false,
      isThreeTeam: true,
      overridden: false,
      fallbackNote: 'Split-Squad needs 4+ players per team — switched automatically to 1v1 + Cheering Squad.',
      reason: '2 teams play 1v1 each round while the 3rd team rests as the Cheering Squad.',
    }
  }

  return {
    format: 'round-robin-bye',
    label: FORMAT_META['round-robin-bye'].badge,
    shortLabel: FORMAT_META['round-robin-bye'].short,
    tone: FORMAT_META['round-robin-bye'].tone,
    eligibleForSplitSquad,
    isThreeTeam: true,
    overridden: mode === 'round-robin-bye',
    fallbackNote: null,
    reason: '2 teams play 1v1 each round (A vs B, B vs C, C vs A) while the 3rd team cheers.',
  }
}

/**
 * Splits a team's 4+ player roster into two 2-player squads `[squadA, squadB]` for `roundNumber` (1-based):
 * - Round 1: [0, 1] vs Opp1, [2, 3] vs Opp2
 * - Round 2: [2, 3] vs Opp1, [0, 1] vs Opp2 (every player faces a brand-new opposing team & squad!)
 * - Round 3: [0, 2] vs Opp1, [1, 3] vs Opp2 (re-paired teammates & brand-new opposing squads never seen in R1 or R2!)
 */
function splitSquadPairsForRound(rosterIds, roundNumber, squadIndexOffset = 0) {
  const n = rosterIds.length
  const ids = rosterIds.slice()
  const r = ((Math.max(1, Number(roundNumber) || 1) - 1) % 3) + 1

  if (n === 4) {
    if (r === 1) return [[ids[0], ids[1]], [ids[2], ids[3]]]
    if (r === 2) return [[ids[2], ids[3]], [ids[0], ids[1]]]
    // Round 3: mix teammates AND alternate squad slots so zero opposing squads repeat from R1 or R2
    return squadIndexOffset % 2 === 0
      ? [[ids[0], ids[2]], [ids[1], ids[3]]]
      : [[ids[1], ids[3]], [ids[0], ids[2]]]
  }

  // Fallback for 5+ player teams: rotate cyclically and pick 2 disjoint pairs
  const shift = ((r - 1) * 2 + squadIndexOffset) % n
  const rotated = [...ids.slice(shift), ...ids.slice(0, shift)]
  return [rotated.slice(0, 2), rotated.slice(2, 4)]
}

/**
 * Computes anti-repeat alternating `seatOrder` (array of player IDs) for a table entry
 * and appends its adjacent neighbor pairs to `neighborHistory` so subsequent tables/rounds rotate cleanly.
 */
function attachAntiRepeatSeating(table, teamsById, players, neighborHistory, roundNumber) {
  const tablePlayers = buildTablePlayers(table, teamsById, players, null, null)
  const solved = computeAlternatingSeating(tablePlayers, {
    recentNeighborPairs: neighborHistory,
    rotationOffset: Math.max(0, (Number(roundNumber) || 1) - 1),
  })
  const seatOrder = solved.seats.map((s) => s.id)
  for (const p of extractNeighborPairs(seatOrder)) {
    neighborHistory.set(p, (neighborHistory.get(p) ?? 0) + 1)
  }
  return { ...table, seatOrder }
}

/**
 * Master round generator used by Organiser Dashboard & automated tests.
 * Automatically picks Split-Squad (>= 4 players/team) or Round-Robin + Bye (< 4 players/team) for 3 teams,
 * honors organiser overrides, tracks opponent + seat-neighbor history, and outputs 3D-ready tables.
 */
export function generateRoundPlan({
  roundNumber = 1,
  teams = [],
  players = [],
  seatingHistory = {},
  roundMetaHistory = {},
  preferredMode = 'auto',
  rng = Math.random,
} = {}) {
  const activeTeams = (Array.isArray(teams) ? teams : [])
    .filter((t) => activeRosterFor(t, players).length > 0)
    .sort((a, b) => (a.number ?? 0) - (b.number ?? 0) || String(a.id).localeCompare(String(b.id)))
  const teamsById = Object.fromEntries(activeTeams.map((t) => [t.id, t]))
  const activeIds = activeTeams.map((t) => t.id)

  const roundKey = String(roundNumber)
  const priorKeys = ['1', '2', '3'].filter((k) => Number(k) < Number(roundNumber) && Array.isArray(seatingHistory?.[k]))
  const priorRounds = priorKeys.map((k) => seatingHistory[k].map((tbl) => tbl.teams ?? []))
  const neighborHistory = collectRecentNeighborPairs(seatingHistory, roundKey)

  const detected = detectMatchmakingFormat({ teams: activeTeams, players, preferredMode })

  if (activeIds.length === 0) {
    return {
      ...detected,
      tables: [],
      byeTeamIds: [],
      warning: null,
      repeatPairs: 0,
      recommendedRounds: null,
    }
  }

  // 1. 3-Team Split-Squad Head-to-Head (3 parallel 2-team tables, 2 players/team per table, zero byes)
  if (detected.format === 'split-squad' && activeIds.length === 3) {
    const [A, B, C] = activeIds
    const rosterIds = Object.fromEntries(
      activeTeams.map((t) => [t.id, activeRosterFor(t, players).map((p) => p.id)]),
    )

    const [aForB, aForC] = splitSquadPairsForRound(rosterIds[A], roundNumber, 0)
    const [bForA, bForC] = splitSquadPairsForRound(rosterIds[B], roundNumber, 1)
    const [cForB, cForA] = splitSquadPairsForRound(rosterIds[C], roundNumber, 0)

    const rawTables = [
      { teams: [A, B], squads: { [A]: aForB, [B]: bForA } },
      { teams: [B, C], squads: { [B]: bForC, [C]: cForB } },
      { teams: [C, A], squads: { [C]: cForA, [A]: aForC } },
    ]

    const tables = rawTables.map((tbl) =>
      attachAntiRepeatSeating(tbl, teamsById, players, neighborHistory, roundNumber),
    )

    return {
      ...detected,
      tables,
      byeTeamIds: [],
      warning: null,
      repeatPairs: 0,
      recommendedRounds: null,
    }
  }

  // 2. 3-Team Round-Robin with Rotating Bye (R1: A vs B [C rests], R2: B vs C [A rests], R3: C vs A [B rests])
  if (detected.format === 'round-robin-bye' && activeIds.length === 3) {
    const [A, B, C] = activeIds
    const allMatchups = [
      { teams: [A, B], bye: C },
      { teams: [B, C], bye: A },
      { teams: [C, A], bye: B },
    ]

    // Count prior head-to-head matchups and prior Byes so we pick an unseen matchup and a team that hasn't rested
    const met = new Map()
    const byeCounts = Object.fromEntries(activeIds.map((id) => [id, 0]))
    for (const k of priorKeys) {
      const roundTables = seatingHistory[k] ?? []
      const seatedInRound = new Set()
      for (const tbl of roundTables) {
        const tids = tbl.teams ?? []
        tids.forEach((id) => seatedInRound.add(id))
        if (tids.length === 2) {
          const pk = pairKey(tids[0], tids[1])
          met.set(pk, (met.get(pk) ?? 0) + 1)
        }
      }
      const metaByes = roundMetaHistory?.[k]?.byeTeamIds
      const byes = Array.isArray(metaByes)
        ? metaByes
        : activeIds.filter((id) => !seatedInRound.has(id))
      for (const bid of byes) {
        if (bid in byeCounts) byeCounts[bid] += 1
      }
    }

    // Score each candidate matchup: prioritize unseen pair first, then resting team with fewest prior Byes
    const chosen = allMatchups
      .map((m, idx) => ({
        ...m,
        idx,
        pairRepeats: met.get(pairKey(m.teams[0], m.teams[1])) ?? 0,
        byeCount: byeCounts[m.bye] ?? 0,
      }))
      .sort((x, y) => x.pairRepeats - y.pairRepeats || x.byeCount - y.byeCount || x.idx - y.idx)[0]

    const table = attachAntiRepeatSeating(
      { teams: chosen.teams },
      teamsById,
      players,
      neighborHistory,
      roundNumber,
    )

    return {
      ...detected,
      tables: [table],
      byeTeamIds: [chosen.bye],
      warning: detected.fallbackNote,
      repeatPairs: chosen.pairRepeats,
      recommendedRounds: 3,
    }
  }

  // 3. 3-Team Classic 3-Way Fallback with Anti-Repeat Seat Shuffling
  if (detected.format === 'three-way' && activeIds.length === 3) {
    const rotatedTeams =
      roundNumber % 2 === 0 ? [activeIds[0], activeIds[2], activeIds[1]] : activeIds
    const table = attachAntiRepeatSeating(
      { teams: rotatedTeams },
      teamsById,
      players,
      neighborHistory,
      roundNumber,
    )
    return {
      ...detected,
      tables: [table],
      byeTeamIds: [],
      warning: null,
      repeatPairs: priorRounds.length,
      recommendedRounds: null,
    }
  }

  // 4. Standard Multi-Team Anti-Repeat Matchmaking (2 teams or 4+ teams)
  const priority = computeByePriority(activeIds, priorRounds)
  const res = assignTables(activeIds, priorRounds, rng, priority)
  const tables = res.tables.map((tids) =>
    attachAntiRepeatSeating({ teams: tids }, teamsById, players, neighborHistory, roundNumber),
  )

  return {
    ...detected,
    tables,
    byeTeamIds: res.casual,
    warning: res.warning,
    repeatPairs: res.repeatPairs,
    recommendedRounds: null,
  }
}
