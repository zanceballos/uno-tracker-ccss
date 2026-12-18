import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  BASE_TABLE_SIZE,
  MAX_3D_SEATS,
  MAX_NAMEPLATE_CHARS,
  buildTablePlayers,
  computeAlternatingSeating,
  computeTableGeometryMetrics,
  countCircularConflicts,
  distributeSquareSides,
  truncatePlayerName,
} from './seating.js'

const makePlayers = (spec) => {
  const players = []
  let colorIndex = 0
  for (const [teamId, count] of Object.entries(spec)) {
    for (let i = 1; i <= count; i++) {
      players.push({
        id: `${teamId}_${i}`,
        name: `${teamId} Player ${i}`,
        teamId,
        teamName: `Team ${teamId}`,
        colorIndex,
      })
    }
    colorIndex++
  }
  return players
}

describe('computeAlternatingSeating — core alternating rules', () => {
  it('seats 2 teams × 2 players (4 seats) strictly as [A, B, A, B] on 4 square sides', () => {
    const result = computeAlternatingSeating(makePlayers({ A: 2, B: 2 }))
    assert.equal(result.count, 4)
    assert.deepEqual(
      result.seats.map((s) => s.teamId),
      ['A', 'B', 'A', 'B'],
    )
    assert.deepEqual(
      result.seats.map((s) => s.side),
      ['north', 'east', 'south', 'west'],
    )
    assert.equal(result.conflictCount, 0)
    assert.equal(result.isStrictlyAlternating, true)
    assert.equal(result.volunteerNote, null)
  })

  it('seats 3 teams × 2 players Finals (6 seats) strictly as [A, B, C, A, B, C]', () => {
    const result = computeAlternatingSeating(makePlayers({ A: 2, B: 2, C: 2 }))
    assert.equal(result.count, 6)
    assert.deepEqual(
      result.seats.map((s) => s.teamId),
      ['A', 'B', 'C', 'A', 'B', 'C'],
    )
    assert.deepEqual(result.metrics.sideCounts, [2, 1, 2, 1])
    assert.equal(result.conflictCount, 0)
    assert.equal(result.isStrictlyAlternating, true)
  })

  it('seats 3 teams × 3 players (9 seats) strictly as [A, B, C, A, B, C, A, B, C]', () => {
    const result = computeAlternatingSeating(makePlayers({ A: 3, B: 3, C: 3 }))
    assert.equal(result.count, 9)
    assert.deepEqual(
      result.seats.map((s) => s.teamId),
      ['A', 'B', 'C', 'A', 'B', 'C', 'A', 'B', 'C'],
    )
    assert.equal(result.conflictCount, 0)
    assert.equal(result.isStrictlyAlternating, true)
  })

  it('solves asymmetric cases where naive round-robin fails wrap-around (A:3, B:2, C:1)', () => {
    const result = computeAlternatingSeating(makePlayers({ A: 3, B: 2, C: 1 }))
    assert.equal(result.count, 6)
    assert.equal(result.conflictCount, 0)
    assert.equal(result.isStrictlyAlternating, true)
    assert.notEqual(result.seats[0].teamId, result.seats[5].teamId)
  })

  it('solves odd asymmetric cases with zero perimeter conflicts (A:3, B:2, C:2)', () => {
    const result = computeAlternatingSeating(makePlayers({ A: 3, B: 2, C: 2 }))
    assert.equal(result.count, 7)
    assert.equal(result.conflictCount, 0)
    assert.equal(result.isStrictlyAlternating, true)
    assert.equal(countCircularConflicts(result.seats).conflictCount, 0)
  })

  it('distributes seats symmetrically across opposite sides of a square table', () => {
    assert.deepEqual(distributeSquareSides(2), [1, 0, 1, 0])
    assert.deepEqual(distributeSquareSides(4), [1, 1, 1, 1])
    assert.deepEqual(distributeSquareSides(6), [2, 1, 2, 1])
    assert.deepEqual(distributeSquareSides(8), [2, 2, 2, 2])
    assert.deepEqual(distributeSquareSides(10), [3, 2, 3, 2])
    assert.deepEqual(distributeSquareSides(12), [3, 3, 3, 3])
  })
})

describe('computeAlternatingSeating — mandatory edge cases', () => {
  it('handles imbalanced teams (3 from Team A, 1 from Team B) without hanging and minimizes conflicts', () => {
    const result = computeAlternatingSeating(makePlayers({ A: 3, B: 1 }))
    assert.equal(result.count, 4)
    assert.equal(result.conflictCount, 2)
    assert.equal(result.isStrictlyAlternating, false)
    assert.ok(typeof result.volunteerNote === 'string' && result.volunteerNote.length > 0)
  })

  it('achieves exact mathematical lower bound max(0, 2M - N) across diverse imbalanced distributions', () => {
    const cases = [
      { spec: { A: 3, B: 2 }, expectedMin: 1 },
      { spec: { A: 4, B: 1, C: 1 }, expectedMin: 2 },
      { spec: { A: 5, B: 1, C: 1 }, expectedMin: 3 },
      { spec: { A: 5, B: 3, C: 2 }, expectedMin: 0 },
      { spec: { A: 6, B: 2, C: 2 }, expectedMin: 2 },
    ]
    for (const { spec, expectedMin } of cases) {
      const result = computeAlternatingSeating(makePlayers(spec))
      assert.equal(result.conflictCount, expectedMin, `Failed for ${JSON.stringify(spec)}`)
    }
  })

  it('handles single team only gracefully with volunteer note', () => {
    const result = computeAlternatingSeating(makePlayers({ A: 4 }))
    assert.equal(result.count, 4)
    assert.equal(result.conflictCount, 4)
    assert.equal(result.isStrictlyAlternating, false)
    assert.ok(result.volunteerNote.includes('Only one team'))
  })

  it('guards against 0 players (empty array, null, undefined) with no division-by-zero', () => {
    for (const input of [[], null, undefined]) {
      const result = computeAlternatingSeating(input)
      assert.equal(result.isEmpty, true)
      assert.equal(result.count, 0)
      assert.deepEqual(result.seats, [])
      assert.equal(result.conflictCount, 0)
      assert.equal(result.use2DFallback, false)
      assert.ok(Number.isFinite(result.metrics.tableSize))
      assert.ok(Number.isFinite(result.metrics.cameraDistance))
    }
  })

  it('handles 1 player assigned cleanly on North edge', () => {
    const result = computeAlternatingSeating(makePlayers({ A: 1 }))
    assert.equal(result.isEmpty, false)
    assert.equal(result.isSinglePlayer, true)
    assert.equal(result.count, 1)
    assert.equal(result.conflictCount, 0)
    assert.equal(result.seats[0].side, 'north')
    assert.equal(result.seats[0].x, 0)
    assert.ok(result.seats[0].z < 0)
    assert.equal(result.seats[0].facingY, 0)
  })

  it('scales tableSize and cameraDistance proportionally for larger tables and falls back to 2D for N > 12', () => {
    const m4 = computeTableGeometryMetrics(4)
    const m8 = computeTableGeometryMetrics(8)
    const m10 = computeTableGeometryMetrics(10)
    const m12 = computeTableGeometryMetrics(12)
    const m13 = computeTableGeometryMetrics(13)

    assert.equal(m4.tableSize, BASE_TABLE_SIZE)
    assert.ok(m8.tableSize > m4.tableSize)
    assert.ok(m10.tableSize > m8.tableSize)
    assert.ok(m10.cameraDistance > m8.cameraDistance)
    assert.equal(m12.use2DFallback, false)
    assert.equal(m13.use2DFallback, true)

    const largeTable = computeAlternatingSeating(makePlayers({ A: 5, B: 5, C: 5 }))
    assert.equal(largeTable.count, 15)
    assert.equal(largeTable.count > MAX_3D_SEATS, true)
    assert.equal(largeTable.use2DFallback, true)
    assert.equal(largeTable.conflictCount, 0)
  })

  it('truncates long player names to max 14 chars with ellipsis', () => {
    assert.equal(truncatePlayerName('Ali'), 'Ali')
    assert.equal(truncatePlayerName('FourteenChars!'), 'FourteenChars!')
    const truncated = truncatePlayerName('Alexandria-Elizabeth')
    assert.equal(truncated.length, MAX_NAMEPLATE_CHARS)
    assert.ok(truncated.endsWith('…'))
    assert.equal(truncatePlayerName('   '), 'Player')

    const result = computeAlternatingSeating([
      { id: '1', name: 'Bartholomew-Christopher', teamId: 'A', teamName: 'Red 1', colorIndex: 0 },
    ])
    assert.equal(result.seats[0].displayName.length, MAX_NAMEPLATE_CHARS)
    assert.ok(result.seats[0].displayName.endsWith('…'))
  })

  it('faces every square-table seat perpendicularly inward toward its table edge', () => {
    const result = computeAlternatingSeating(makePlayers({ A: 3, B: 3, C: 4 }))
    for (const seat of result.seats) {
      // Local +Z after rotation.y = facingY is (sin(facingY), cos(facingY))
      // Must point opposite the outward side normal (normalX, normalZ)
      const forwardX = Math.sin(seat.facingY)
      const forwardZ = Math.cos(seat.facingY)
      const dot = forwardX * -seat.normalX + forwardZ * -seat.normalZ
      assert.ok(dot > 0.999, `Seat ${seat.seatIndex} (${seat.side}) not facing inward (dot=${dot})`)
    }
  })

  it('deduplicates duplicate explicit IDs and ignores corrupted duplicate preferredSeatOrder entries', () => {
    const res = computeAlternatingSeating(
      [
        { id: 'p1', name: 'Ali', teamId: 'A', colorIndex: 0 },
        { id: 'p1', name: 'Ali Duplicate', teamId: 'A', colorIndex: 0 },
        { id: 'p2', name: 'Budi', teamId: 'B', colorIndex: 1 },
        { id: 'p3', name: 'Citra', teamId: 'A', colorIndex: 0 },
        { id: 'p4', name: 'Dana', teamId: 'B', colorIndex: 1 },
      ],
      { preferredSeatOrder: ['p1', 'p1', 'p2', 'p3'] },
    )
    assert.equal(res.count, 4)
    assert.equal(new Set(res.seats.map((s) => s.id)).size, 4)
    assert.equal(res.conflictCount, 0)
  })
})

describe('buildTablePlayers', () => {
  it('uses first names and respects recorded score participants when present', () => {
    const teamsById = {
      t1: { id: 't1', name: 'Red 1', colorIndex: 0, members: ['Ali', 'Budi', 'Citra'] },
      t2: { id: 't2', name: 'Blue 2', colorIndex: 3, members: ['Dana', 'Eko'] },
    }
    const players = [
      { id: 'p1', name: 'Ali Tan', teamId: 't1' },
      { id: 'p2', name: 'Budi Lim', teamId: 't1' },
      { id: 'p3', name: 'Citra Ng', teamId: 't1' },
      { id: 'p4', name: 'Dana Koh', teamId: 't2' },
      { id: 'p5', name: 'Eko Ong', teamId: 't2' },
    ]
    const table = { teams: ['t1', 't2'] }

    const allRoster = buildTablePlayers(table, teamsById, players, null, 't1')
    assert.equal(allRoster.length, 5)
    assert.deepEqual(
      allRoster.map((p) => p.name),
      ['Ali', 'Budi', 'Citra', 'Dana', 'Eko'],
    )
    assert.equal(allRoster[0].isMyTeam, true)
    assert.equal(allRoster[3].isMyTeam, false)

    const scoredRoster = buildTablePlayers(
      table,
      teamsById,
      players,
      { participants: { t1: ['p1', 'p3'], t2: ['p4', 'p5'] } },
      't2',
    )
    assert.deepEqual(
      scoredRoster.map((p) => p.name),
      ['Ali', 'Citra', 'Dana', 'Eko'],
    )
  })
})
