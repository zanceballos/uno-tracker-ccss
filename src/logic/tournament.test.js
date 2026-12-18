import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { resolveTeamColor, unoColorIndexFor, unoColorTokenFor } from '../components/teamColors.js'
import { buildChampionExhibits } from '../components/hallOfFame/buildExhibits.js'
import { afterRound, nextAfterLeague } from './flow.js'
import { prereqs, previousStatus, ready } from './guard.js'
import { lowestPoints, pickSeat } from './late.js'
import { playCounts, suggestParticipants, summarize } from './participants.js'
import {
  computeTeamStandingsStats,
  finalOrder,
  finalistNote,
  finalistPlan,
  findCut,
  hasUnevenByeGames,
  lastCardsOf,
  nextInLine,
  rankLeague,
  reconcileFinalSeating,
} from './ranking.js'
import { awardPoints, resolveResult } from './scoring.js'
import {
  MAX_3D_SEATS,
  buildTablePlayers,
  computeAlternatingSeating,
  extractNeighborPairs,
} from './seating.js'
import {
  assignTables,
  computeByePriority,
  detectMatchmakingFormat,
  generateRoundPlan,
  tableSizes,
} from './tables.js'
import { defaultTeamName, validateTeamName } from './teamName.js'
import { autoAssign, teamSizes } from './teams.js'

// Deterministic PRNG (Mulberry32) so tests never flake
function makeRng(seed = 123456) {
  let a = seed >>> 0
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

describe('1. Alternating Seating stress & invariants (computeAlternatingSeating)', () => {
  it('never produces undefined seats, NaN coordinates, or hangs across N=0..20 including imbalanced and N>12 fallback', () => {
    const scenarios = [
      [],
      [{ id: 'p1', name: 'Solo', teamId: 't1', teamName: 'Red 1', colorIndex: 0 }],
      // 2 teams x 2 players
      [
        { id: 'a1', name: 'A1', teamId: 'A', teamName: 'Red 1', colorIndex: 0 },
        { id: 'a2', name: 'A2', teamId: 'A', teamName: 'Red 1', colorIndex: 0 },
        { id: 'b1', name: 'B1', teamId: 'B', teamName: 'Yellow 2', colorIndex: 1 },
        { id: 'b2', name: 'B2', teamId: 'B', teamName: 'Yellow 2', colorIndex: 1 },
      ],
      // 3 teams x 2 players (Finals)
      ['A', 'B', 'C'].flatMap((tid, ci) => [1, 2].map((i) => ({
        id: `${tid}${i}`, name: `${tid}${i}`, teamId: tid, teamName: `Team ${tid}`, colorIndex: ci,
      }))),
      // Imbalanced 4 vs 1
      [
        ...Array.from({ length: 4 }, (_, i) => ({ id: `a${i}`, name: `A${i}`, teamId: 'A', colorIndex: 0 })),
        { id: 'b0', name: 'B0', teamId: 'B', colorIndex: 1 },
      ],
      // N = 13..18 (> 12 fallback)
      ...([13, 15, 18].map((n) =>
        Array.from({ length: n }, (_, i) => ({
          id: `p${i}`,
          name: `Player ${i}`,
          teamId: `t${i % 3}`,
          teamName: `Team ${i % 3}`,
          colorIndex: i % 3,
        })),
      )),
    ]

    for (const players of scenarios) {
      const res = computeAlternatingSeating(players)
      assert.equal(res.seats.length, players.length)
      assert.equal(res.use2DFallback, players.length > MAX_3D_SEATS)
      for (const seat of res.seats) {
        assert.ok(seat != null, 'Seat must never be undefined')
        assert.ok(typeof seat.id === 'string' && seat.id.length > 0)
        assert.ok(Number.isFinite(seat.x) && Number.isFinite(seat.z))
        assert.ok(Number.isFinite(seat.facingY))
        assert.ok(['north', 'east', 'south', 'west'].includes(seat.side))
      }
    }
  })
})

describe('2. Matchmaking, 3-Team Rotation, Split-Squad (>=4) & Round-Robin + Bye (<4)', () => {
  it('computes valid table sizes without empty tables or exceeding 3 tables / 3 teams per table', () => {
    assert.deepEqual(tableSizes(0), [])
    assert.deepEqual(tableSizes(1), [1])
    assert.deepEqual(tableSizes(2), [2])
    assert.deepEqual(tableSizes(3), [3])
    assert.deepEqual(tableSizes(4), [2, 2])
    assert.deepEqual(tableSizes(5), [3, 2])
    assert.deepEqual(tableSizes(6), [2, 2, 2])
    assert.deepEqual(tableSizes(7), [3, 2, 2])
    assert.deepEqual(tableSizes(8), [3, 3, 2])
    assert.deepEqual(tableSizes(9), [3, 3, 3])
    assert.deepEqual(tableSizes(10), [3, 3, 3])
  })

  it('rotates opponents across 3 rounds with zero repeat pairings for 4 teams and 6 teams', () => {
    for (const teamIds of [['t1', 't2', 't3', 't4'], ['t1', 't2', 't3', 't4', 't5', 't6']]) {
      const rng = makeRng(42)
      const history = []
      for (let r = 0; r < 3; r++) {
        const res = assignTables(teamIds, history, rng)
        assert.equal(res.casual.length, 0)
        assert.equal(res.repeatPairs, 0, `Expected 0 repeat pairs in round ${r + 1} for ${teamIds.length} teams`)
        assert.equal(res.tables.flat().length, teamIds.length)
        history.push(res.tables)
      }
    }
  })

  it('handles 3-team Split-Squad (>= 4 players/team) cleanly so all 4 players rotate in disjoint pairs', () => {
    const teamIds = ['t1', 't2', 't3']
    const players = teamIds.flatMap((tid) =>
      [1, 2, 3, 4].map((i) => ({ id: `${tid}_p${i}`, name: `${tid}P${i}`, teamId: tid })),
    )
    const rng = makeRng(7)

    // Round 1 table assignment seats all 3 teams together
    const r1Tables = assignTables(teamIds, [], rng)
    assert.deepEqual(r1Tables.tables.map((t) => t.length), [3])

    // Round 1 squad pick (2 per team)
    const r1Part = suggestParticipants(players, teamIds, [], 2, rng)
    for (const tid of teamIds) assert.equal(r1Part[tid].length, 2)

    // Round 2 squad pick MUST select the other 2 players on every 4-player team (zero overlap!)
    const r2Part = suggestParticipants(players, teamIds, [r1Part], 2, rng)
    for (const tid of teamIds) {
      assert.equal(r2Part[tid].length, 2)
      const overlap = r2Part[tid].filter((id) => r1Part[tid].includes(id))
      assert.deepEqual(overlap, [], `Split-squad team ${tid} should rotate to fresh 2 players in Round 2`)
    }

    const counts = playCounts([r1Part, r2Part])
    for (const p of players) assert.equal(counts[p.id], 1)
  })

  it('handles 3-team Round-Robin + Bye (< 4 players/team) fairly across 3 rounds', () => {
    const teamIds = ['t1', 't2', 't3']
    const players = teamIds.flatMap((tid) =>
      [1, 2, 3].map((i) => ({ id: `${tid}_p${i}`, name: `${tid}P${i}`, teamId: tid })),
    )
    const rng = makeRng(99)
    const history = []

    for (let r = 0; r < 3; r++) {
      const part = suggestParticipants(players, teamIds, history, 2, rng)
      for (const tid of teamIds) assert.equal(part[tid].length, 2)
      history.push(part)
    }

    const counts = playCounts(history)
    for (const p of players) {
      assert.equal(counts[p.id], 2, `Player ${p.id} in 3-player team should play exactly 2 of 3 rounds (1 Bye)`)
    }
  })

  it('enforces cumulative Bye fairness across 3 rounds when > 9 teams compete (zero double-Byes)', () => {
    const teamIds = Array.from({ length: 10 }, (_, i) => `t${i + 1}`)
    const rng = makeRng(2026)
    const history = []
    const byeCounts = Object.fromEntries(teamIds.map((id) => [id, 0]))

    for (let r = 0; r < 3; r++) {
      const priority = computeByePriority(teamIds, history)
      const res = assignTables(teamIds, history, rng, priority)
      assert.equal(res.tables.flat().length, 9)
      assert.equal(res.casual.length, 1)
      assert.ok(res.warning)
      for (const id of res.casual) byeCounts[id] += 1
      history.push(res.tables)
    }

    const maxByes = Math.max(...Object.values(byeCounts))
    assert.equal(maxByes, 1, `No team should receive more than 1 Bye across 3 rounds: ${JSON.stringify(byeCounts)}`)
    assert.equal(Object.values(byeCounts).reduce((a, b) => a + b, 0), 3)
  })

  it('autoAssign splits mixed-mode rosters into teams of 3-4 players cleanly', () => {
    assert.deepEqual(teamSizes(0), [])
    assert.deepEqual(teamSizes(5), [3, 2])
    assert.deepEqual(teamSizes(9), [3, 3, 3])
    assert.deepEqual(teamSizes(10), [4, 3, 3])
    assert.deepEqual(teamSizes(11), [4, 4, 3])

    const ids = Array.from({ length: 10 }, (_, i) => `p${i + 1}`)
    const res = autoAssign(ids, ['t1', 't2'], makeRng(5))
    assert.equal(res.groups.length, 3)
    assert.equal(res.needTeams, 1)
    assert.equal(res.groups.flat().length, 10)
  })
})

describe('3. Scoring, Standings & Deterministic Tiebreakers', () => {
  it('awards 3/2/1 when a team goes out and 2/2/1 when time expires with a cards tie', () => {
    const wentOut = resolveResult([
      { id: 't1', cards: 0 },
      { id: 't2', cards: 4 },
      { id: 't3', cards: 9 },
    ], 't1')
    assert.equal(wentOut.ok, true)
    assert.deepEqual(wentOut.award, { t1: 3, t2: 2, t3: 1 })
    assert.equal(wentOut.winnerId, 't1')

    const timeExpiredTie = resolveResult([
      { id: 't1', cards: 5 },
      { id: 't2', cards: 5 },
      { id: 't3', cards: 11 },
    ], null)
    assert.equal(timeExpiredTie.ok, true)
    assert.deepEqual(timeExpiredTie.award, { t1: 2, t2: 2, t3: 1 })
    assert.equal(timeExpiredTie.winnerId, null)
    assert.deepEqual(timeExpiredTie.leaders, ['t1', 't2'])

    // Rejects invalid card counts and duplicate zeros
    assert.equal(resolveResult([{ id: 't1', cards: -1 }, { id: 't2', cards: 3 }]).ok, false)
    assert.equal(resolveResult([{ id: 't1', cards: 0 }, { id: 't2', cards: 0 }]).ok, false)
    assert.deepEqual(awardPoints([{ id: 'a', cards: 0 }, { id: 'b', cards: 2 }], 'a'), { a: 3, b: 2 })
  })

  it('tracks points, 1st-place counts, last-round card tiebreaks, play-offs, and deterministic order', () => {
    const teamsA = [
      { id: 't4', number: 4, name: 'Blue 4', points: 4, members: ['D1', 'D2'] },
      { id: 't2', number: 2, name: 'Yellow 2', points: 4, members: ['B1', 'B2'] },
      { id: 't1', number: 1, name: 'Red 1', points: 6, members: ['A1', 'A2'] },
      { id: 't3', number: 3, name: 'Green 3', points: 5, members: ['C1', 'C2'] },
    ]
    const teamsReversed = [...teamsA].reverse()
    const session = { id: 's1', rounds: 2, status: 'round2' }
    const scores = {
      '1_0': { award: { t1: 3, t2: 2, t3: 2 }, cards: { t1: 0, t2: 4, t3: 4 } },
      '1_1': { award: { t4: 3 }, cards: { t4: 0 } },
      '2_0': { award: { t1: 3, t2: 2 }, cards: { t1: 0, t2: 3 } },
      '2_1': { award: { t3: 3, t4: 1 }, cards: { t3: 0, t4: 8 } },
    }

    // Stats verify rounds played & 1st-place (3-pt) counts
    const stats = computeTeamStandingsStats(teamsA, scores)
    assert.equal(stats.t1.wins, 2)
    assert.equal(stats.t1.played, 2)
    assert.equal(stats.t3.wins, 1)
    assert.equal(stats.t2.wins, 0)

    // Tiebreak on points=4: t2 (3 cards) beats t4 (8 cards)
    const plan = finalistPlan(session, teamsA, scores, 3)
    assert.equal(plan.state, 'clear')
    assert.deepEqual(plan.finalists.map((t) => t.id), ['t1', 't3', 't2'])
    assert.ok(finalistNote(session, teamsA, scores, 3)?.some((l) => l.includes('goes to the final')))

    // Exact tie on points + cards triggers Play-Off, and ordering is deterministic regardless of input order
    const tiedScores = {
      ...scores,
      '2_1': { award: { t3: 3, t4: 1 }, cards: { t3: 0, t4: 3 } },
    }
    const ranked1 = rankLeague(teamsA, { t1: 0, t2: 3, t3: 0, t4: 3 })
    const ranked2 = rankLeague(teamsReversed, { t1: 0, t2: 3, t3: 0, t4: 3 })
    assert.deepEqual(ranked1.map((t) => t.id), ranked2.map((t) => t.id))
    assert.equal(findCut(ranked1, 3).tie?.teams.length, 2)

    const needsPO = finalistPlan(session, teamsA, tiedScores, 3)
    assert.equal(needsPO.state, 'needsPlayoff')
    assert.equal(nextAfterLeague(session, teamsA, tiedScores), 'playoff')

    // Play-off resolves the 3rd finalist spot
    const resolvedScores = {
      ...tiedScores,
      playoff_0: { award: { t4: 3, t2: 2 }, cards: { t4: 0, t2: 6 } },
    }
    const resolved = finalistPlan(session, teamsA, resolvedScores, 3)
    assert.equal(resolved.state, 'resolved')
    assert.deepEqual(resolved.finalists.map((t) => t.id), ['t1', 't3', 't4'])
    assert.equal(nextAfterLeague(session, teamsA, resolvedScores), 'final')
  })
})

describe('4. Mid-Game Mutations & Full End-to-End Lifecycle Dry Run', () => {
  it('auto-promotes next qualified team into Grand Final on withdrawal and preserves team.id & locked UNO color on rename', () => {
    const teams = [
      { id: 't1', number: 1, name: 'The Wild Cards', color: 'red', colorIndex: 0, points: 6, members: ['Ali', 'Budi'] },
      { id: 't2', number: 2, name: 'Yellow 2', color: 'yellow', colorIndex: 1, points: 5, members: ['Citra', 'Dana'] },
      { id: 't3', number: 3, name: 'Green 3', color: 'green', colorIndex: 2, points: 4, members: ['Eko', 'Fina'] },
      { id: 't4', number: 4, name: 'Blue Lightning', color: 'blue', colorIndex: 3, points: 3, members: ['Gina', 'Hadi'] },
    ]
    const scores = {
      '2_0': { award: { t1: 3, t2: 2 }, cards: { t1: 0, t2: 3 } },
      '2_1': { award: { t3: 3, t4: 2 }, cards: { t3: 0, t4: 4 } },
    }
    const session = {
      id: 'sess-e2e',
      name: 'CCSS Youth UNO Night',
      status: 'final',
      rounds: 2,
      seating: { final: [{ teams: ['t1', 't2', 't3'] }] },
    }

    // 1. Mid-final withdrawal of t2 (all members removed) -> auto-promotes t4 (Blue Lightning)
    const afterWithdrawal = teams.map((t) => (t.id === 't2' ? { ...t, members: [] } : t))
    const rec = reconcileFinalSeating(session, afterWithdrawal, scores)
    assert.equal(rec.changed, true)
    assert.deepEqual(rec.removed, ['t2'])
    assert.deepEqual(rec.promoted.map((t) => t.id), ['t4'])
    assert.deepEqual(rec.tables, [{ teams: ['t1', 't4', 't3'] }])

    // Once Final is already scored, reconcileFinalSeating must NOT mutate finalized seating
    const afterScored = reconcileFinalSeating(session, afterWithdrawal, { ...scores, final_0: { award: { t1: 3, t4: 2, t3: 1 } } })
    assert.equal(afterScored.changed, false)

    // 2. Custom team rename preserves team.id and locked UNO color token/index everywhere
    const renameCheck = validateTeamName('Dragon Draw +4', teams[3], afterWithdrawal)
    assert.equal(renameCheck.ok, true)
    const renamedTeam = { ...teams[3], name: renameCheck.name }
    assert.equal(renamedTeam.id, 't4')
    assert.equal(renamedTeam.color, 'blue')
    assert.equal(resolveTeamColor(renamedTeam).hex, '#1D4ED8')

    // Verify nextInLine helper independently
    assert.equal(nextInLine(session, afterWithdrawal, scores, new Set(['t1', 't3']))?.id, 't4')
  })

  it('simulates full tournament lifecycle: Create -> Register -> R1 -> Mid-game edit -> R2 & R3 -> Final -> Podium -> 3D Hall of Fame', () => {
    const rng = makeRng(20261217)
    // 1. Create Session (4 teams with locked UNO colors)
    const teams = [1, 2, 3, 4].map((n) => ({
      id: `t${n}`,
      number: n,
      color: unoColorTokenFor(n),
      colorIndex: unoColorIndexFor(n),
      name: defaultTeamName({ number: n, color: unoColorTokenFor(n), colorIndex: unoColorIndexFor(n) }),
      points: 0,
      members: [],
    }))
    const players = [
      { id: 'p1', name: 'Alex Tan', teamId: 't1' },
      { id: 'p2', name: 'Bella Lim', teamId: 't1' },
      { id: 'p3', name: 'Chloe Ng', teamId: 't2' },
      { id: 'p4', name: 'Dan Koh', teamId: 't2' },
      { id: 'p5', name: 'Eli Ong', teamId: 't3' },
      { id: 'p6', name: 'Faye Goh', teamId: 't3' },
      { id: 'p7', name: 'Gavin Teo', teamId: 't4' },
      { id: 'p8', name: 'Hana Yeo', teamId: 't4' },
    ]
    const syncMembers = () => {
      for (const t of teams) t.members = players.filter((p) => p.teamId === t.id).map((p) => p.name.split(' ')[0])
    }
    syncMembers()

    // Rename Team 2 custom name
    const rn = validateTeamName('Reverse Rebels', teams[1], teams)
    assert.equal(rn.ok, true)
    teams[1].name = rn.name
    assert.equal(teams[1].color, 'yellow')

    const session = { id: 'live1', name: 'Community Finals', status: 'upcoming', rounds: 2, seating: {} }
    assert.equal(ready(prereqs({ status: 'upcoming', left: null, teams, players, tables: [], scores: {}, round: null })), true)

    // Registration -> Closed -> Round 1
    session.status = 'registration'
    assert.equal(ready(prereqs({ status: 'registration', left: null, teams, players, tables: [], scores: {}, round: null })), true)
    session.status = 'closed'
    assert.equal(ready(prereqs({ status: 'closed', left: null, teams, players, tables: [], scores: {}, round: null })), true)

    // Round 1 seating + 3D table seating verification + scoring
    const r1 = assignTables(teams.map((t) => t.id), [], rng)
    session.status = 'round1'
    session.seating['1'] = r1.tables.map((t) => ({ teams: t }))
    const teamsById = Object.fromEntries(teams.map((t) => [t.id, t]))
    for (const tbl of session.seating['1']) {
      const tp = buildTablePlayers(tbl, teamsById, players)
      const seatLayout = computeAlternatingSeating(tp)
      assert.equal(seatLayout.conflictCount, 0)
      assert.equal(seatLayout.count, 4)
    }

    const scores = {}
    const scoreRound = (rKey, tableList, winnerIndices) => {
      tableList.forEach((tbl, i) => {
        const wId = tbl.teams[winnerIndices[i]]
        const entries = tbl.teams.map((tid) => ({ id: tid, cards: tid === wId ? 0 : 4 }))
        const res = resolveResult(entries, wId)
        assert.equal(res.ok, true)
        const participants = suggestParticipants(players, tbl.teams, Object.values(scores).map((s) => s.participants), 2, rng)
        scores[`${rKey}_${i}`] = {
          award: res.award,
          winnerId: res.winnerId,
          leaders: res.leaders,
          wentOut: !!res.outId,
          cards: Object.fromEntries(res.entries.map((e) => [e.id, e.cards])),
          participants,
        }
        for (const [tid, delta] of Object.entries(res.award)) {
          if (/^\d+$/.test(rKey)) teamsById[tid].points += delta
          else if (rKey === 'final') {
            teamsById[tid].finalAward = delta
            teamsById[tid].finalCards = scores[`${rKey}_${i}`].cards[tid]
          }
        }
      })
    }

    scoreRound('1', session.seating['1'], [0, 0])
    assert.equal(ready(prereqs({ status: 'round1', left: 0, teams, players, tables: session.seating['1'], scores, round: '1' })), true)
    assert.equal(previousStatus('round1', session, scores), null) // locked once scored

    // Mid-game mutation: add walk-in level with lowestPoints & remove 1 player from t4
    assert.equal(lowestPoints(teams), 2)
    assert.ok(pickSeat(session.seating['1'], [true, true]) != null)
    const removedIdx = players.findIndex((p) => p.id === 'p8')
    players.splice(removedIdx, 1)
    syncMembers()

    // Round 2 & Extra Round 3
    const next2 = afterRound(session, 1)
    assert.equal(next2.yes.status, 'round2')
    const r2 = assignTables(teams.map((t) => t.id), [r1.tables], rng)
    session.status = 'round2'
    session.seating['2'] = r2.tables.map((t) => ({ teams: t }))
    scoreRound('2', session.seating['2'], [0, 1])

    const next3 = afterRound(session, 2)
    assert.equal(next3.yes.status, 'round3')
    session.rounds = 3
    const r3 = assignTables(teams.map((t) => t.id), [r1.tables, r2.tables], rng)
    session.status = 'round3'
    session.seating['3'] = r3.tables.map((t) => ({ teams: t }))
    scoreRound('3', session.seating['3'], [0, 0])

    // Advance to Grand Final (handle playoff if exact tie)
    let plan = finalistPlan(session, teams, scores)
    if (plan.state === 'needsPlayoff') {
      session.status = 'playoff'
      session.seating.playoff = [{ teams: plan.tie.teams.map((t) => t.id) }]
      scoreRound('playoff', session.seating.playoff, [0])
      plan = finalistPlan(session, teams, scores)
    }
    assert.ok(plan.state === 'clear' || plan.state === 'resolved')
    assert.equal(plan.finalists.length, 3)

    session.status = 'final'
    session.seating.final = [{ teams: plan.finalists.map((t) => t.id) }]
    scoreRound('final', session.seating.final, [0])

    // Finish -> Champion Podium -> 3D Hall of Fame exhibit
    session.status = 'done'
    const podium = finalOrder(teams.filter((t) => t.members.length))
    assert.equal(podium[0].id, session.seating.final[0].teams[0])
    const { winners, participation } = summarize(scores, teams, players)
    assert.ok(winners.length >= 7)

    const pastDoc = {
      id: session.id,
      name: session.name,
      date: { seconds: 1797500000 },
      standings: podium.map((t) => ({
        id: t.id,
        number: t.number,
        name: t.name,
        points: t.points,
        finalAward: t.finalAward ?? null,
        color: t.color,
        colorIndex: t.colorIndex,
        members: t.members,
      })),
      players: players.map((p) => ({ name: p.name.split(' ')[0], points: teamsById[p.teamId].points + (teamsById[p.teamId].finalAward ?? 0) })),
      winners: winners.map((w) => ({ round: w.round, table: w.table, teamIds: w.teamIds, team: w.team, members: w.members, points: w.points })),
      participation: participation.map((p) => ({ name: p.name.split(' ')[0], teamId: p.teamId, team: p.team, played: p.rounds.length })),
    }

    const exhibits = buildChampionExhibits([pastDoc])
    assert.equal(exhibits.length, 1)
    assert.equal(exhibits[0].teamId, podium[0].id)
    assert.equal(exhibits[0].teamName, podium[0].name)
    assert.equal(exhibits[0].colorToken, podium[0].color)
    assert.ok(exhibits[0].totalPoints > 0)
  })
})

describe('5. Smart 3-Team Matchmaking Engine, Anti-Repeat Seats, Fair Bye Standings & Dropouts', () => {
  const makeThreeTeams = (counts) => {
    const teams = ['t1', 't2', 't3'].map((id, idx) => ({
      id,
      number: idx + 1,
      name: `Team ${idx + 1}`,
      color: unoColorTokenFor(idx + 1),
      colorIndex: unoColorIndexFor(idx + 1),
      points: 0,
      members: [],
    }))
    const players = []
    teams.forEach((t, ti) => {
      for (let i = 1; i <= counts[ti]; i++) {
        const name = `${String.fromCharCode(65 + ti)}${i}`
        players.push({ id: `${t.id}_p${i}`, name, teamId: t.id })
        t.members.push(name)
      }
    })
    return { teams, players, teamsById: Object.fromEntries(teams.map((t) => [t.id, t])) }
  }

  it('auto-detects Split-Squad (>=4/team), Round-Robin + Bye (<4/team), and honors volunteer overrides', () => {
    const full = makeThreeTeams([4, 4, 4])
    const small = makeThreeTeams([3, 3, 3])
    const mixed = makeThreeTeams([4, 4, 3])

    assert.equal(detectMatchmakingFormat({ teams: full.teams, players: full.players }).format, 'split-squad')
    assert.equal(detectMatchmakingFormat({ teams: small.teams, players: small.players }).format, 'round-robin-bye')
    assert.equal(detectMatchmakingFormat({ teams: mixed.teams, players: mixed.players }).format, 'round-robin-bye')

    // Volunteer overrides
    assert.equal(detectMatchmakingFormat({ teams: full.teams, players: full.players, preferredMode: 'round-robin-bye' }).format, 'round-robin-bye')
    assert.equal(detectMatchmakingFormat({ teams: full.teams, players: full.players, preferredMode: 'three-way' }).format, 'three-way')

    // Split-squad override gracefully falls back with volunteer note if < 4 players/team
    const fallback = detectMatchmakingFormat({ teams: mixed.teams, players: mixed.players, preferredMode: 'split-squad' })
    assert.equal(fallback.format, 'round-robin-bye')
    assert.ok(fallback.fallbackNote)
  })

  it('Split-Squad generates 3 parallel 2-team tables, zero byes, zero consecutive repeat opposing squads across R1-R3, and valid 3D seating', () => {
    const { teams, players, teamsById } = makeThreeTeams([4, 4, 4])
    const seatingHistory = {}
    const roundMetaHistory = {}
    const playerOppSquadsByRound = Object.fromEntries(players.map((p) => [p.id, []]))

    for (let r = 1; r <= 3; r++) {
      const plan = generateRoundPlan({
        roundNumber: r,
        teams,
        players,
        seatingHistory,
        roundMetaHistory,
        preferredMode: 'auto',
        rng: makeRng(r * 17),
      })
      assert.equal(plan.format, 'split-squad')
      assert.equal(plan.tables.length, 3)
      assert.deepEqual(plan.byeTeamIds, [])
      assert.deepEqual(
        plan.tables.map((t) => t.teams),
        [['t1', 't2'], ['t2', 't3'], ['t3', 't1']],
      )

      const seenPlayersThisRound = new Set()
      for (const tbl of plan.tables) {
        const tp = buildTablePlayers(tbl, teamsById, players)
        assert.equal(tp.length, 4, `Each Split-Squad table must have 4 players (2 per team)`)
        const layout = computeAlternatingSeating(tp, { preferredSeatOrder: tbl.seatOrder })
        assert.equal(layout.count, 4)
        assert.equal(layout.conflictCount, 0)
        assert.equal(layout.isStrictlyAlternating, true)

        // Track every player's opposing squad signature for this round
        const [tA, tB] = tbl.teams
        const sqA = [...tbl.squads[tA]].sort().join('+')
        const sqB = [...tbl.squads[tB]].sort().join('+')
        for (const pid of tbl.squads[tA]) {
          assert.equal(seenPlayersThisRound.has(pid), false, `Player ${pid} double-booked in Round ${r}`)
          seenPlayersThisRound.add(pid)
          playerOppSquadsByRound[pid].push(`${tB}:${sqB}`)
        }
        for (const pid of tbl.squads[tB]) {
          assert.equal(seenPlayersThisRound.has(pid), false, `Player ${pid} double-booked in Round ${r}`)
          seenPlayersThisRound.add(pid)
          playerOppSquadsByRound[pid].push(`${tA}:${sqA}`)
        }
      }

      // Every single player plays every round (zero byes!)
      assert.equal(seenPlayersThisRound.size, 12)
      seatingHistory[String(r)] = plan.tables
      roundMetaHistory[String(r)] = { format: plan.format, byeTeamIds: plan.byeTeamIds }
    }

    // Verify ZERO players face the same opposing squad across consecutive rounds (or any round 1..3!)
    for (const [pid, oppSquads] of Object.entries(playerOppSquadsByRound)) {
      assert.equal(oppSquads.length, 3)
      assert.notEqual(oppSquads[0], oppSquads[1], `Player ${pid} repeated opposing squad in R1->R2`)
      assert.notEqual(oppSquads[1], oppSquads[2], `Player ${pid} repeated opposing squad in R2->R3`)
      assert.equal(new Set(oppSquads).size, 3, `Player ${pid} should face 3 distinct opposing squads across R1-R3`)
    }

    // Verify lastCardsOf sums a team's cards across both Split-Squad tables in the last round
    const splitScores = {
      '2_0': { cards: { t1: 0, t2: 5 }, award: { t1: 3, t2: 2 } },
      '2_1': { cards: { t2: 0, t3: 4 }, award: { t2: 3, t3: 2 } },
      '2_2': { cards: { t3: 2, t1: 3 }, award: { t3: 2, t1: 1 } },
    }
    assert.deepEqual(lastCardsOf({ rounds: 2 }, splitScores), { t1: 3, t2: 5, t3: 6 })
  })

  it('Round-Robin + Bye rotates A vs B, B vs C, C vs A with Cheering Squad and fair Bye standings', () => {
    const { teams, players, teamsById } = makeThreeTeams([3, 3, 2])
    const seatingHistory = {}
    const roundMetaHistory = {}
    const matchups = []
    const byes = []

    for (let r = 1; r <= 3; r++) {
      const plan = generateRoundPlan({
        roundNumber: r,
        teams,
        players,
        seatingHistory,
        roundMetaHistory,
        preferredMode: 'auto',
      })
      assert.equal(plan.format, 'round-robin-bye')
      assert.equal(plan.recommendedRounds, 3)
      assert.equal(plan.tables.length, 1)
      assert.equal(plan.byeTeamIds.length, 1)

      matchups.push(plan.tables[0].teams.join('v'))
      byes.push(plan.byeTeamIds[0])

      // Verify clean 3D seating on each head-to-head table
      const tp = buildTablePlayers(plan.tables[0], teamsById, players)
      const layout = computeAlternatingSeating(tp, { preferredSeatOrder: plan.tables[0].seatOrder })
      assert.equal(layout.count, tp.length)
      assert.ok(layout.seats.every((s) => s && Number.isFinite(s.x) && Number.isFinite(s.z)))

      seatingHistory[String(r)] = plan.tables
      roundMetaHistory[String(r)] = { format: plan.format, byeTeamIds: plan.byeTeamIds }
    }

    assert.deepEqual(matchups, ['t1vt2', 't2vt3', 't3vt1'])
    assert.deepEqual(byes, ['t3', 't1', 't2'])

    // Fair Standings test during uneven mid-tournament Bye (after Round 2: t2 played 2 games [4 pts = 2.00 ppg], t1 played 1 game [3 pts = 3.00 ppg], t3 played 1 game [1 pt = 1.00 ppg])
    const midSession = { id: 'rr1', rounds: 2, status: 'round2', roundMeta: { 1: roundMetaHistory['1'], 2: roundMetaHistory['2'] } }
    const midTeams = [
      { ...teams[0], points: 3 },
      { ...teams[1], points: 4 },
      { ...teams[2], points: 1 },
    ]
    const midScores = {
      '1_0': { award: { t1: 3, t2: 2 }, cards: { t1: 0, t2: 4 } },
      '2_0': { award: { t2: 2, t3: 1 }, cards: { t2: 2, t3: 7 } },
    }
    assert.equal(hasUnevenByeGames(midTeams, midSession, midScores), true)
    const midStats = computeTeamStandingsStats(midTeams, midScores, midSession)
    const midRanked = rankLeague(midTeams, lastCardsOf(midSession, midScores), { stats: midStats, useAverage: true })
    assert.deepEqual(midRanked.map((t) => t.id), ['t1', 't2', 't3'])

    // After Round 3 completes, all 3 teams have played 2 games (1 Bye each) -> uneven flag turns false & totals govern cleanly
    const fullSession = { id: 'rr1', rounds: 3, status: 'round3', roundMeta: roundMetaHistory }
    const fullScores = { ...midScores, '3_0': { award: { t3: 3, t1: 2 }, cards: { t3: 0, t1: 5 } } }
    const fullTeams = [
      { ...teams[0], points: 5 },
      { ...teams[1], points: 4 },
      { ...teams[2], points: 4 },
    ]
    assert.equal(hasUnevenByeGames(fullTeams, fullSession, fullScores), false)
    const finalStats = computeTeamStandingsStats(fullTeams, fullScores, fullSession)
    assert.deepEqual(
      fullTeams.map((t) => finalStats[t.id].played),
      [2, 2, 2],
    )
    assert.deepEqual(
      fullTeams.map((t) => finalStats[t.id].byes),
      [1, 1, 1],
    )
  })

  it('rotates alternating seat order to avoid back-to-back repeated neighbors in 3-way fallback tables', () => {
    const { teams, players, teamsById } = makeThreeTeams([2, 2, 2])
    const seatingHistory = {}

    const r1 = generateRoundPlan({ roundNumber: 1, teams, players, seatingHistory, preferredMode: 'three-way' })
    seatingHistory['1'] = r1.tables
    const r2 = generateRoundPlan({ roundNumber: 2, teams, players, seatingHistory, preferredMode: 'three-way' })

    const r1Pairs = new Set(extractNeighborPairs(r1.tables[0].seatOrder))
    const r2Pairs = extractNeighborPairs(r2.tables[0].seatOrder)
    const repeated = r2Pairs.filter((p) => r1Pairs.has(p)).length

    // Both rounds stay strictly alternating (0 same-team conflicts) while changing seat neighbors!
    const r2Layout = computeAlternatingSeating(buildTablePlayers(r2.tables[0], teamsById, players), {
      preferredSeatOrder: r2.tables[0].seatOrder,
    })
    assert.equal(r2Layout.conflictCount, 0)
    assert.ok(repeated < r2Pairs.length, `Expected R2 seat order to rotate away from R1 neighbors (repeated=${repeated}/${r2Pairs.length})`)
    assert.notDeepEqual(r1.tables[0].seatOrder, r2.tables[0].seatOrder)
  })

  it('handles mid-game player dropout cleanly by adapting upcoming rounds without corrupting completed round results', () => {
    const { teams, players } = makeThreeTeams([4, 4, 4])
    const seatingHistory = {}
    const roundMetaHistory = {}

    // Round 1 runs as Split-Squad (3 tables) and is completed/scored
    const r1 = generateRoundPlan({ roundNumber: 1, teams, players, seatingHistory, roundMetaHistory })
    assert.equal(r1.format, 'split-squad')
    seatingHistory['1'] = r1.tables
    roundMetaHistory['1'] = { format: r1.format, byeTeamIds: r1.byeTeamIds }
    const r1Snapshot = JSON.stringify(seatingHistory['1'])

    // Mid-tournament dropout: 1 player withdraws from Team 1 (now 3 players < 4)
    const remainingPlayers = players.filter((p) => p.id !== 't1_p4')
    const updatedTeams = teams.map((t) =>
      t.id === 't1' ? { ...t, members: t.members.slice(0, 3) } : t,
    )

    // Round 2 regenerates cleanly as Round-Robin + Bye while Round 1 history stays untouched!
    const r2 = generateRoundPlan({
      roundNumber: 2,
      teams: updatedTeams,
      players: remainingPlayers,
      seatingHistory,
      roundMetaHistory,
    })
    assert.equal(r2.format, 'round-robin-bye')
    assert.equal(r2.tables.length, 1)
    assert.equal(r2.byeTeamIds.length, 1)
    assert.equal(JSON.stringify(seatingHistory['1']), r1Snapshot)
    assert.ok(!r2.tables[0].seatOrder.includes('t1_p4'))
  })
})
