import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { computePlayerStats } from './playerStats.js'

describe('computePlayerStats', () => {
  it('aggregates live session participation, wins, rank, and all-time past session stats', () => {
    const teamsById = {
      t1: { id: 't1', name: 'Red 1', points: 5, members: ['Ali', 'Budi'] },
      t2: { id: 't2', name: 'Blue 2', points: 3, members: ['Citra', 'Dana'] },
    }
    const scores = {
      '1_0': {
        winnerId: 't1',
        leaders: ['t1'],
        wentOut: true,
        award: { t1: 3, t2: 1 },
        cards: { t1: 0, t2: 5 },
        participants: { t1: ['p1', 'p2'], t2: ['p3', 'p4'] },
      },
      '2_0': {
        winnerId: 't2',
        leaders: ['t2'],
        wentOut: false,
        award: { t1: 2, t2: 2 },
        cards: { t1: 3, t2: 2 },
        participants: { t1: ['p1'], t2: ['p3'] },
      },
    }
    const past = [
      {
        id: 'old1',
        players: [{ name: 'Ali', points: 8 }],
        participation: [{ name: 'Ali', team: 'Red 1', played: 3 }],
        standings: [{ name: 'Red 1', points: 8, members: ['Ali', 'Kai'] }],
      },
      {
        id: 'old2',
        players: [{ name: 'ali', points: 4 }],
        participation: [{ name: 'Ali', team: 'Green 3', played: 2 }],
        standings: [{ name: 'Blue 2', points: 9, members: ['Dana'] }],
      },
    ]

    const stats = computePlayerStats(
      {
        id: 'p1',
        name: 'Ali',
        displayName: 'Ali',
        teamId: 't1',
        teamName: 'Red 1',
        teamHex: '#ED1C24',
        teamInk: '#FFFFFF',
        isMyTeam: true,
        side: 'north',
      },
      { session: { rounds: 2 }, teamsById, scores, past },
    )

    assert.equal(stats.roundsPlayedThisSession, 2)
    assert.equal(stats.playerWins, 1)
    assert.equal(stats.playerWentOut, 1)
    assert.equal(stats.teamPoints, 5)
    assert.equal(stats.teamRank, 1)
    assert.equal(stats.totalActiveTeams, 2)
    assert.equal(stats.bestCards, 0)
    assert.deepEqual(stats.teammates, ['Budi'])
    assert.equal(stats.hasPastHistory, true)
    assert.equal(stats.pastSessionsCount, 2)
    assert.equal(stats.pastRoundsPlayed, 5)
    assert.equal(stats.totalCareerRounds, 7)
    assert.equal(stats.pastPoints, 12)
    assert.equal(stats.totalCareerPoints, 17)
    assert.equal(stats.pastChampionships, 1)
  })

  it('handles players with zero scored rounds and no past history cleanly', () => {
    const stats = computePlayerStats(
      {
        id: 'p9',
        name: 'NewKid',
        displayName: 'NewKid',
        teamId: 't1',
        teamName: 'Red 1',
        teamHex: '#ED1C24',
        teamInk: '#FFFFFF',
        isMyTeam: false,
        side: 'west',
      },
      {
        session: { rounds: 2 },
        teamsById: { t1: { id: 't1', name: 'Red 1', points: 0, members: ['NewKid'] } },
        scores: {},
        past: [],
      },
    )

    assert.equal(stats.roundsPlayedThisSession, 0)
    assert.equal(stats.teamGamesScored, 0)
    assert.equal(stats.hasPastHistory, false)
    assert.equal(stats.totalCareerRounds, 0)
    assert.equal(stats.bestCards, null)
  })
})
