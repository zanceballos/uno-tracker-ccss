import { resolveTeamColor, teamColor } from '../components/teamColors.js'
import { firstName } from '../firstName.js'

export const MAX_3D_SEATS = 12
export const MAX_NAMEPLATE_CHARS = 14
export const BASE_TABLE_SIZE = 2.65
export const TABLE_SIZE_STEP = 0.98
export const TABLE_TOP_Y = 0.82

const SIDE_NAMES = ['north', 'east', 'south', 'west']
// Distribute extra seats across opposite sides first (North, South, East, West) so even counts stay symmetric
const REMAINDER_ORDER = [0, 2, 1, 3]

/**
 * Truncates a player name for crisp, collision-free 3D nameplates.
 * Enforces a hard ceiling of `maxChars` characters including the trailing ellipsis.
 */
export function truncatePlayerName(name, maxChars = MAX_NAMEPLATE_CHARS) {
  const cleaned = String(name ?? '').trim().replace(/\s+/g, ' ')
  if (!cleaned) return 'Player'
  if (maxChars <= 1) return cleaned.slice(0, Math.max(0, maxChars))
  if (cleaned.length <= maxChars) return cleaned
  return `${cleaned.slice(0, maxChars - 1).trimEnd()}…`
}

/**
 * Distributes `seatCount` players across the 4 sides of a square table [north, east, south, west].
 * Balances opposite sides first so N=2, 4, 6, 8, 10, 12 are bilaterally symmetric.
 */
export function distributeSquareSides(seatCount) {
  const n = Math.max(0, Math.floor(Number(seatCount) || 0))
  const base = Math.floor(n / 4)
  const rem = n % 4
  const counts = [base, base, base, base]
  for (let i = 0; i < rem; i++) {
    counts[REMAINDER_ORDER[i]]++
  }
  return counts
}

/**
 * Computes responsive 3D square-table, seat, card-hand, and camera metrics for `seatCount` players.
 * Guards against division-by-zero (`seatCount <= 0`), scales table side length & camera back
 * proportionally for crowded tables (`N > 8`), and flags a 2D editorial fallback above `N > 12`.
 */
export function computeTableGeometryMetrics(seatCount) {
  const n = Math.max(0, Math.floor(Number(seatCount) || 0))
  const sideCounts = distributeSquareSides(n)
  const maxPerSide = Math.max(1, ...sideCounts)

  // Scale square table side length cleanly as seats-per-side grows (1->2.65, 2->3.63, 3->4.61)
  const tableSize = Number((BASE_TABLE_SIZE + Math.max(0, maxPerSide - 1) * TABLE_SIZE_STEP).toFixed(3))
  const tableHalf = Number((tableSize / 2).toFixed(3))
  const seatOffset = Number((tableHalf + 0.76).toFixed(3))
  const cardOffset = Number(Math.max(0.6, tableHalf - 0.34).toFixed(3))
  const seatScale = n <= 8 ? 1 : Number(Math.max(0.84, 1 - (n - 8) * 0.035).toFixed(3))

  // Pull camera back proportionally to the square table diagonal footprint so nothing overlaps or clips
  const footprintRadius = seatOffset * 1.16 + 1.1
  const cameraDistance = Number(Math.max(7.8, footprintRadius * 2.45).toFixed(3))
  const cameraHeight = Number((cameraDistance * 0.68).toFixed(3))
  const cameraZ = Number((cameraDistance * 0.78).toFixed(3))

  return {
    seatCount: n,
    sideCounts,
    maxPerSide,
    tableSize,
    tableHalf,
    tableRadius: tableHalf,
    seatOffset,
    seatRadius: seatOffset,
    cardOffset,
    tableTopY: TABLE_TOP_Y,
    seatScale,
    nameplateY: Number((1.72 * seatScale + 0.14).toFixed(3)),
    cameraDistance,
    cameraHeight,
    cameraZ,
    use2DFallback: n > MAX_3D_SEATS,
  }
}

/**
 * Counts same-team adjacent pairs around the closed table perimeter (including wrap-around seat N-1 <-> seat 0).
 */
export function countCircularConflicts(seats) {
  const n = Array.isArray(seats) ? seats.length : 0
  if (n <= 1) return { conflictCount: 0, conflictPairs: [] }

  const conflictPairs = []
  if (n === 2) {
    if (seats[0]?.teamId != null && seats[0].teamId === seats[1]?.teamId) {
      conflictPairs.push([0, 1])
    }
    return { conflictCount: conflictPairs.length, conflictPairs }
  }

  for (let i = 0; i < n; i++) {
    const next = (i + 1) % n
    if (seats[i]?.teamId != null && seats[i].teamId === seats[next]?.teamId) {
      conflictPairs.push([i, next])
    }
  }
  return { conflictCount: conflictPairs.length, conflictPairs }
}

/**
 * Round-robin interleaving across team buckets sorted by remaining count descending.
 */
function buildRoundRobinOrder(buckets) {
  const queues = buckets.map((b) => [...b.players])
  const result = []

  let remaining = queues.reduce((sum, q) => sum + q.length, 0)
  while (remaining > 0) {
    queues.sort((a, b) => b.length - a.length)
    let placedThisPass = false
    for (let i = 0; i < queues.length; i++) {
      if (queues[i].length > 0) {
        result.push(queues[i].shift())
        remaining--
        placedThisPass = true
      }
    }
    if (!placedThisPass) break
  }

  return result
}

/**
 * Even-odd stride interleaving across flattened team buckets sorted by count descending.
 * Provably achieves the exact mathematical minimum number of perimeter same-team adjacencies.
 */
function buildEvenOddOrder(buckets) {
  const flat = []
  for (const bucket of buckets) {
    for (const player of bucket.players) {
      flat.push(player)
    }
  }

  const n = flat.length
  const ordered = new Array(n)
  let cursor = 0

  for (let slot = 0; slot < n; slot += 2) {
    ordered[slot] = flat[cursor++]
  }
  for (let slot = 1; slot < n; slot += 2) {
    ordered[slot] = flat[cursor++]
  }

  return ordered
}

/**
 * Maps `n` ordered seats onto the 4 sides of a square table in continuous clockwise perimeter order:
 *   North (left -> right), East (top -> bottom), South (right -> left), West (bottom -> top).
 * Each seat faces perpendicularly inward toward its table edge (local +Z faces table).
 */
function computeSquarePerimeterPositions(n, metrics) {
  const { sideCounts, tableSize, seatOffset, cardOffset } = metrics
  const usableSpan = Math.max(0.8, tableSize - 0.72)
  const positions = []

  for (let sideIdx = 0; sideIdx < 4; sideIdx++) {
    const count = sideCounts[sideIdx]
    const side = SIDE_NAMES[sideIdx]

    for (let j = 0; j < count; j++) {
      // Normalized -0.5..+0.5 along the side's clockwise direction, centered cleanly inside corners
      const frac = count === 1 ? 0 : (j + 0.5) / count - 0.5
      const along = frac * usableSpan

      let x
      let z
      let cardX
      let cardZ
      let normalX
      let normalZ
      let facingY

      if (sideIdx === 0) {
        // North edge: left -> right, facing +Z (inward)
        x = along
        z = -seatOffset
        cardX = along
        cardZ = -cardOffset
        normalX = 0
        normalZ = -1
        facingY = 0
      } else if (sideIdx === 1) {
        // East edge: top -> bottom, facing -X (inward)
        x = seatOffset
        z = along
        cardX = cardOffset
        cardZ = along
        normalX = 1
        normalZ = 0
        facingY = -Math.PI / 2
      } else if (sideIdx === 2) {
        // South edge: right -> left, facing -Z (inward)
        x = -along
        z = seatOffset
        cardX = -along
        cardZ = cardOffset
        normalX = 0
        normalZ = 1
        facingY = Math.PI
      } else {
        // West edge: bottom -> top, facing +X (inward)
        x = -seatOffset
        z = -along
        cardX = -cardOffset
        cardZ = -along
        normalX = -1
        normalZ = 0
        facingY = Math.PI / 2
      }

      positions.push({
        side,
        sideIndex: sideIdx,
        slotOnSide: j,
        sideCount: count,
        alongNorm: frac,
        angle: Number(Math.atan2(z, x).toFixed(4)),
        x: Number(x.toFixed(4)),
        z: Number(z.toFixed(4)),
        cardX: Number(cardX.toFixed(4)),
        cardZ: Number(cardZ.toFixed(4)),
        normalX,
        normalZ,
        facingY: Number(facingY.toFixed(4)),
      })
    }
  }

  return positions.slice(0, n)
}

/**
 * Builds canonical undirected pair key for two adjacent player IDs.
 */
const neighborPairKey = (a, b) => (a < b ? `${a}|${b}` : `${b}|${a}`)

/**
 * Extracts all circular adjacent player-ID neighbor pairs around a seated table.
 */
export function extractNeighborPairs(seatsOrIds = []) {
  const ids = (Array.isArray(seatsOrIds) ? seatsOrIds : [])
    .map((s) => (typeof s === 'string' ? s : s?.id))
    .filter(Boolean)
  const pairs = []
  const n = ids.length
  if (n <= 1) return pairs
  if (n === 2) {
    pairs.push(neighborPairKey(ids[0], ids[1]))
    return pairs
  }
  for (let i = 0; i < n; i++) {
    pairs.push(neighborPairKey(ids[i], ids[(i + 1) % n]))
  }
  return pairs
}

/**
 * Collects recent adjacent neighbor pairs from prior rounds in `session.seating`.
 */
export function collectRecentNeighborPairs(seatingHistory = {}, excludeRoundKey = null) {
  const pairCounts = new Map()
  for (const [roundKey, tables] of Object.entries(seatingHistory ?? {})) {
    if (excludeRoundKey && roundKey === String(excludeRoundKey)) continue
    if (!Array.isArray(tables)) continue
    for (const table of tables) {
      const order = Array.isArray(table?.seatOrder) ? table.seatOrder : []
      for (const pair of extractNeighborPairs(order)) {
        pairCounts.set(pair, (pairCounts.get(pair) ?? 0) + 1)
      }
    }
  }
  return pairCounts
}

/**
 * Scores how many adjacent player pairs in `arranged` appeared in `recentNeighborPairs` (Set or Map).
 */
function countRepeatedNeighbors(arranged, recentNeighborPairs) {
  if (!recentNeighborPairs) return 0
  const isMap = recentNeighborPairs instanceof Map
  const isSet = recentNeighborPairs instanceof Set
  if (!isMap && !isSet) return 0
  let score = 0
  for (const pair of extractNeighborPairs(arranged)) {
    if (isMap) score += recentNeighborPairs.get(pair) ?? 0
    else if (recentNeighborPairs.has(pair)) score += 1
  }
  return score
}

/**
 * Rotates an array cyclically by `offset`.
 */
function rotateArray(arr, offset) {
  const len = arr.length
  if (len <= 1) return arr.slice()
  const k = ((offset % len) + len) % len
  return [...arr.slice(k), ...arr.slice(0, k)]
}

/**
 * Evaluates valid alternating seat candidates (permuting bucket order & intra-team player shifts)
 * to minimize repeated side-by-side neighbors without ever worsening same-team conflicts.
 */
function pickBestAlternatingOrder(buckets, recentNeighborPairs = null, rotationOffset = 0) {
  const evaluate = (candBuckets) => {
    const rr = buildRoundRobinOrder(candBuckets)
    const rrConf = countCircularConflicts(rr).conflictCount
    if (rrConf === 0) return { arranged: rr, conflictCount: 0 }
    const eo = buildEvenOddOrder(candBuckets)
    const eoConf = countCircularConflicts(eo).conflictCount
    return eoConf <= rrConf
      ? { arranged: eo, conflictCount: eoConf }
      : { arranged: rr, conflictCount: rrConf }
  }

  const base = evaluate(buckets)
  const hasHistory =
    recentNeighborPairs instanceof Map
      ? recentNeighborPairs.size > 0
      : recentNeighborPairs instanceof Set
        ? recentNeighborPairs.size > 0
        : false

  if (!hasHistory && !rotationOffset) {
    return base.arranged
  }

  // Build compact set of bucket orderings (rotations + reversed rotations)
  const bucketOrders = []
  for (let bRot = 0; bRot < buckets.length; bRot++) {
    const shifted = rotateArray(buckets, bRot)
    bucketOrders.push(shifted)
    if (buckets.length >= 3) {
      bucketOrders.push([...shifted].reverse())
    }
  }

  let bestArranged = base.arranged
  let bestConflicts = base.conflictCount
  let bestRepeats = countRepeatedNeighbors(base.arranged, recentNeighborPairs)
  let bestScore = bestConflicts * 1000 + bestRepeats

  // Try bucket orderings combined with intra-team player rotations/reversals
  const maxTeamSize = Math.max(1, ...buckets.map((b) => b.players.length))
  const seenSigs = new Set()

  for (let oIdx = 0; oIdx < bucketOrders.length; oIdx++) {
    const bOrder = bucketOrders[oIdx]
    for (let shift = 0; shift < maxTeamSize; shift++) {
      for (const revOdd of [false, true]) {
        const tweaked = bOrder.map((b, bi) => {
          const rotated = rotateArray(b.players, shift + bi * (rotationOffset + 1))
          return {
            ...b,
            players: revOdd && bi % 2 === 1 ? rotated.reverse() : rotated,
          }
        })
        // Re-sort by descending size while preserving relative order among equal sizes
        const sortedTweaked = [...tweaked].sort((a, b) => b.players.length - a.players.length)
        const cand = evaluate(sortedTweaked)
        if (cand.conflictCount > bestConflicts) continue

        const sig = cand.arranged.map((p) => p.id).join(',')
        if (seenSigs.has(sig)) continue
        seenSigs.add(sig)

        const repeats = countRepeatedNeighbors(cand.arranged, recentNeighborPairs)
        const totalScore = cand.conflictCount * 1000 + repeats
        if (totalScore < bestScore) {
          bestArranged = cand.arranged
          bestConflicts = cand.conflictCount
          bestRepeats = repeats
          bestScore = totalScore
          if (bestConflicts === 0 && bestRepeats === 0) return bestArranged
        }
      }
    }
  }

  return bestArranged
}

/**
 * Pure, unit-testable square-table alternating seating solver.
 * Arranges `players` around all 4 sides of a square table so no two teammates sit adjacent
 * (including across corners and wrap-around seat N-1 <-> seat 0) whenever mathematically possible.
 *
 * Optional `options`:
 * - `recentNeighborPairs`: Map<pairKey, count> | Set<pairKey> to avoid seating the same neighbors back-to-back
 * - `preferredSeatOrder`: string[] of player IDs (e.g. from `table.seatOrder`) honored whenever it achieves
 *   the minimum same-team conflict count
 * - `rotationOffset`: number (e.g. round index) used to vary seatings cleanly across rounds
 */
export function computeAlternatingSeating(players = [], options = {}) {
  const rawList = Array.isArray(players) ? players.filter(Boolean) : []

  const seenIds = new Set()
  const normalized = []
  for (let idx = 0; idx < rawList.length; idx++) {
    const p = rawList[idx]
    const color = teamColor(p.colorIndex ?? 0)
    const teamId = p.teamId != null && p.teamId !== '' ? String(p.teamId) : `team_${idx}`
    const fullName = String(p.name ?? '').trim() || `Player ${idx + 1}`
    const explicitId = p.id != null && p.id !== '' ? String(p.id) : null
    if (explicitId && seenIds.has(explicitId)) continue
    let id = explicitId ?? `${teamId}_p${idx}`
    while (seenIds.has(id)) id = `${id}_${idx}`
    seenIds.add(id)
    normalized.push({
      ...p,
      id,
      name: fullName,
      displayName: truncatePlayerName(fullName, MAX_NAMEPLATE_CHARS),
      teamId,
      teamName: String(p.teamName ?? '').trim() || color.name,
      colorIndex: Number.isFinite(Number(p.colorIndex)) ? Number(p.colorIndex) : 0,
      teamHex: p.teamHex || color.hex,
      teamInk: p.teamInk || (color.text === 'text-white' ? '#FFFFFF' : '#111111'),
      isMyTeam: Boolean(p.isMyTeam),
    })
  }

  const n = normalized.length
  const metrics = computeTableGeometryMetrics(n)

  if (n === 0) {
    return {
      seats: [],
      count: 0,
      teamCount: 0,
      isEmpty: true,
      isSinglePlayer: false,
      isStrictlyAlternating: true,
      conflictCount: 0,
      conflictPairs: [],
      volunteerNote: null,
      use2DFallback: false,
      metrics,
    }
  }

  const bucketMap = new Map()
  for (const player of normalized) {
    if (!bucketMap.has(player.teamId)) {
      bucketMap.set(player.teamId, {
        teamId: player.teamId,
        order: bucketMap.size,
        players: [],
      })
    }
    bucketMap.get(player.teamId).players.push(player)
  }

  const buckets = [...bucketMap.values()].sort(
    (a, b) => b.players.length - a.players.length || a.order - b.order,
  )

  const { recentNeighborPairs = null, preferredSeatOrder = null, rotationOffset = 0 } = options ?? {}

  let arranged
  if (n <= 2 || buckets.length <= 1) {
    arranged = normalized
  } else {
    arranged = pickBestAlternatingOrder(buckets, recentNeighborPairs, rotationOffset)

    // If a persisted `seatOrder` (e.g. from round generation) covers the exact seated players
    // without worsening same-team conflicts, honor it so every screen renders identical seats.
    if (Array.isArray(preferredSeatOrder) && preferredSeatOrder.length === n) {
      const byId = new Map(normalized.map((p) => [p.id, p]))
      const seenPref = new Set()
      const ordered = []
      for (const rawId of preferredSeatOrder) {
        const sid = String(rawId)
        if (seenPref.has(sid)) continue
        const found = byId.get(sid)
        if (!found) continue
        seenPref.add(sid)
        ordered.push(found)
      }
      if (ordered.length === n) {
        const prefConflicts = countCircularConflicts(ordered).conflictCount
        const optConflicts = countCircularConflicts(arranged).conflictCount
        if (prefConflicts <= optConflicts) {
          arranged = ordered
        }
      }
    }
  }

  const { conflictCount, conflictPairs } = countCircularConflicts(arranged)
  const conflictSeatSet = new Set()
  for (const [a, b] of conflictPairs) {
    conflictSeatSet.add(a)
    conflictSeatSet.add(b)
  }

  const perimeterCoords = computeSquarePerimeterPositions(n, metrics)

  const seats = arranged.map((player, i) => ({
    ...player,
    ...perimeterCoords[i],
    seatIndex: i,
    hasSameTeamNeighbor: conflictSeatSet.has(i),
  }))

  let volunteerNote = null
  if (conflictCount > 0) {
    if (buckets.length === 1) {
      volunteerNote = 'Only one team is seated at this table — add another team to alternate seats.'
    } else {
      const largestTeam = buckets[0].players[0]?.teamName ?? 'One team'
      volunteerNote = `Uneven team sizes (${largestTeam} has ${buckets[0].players.length} of ${n} seats) — seating minimizes teammates sitting side-by-side.`
    }
  }

  return {
    seats,
    count: n,
    teamCount: buckets.length,
    isEmpty: false,
    isSinglePlayer: n === 1,
    isStrictlyAlternating: conflictCount === 0,
    conflictCount,
    conflictPairs,
    volunteerNote,
    use2DFallback: metrics.use2DFallback,
    metrics,
  }
}

/**
 * Extracts normalized table players for a given seating table entry `{ teams: [teamId, ...], squads?: { [teamId]: [playerId, ...] } }`.
 * Priority: recorded score participants -> pre-assigned Split-Squad players -> full active team roster -> team.members fallback.
 */
export function buildTablePlayers(table, teamsById = {}, players = [], score = null, myTeamId = null) {
  const teamIds = Array.isArray(table?.teams) ? table.teams : []
  const playersById = new Map((Array.isArray(players) ? players : []).map((p) => [p.id, p]))
  const list = []

  for (const tid of teamIds) {
    const team = teamsById[tid]
    if (!team) continue

    const color = resolveTeamColor(team)
    const teamHex = color.hex
    const teamInk = color.text === 'text-white' ? '#FFFFFF' : '#111111'
    const isMyTeam = Boolean(myTeamId && team.id === myTeamId)

    const recordedIds = score?.participants?.[team.id]
    const squadIds = table?.squads?.[team.id]
    let teamPlayers = []

    if (Array.isArray(recordedIds) && recordedIds.length > 0) {
      teamPlayers = recordedIds
        .map((pid) => playersById.get(pid))
        .filter(Boolean)
        .map((p) => ({
          id: p.id,
          name: firstName(p.name) || p.name,
        }))
    }

    if (teamPlayers.length === 0 && Array.isArray(squadIds) && squadIds.length > 0) {
      teamPlayers = squadIds
        .map((pid) => playersById.get(pid))
        .filter((p) => p && p.teamId === team.id)
        .map((p) => ({
          id: p.id,
          name: firstName(p.name) || p.name,
        }))
    }

    if (teamPlayers.length === 0 && Array.isArray(players) && players.length > 0) {
      teamPlayers = players
        .filter((p) => p.teamId === team.id)
        .map((p) => ({
          id: p.id,
          name: firstName(p.name) || p.name,
        }))
    }

    if (teamPlayers.length === 0 && Array.isArray(team.members) && team.members.length > 0) {
      teamPlayers = team.members.map((memberName, idx) => ({
        id: `${team.id}_m${idx}`,
        name: firstName(memberName) || memberName,
      }))
    }

    for (const p of teamPlayers) {
      list.push({
        id: p.id,
        name: p.name,
        teamId: team.id,
        teamName: team.name,
        colorIndex: color.index ?? team.colorIndex ?? 0,
        teamHex,
        teamInk,
        isMyTeam,
      })
    }
  }

  return list
}
