import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  TEAM_NAME_MAX_LENGTH,
  defaultTeamName,
  findTeamByCodeOrName,
  formatTeamHeading,
  truncateTeamName,
  validateTeamName,
} from './teamName.js'
import { resolveTeamColor, unoColorTokenFor } from '../components/teamColors.js'
import { buildChampionExhibits } from '../components/hallOfFame/buildExhibits.js'
import { buildTablePlayers } from './seating.js'

const SAMPLE_TEAMS = [
  { id: 't1', number: 1, name: 'Red 1', color: 'red', colorIndex: 0 },
  { id: 't2', number: 2, name: 'The Wild Cards', color: 'yellow', colorIndex: 1 },
  { id: 't3', number: 3, name: 'Green 3', color: 'green', colorIndex: 2 },
  { id: 't4', number: 4, name: 'Blue 4', color: 'blue', colorIndex: 3 },
]

describe('Custom team renaming validation & locked UNO colors', () => {
  it('assigns immutable UNO color tokens cycling red -> yellow -> green -> blue', () => {
    assert.equal(unoColorTokenFor(1), 'red')
    assert.equal(unoColorTokenFor(2), 'yellow')
    assert.equal(unoColorTokenFor(3), 'green')
    assert.equal(unoColorTokenFor(4), 'blue')
    assert.equal(unoColorTokenFor(5), 'red')
    assert.equal(resolveTeamColor({ color: 'yellow', colorIndex: 0 }).token, 'yellow')
    assert.equal(resolveTeamColor({ colorIndex: 2 }).token, 'green')
  })

  it('trims and collapses whitespace and accepts valid 1-24 character custom names', () => {
    const res = validateTeamName('   The   Wild   Cards  ', SAMPLE_TEAMS[0], SAMPLE_TEAMS.slice(0, 1))
    assert.equal(res.ok, true)
    assert.equal(res.name, 'The Wild Cards')
    assert.equal(res.fellBackToDefault, false)
  })

  it('falls back to the team default UNO color name when cleared empty', () => {
    const res = validateTeamName('   ', SAMPLE_TEAMS[1], SAMPLE_TEAMS)
    assert.equal(res.ok, true)
    assert.equal(res.name, 'Yellow 2')
    assert.equal(res.fellBackToDefault, true)
    assert.equal(defaultTeamName(SAMPLE_TEAMS[1]), 'Yellow 2')
  })

  it('rejects names longer than 24 characters', () => {
    const tooLong = 'A'.repeat(TEAM_NAME_MAX_LENGTH + 1)
    const res = validateTeamName(tooLong, SAMPLE_TEAMS[0], SAMPLE_TEAMS)
    assert.equal(res.ok, false)
    assert.ok(res.error.includes('24'))
  })

  it('prevents duplicate team names case-insensitively within the same session', () => {
    const dup = validateTeamName('the wild cards', SAMPLE_TEAMS[0], SAMPLE_TEAMS)
    assert.equal(dup.ok, false)
    assert.ok(dup.error.includes('already used'))

    // Same team updating its own casing is allowed
    const selfRecase = validateTeamName('THE WILD CARDS', SAMPLE_TEAMS[1], SAMPLE_TEAMS)
    assert.equal(selfRecase.ok, true)
    assert.equal(selfRecase.name, 'THE WILD CARDS')
  })

  it('resolves renamed teams by custom name or color/number code in Join flow', () => {
    assert.equal(findTeamByCodeOrName(SAMPLE_TEAMS, 'the wild cards')?.id, 't2')
    assert.equal(findTeamByCodeOrName(SAMPLE_TEAMS, 'Yellow 2')?.id, 't2')
    assert.equal(findTeamByCodeOrName(SAMPLE_TEAMS, '2')?.id, 't2')
    assert.equal(findTeamByCodeOrName(SAMPLE_TEAMS, 'Red 2'), null)
  })

  it('formats headings and truncates long team labels cleanly', () => {
    assert.equal(formatTeamHeading('Yellow 2'), 'Team Yellow 2')
    assert.equal(formatTeamHeading('The Wild Cards'), 'The Wild Cards')
    assert.equal(truncateTeamName('Super Mega Lightning Crew', 14), 'Super Mega Li…')
  })
})

describe('Global propagation with custom team names & locked colors', () => {
  it('propagates custom team name and locked UNO color into 3D table seating', () => {
    const teamsById = {
      t2: { id: 't2', name: 'The Wild Cards', color: 'yellow', colorIndex: 1, members: ['Ali'] },
    }
    const players = [{ id: 'p1', name: 'Ali Tan', teamId: 't2' }]
    const seated = buildTablePlayers({ teams: ['t2'] }, teamsById, players, null, 't2')
    assert.equal(seated.length, 1)
    assert.equal(seated[0].teamId, 't2')
    assert.equal(seated[0].teamName, 'The Wild Cards')
    assert.equal(seated[0].teamHex, '#FFDE00')
  })

  it('matches Hall of Fame exhibits by stable teamId even when custom team name contains "&"', () => {
    const exhibits = buildChampionExhibits([
      {
        id: 'sess1',
        name: 'Friday UNO Night',
        date: { seconds: 1700000000 },
        standings: [
          {
            id: 't2',
            name: 'Wild & Free',
            color: 'yellow',
            colorIndex: 1,
            points: 8,
            finalAward: 3,
            members: ['Ali', 'Budi'],
          },
        ],
        winners: [
          { round: 'Round 1', table: 1, teamIds: ['t2'], team: 'Wild & Free', points: 3 },
          { round: 'Final', table: 1, teamIds: ['t2'], team: 'Wild & Free', points: 3 },
        ],
        participation: [
          { name: 'Ali', teamId: 't2', team: 'Wild & Free', played: 3 },
          { name: 'Budi', teamId: 't2', team: 'Wild & Free', played: 3 },
        ],
      },
    ])

    assert.equal(exhibits.length, 1)
    assert.equal(exhibits[0].teamId, 't2')
    assert.equal(exhibits[0].teamName, 'Wild & Free')
    assert.equal(exhibits[0].colorToken, 'yellow')
    assert.equal(exhibits[0].color.hex, '#FFDE00')
    assert.equal(exhibits[0].firstPlaceFinishes, 2)
    assert.ok(exhibits[0].highlights.some((h) => h.includes('Fair-Play Rotation')))
  })
})
