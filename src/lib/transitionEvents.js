/**
 * Stage & Round Transition Alert ("Broadcast Stinger") Event Schema & Factories.
 *
 * Every tournament milestone writes a compact `activeTransitionEvent` payload atomically
 * onto `sessions/{sid}` so Projector screens, player devices, and Organiser controls stay
 * synchronized in real time via Firestore `onSnapshot`.
 */

import { resolveTeamColor } from '../components/teamColors'

export const TRANSITION_TYPES = {
  SESSION_OPENED: 'SESSION_OPENED',
  TEAMS_LOCKED: 'TEAMS_LOCKED',
  ROUND_STARTING: 'ROUND_STARTING',
  TABLE_SUBMITTED: 'TABLE_SUBMITTED',
  ROUND_ENDED: 'ROUND_ENDED',
  TIEBREAKER_TRIGGERED: 'TIEBREAKER_TRIGGERED',
  TEAM_WITHDRAWN_PROMOTION: 'TEAM_WITHDRAWN_PROMOTION',
  FINALISTS_LOCKED: 'FINALISTS_LOCKED',
  GRAND_FINAL_STARTING: 'GRAND_FINAL_STARTING',
  FINAL_ENDED_TALLYING: 'FINAL_ENDED_TALLYING',
  SESSION_ARCHIVED: 'SESSION_ARCHIVED',
}

/** Non-interruptive overlays that never dim or block the active stage. */
export const NON_BLOCKING_TYPES = new Set([
  TRANSITION_TYPES.TABLE_SUBMITTED,
  TRANSITION_TYPES.SESSION_ARCHIVED,
])

/** Default Projector hold durations (ms) per milestone type (tune here anytime). */
export const DEFAULT_EVENT_DURATIONS = {
  SESSION_OPENED: 10000,
  TEAMS_LOCKED: 10000,
  ROUND_STARTING: 10000,
  TABLE_SUBMITTED: 10000,
  ROUND_ENDED: 10000,
  TIEBREAKER_TRIGGERED: 10000,
  TEAM_WITHDRAWN_PROMOTION: 10000,
  FINALISTS_LOCKED: 10000,
  GRAND_FINAL_STARTING: 10000,
  FINAL_ENDED_TALLYING: 4500,
  SESSION_ARCHIVED: 10000,
}

/** Compact Organiser Kinetic Ribbon auto-dismiss duration (ms). */
export const ORGANISER_RIBBON_MS = 4500

export function makeEventId(type) {
  const rand = Math.random().toString(36).slice(2, 6)
  return `${type}_${Date.now()}_${rand}`
}

/** Compact serializable team snapshot safe for Firestore documents. */
export function compactTeamRef(team) {
  if (!team) return null
  const c = resolveTeamColor(team)
  return {
    id: team.id,
    name: team.name || c.name,
    color: team.color ?? c.token,
    colorIndex: team.colorIndex ?? c.index,
    hex: c.hex,
    colorName: c.name,
    points: team.points ?? 0,
    members: Array.isArray(team.members) ? team.members.slice(0, 6) : [],
  }
}

/**
 * Factory creating a Firestore-safe `activeTransitionEvent` document payload.
 * Never includes `undefined` fields (Firestore rejects undefined values in writeBatch/updateDoc).
 */
export function buildTransitionEvent({
  type,
  stage = '',
  roundNumber = null,
  title = '',
  subtitle = '',
  formatBadge = null,
  teamIds = [],
  meta = {},
  durationMs = null,
}) {
  return {
    id: makeEventId(type),
    type,
    stage: stage ?? '',
    roundNumber: roundNumber ?? null,
    title: title ?? '',
    subtitle: subtitle ?? '',
    formatBadge: formatBadge
      ? { format: formatBadge.format ?? 'standard', label: formatBadge.label ?? '' }
      : null,
    teamIds: Array.isArray(teamIds) ? teamIds.filter(Boolean) : [],
    meta: stripUndefined(meta ?? {}),
    createdAt: Date.now(),
    durationMs: durationMs ?? DEFAULT_EVENT_DURATIONS[type] ?? 2600,
  }
}

/** Recursively removes `undefined` keys so payloads never fail Firestore serialization. */
export function stripUndefined(value) {
  if (Array.isArray(value)) return value.map(stripUndefined).filter((v) => v !== undefined)
  if (value && typeof value === 'object') {
    const out = {}
    for (const [k, v] of Object.entries(value)) {
      if (v !== undefined) out[k] = stripUndefined(v)
    }
    return out
  }
  return value
}

/**
 * Unpacks an event + optional `meta.followUp` chain into an ordered FIFO array
 * with stable unique IDs for sequential playback.
 */
export function flattenEventChain(event) {
  if (!event || !event.type) return []
  const list = []
  let cur = event
  let guard = 0
  while (cur && cur.type && guard < 4) {
    const { followUp, ...restMeta } = cur.meta ?? {}
    list.push({
      ...cur,
      id: cur.id || makeEventId(cur.type),
      meta: restMeta,
    })
    cur = followUp && followUp.type ? followUp : null
    guard += 1
  }
  return list
}

/**
 * Builds sample events for every milestone type using the live session's real teams
 * (or tasteful defaults if no teams exist yet) so volunteers can preview every alert in Settings.
 */
export function buildPreviewEvent(type, { session = null, teams = [] } = {}) {
  const sampleTeams = teams.length >= 3
    ? teams.slice(0, 4).map(compactTeamRef)
    : [
        { id: 'demo-1', name: 'Red Rockets', color: 'red', colorIndex: 0, hex: '#D93025', colorName: 'Red', points: 9, members: ['Aisha', 'Kai', 'Noah'] },
        { id: 'demo-2', name: 'Solar Sparks', color: 'yellow', colorIndex: 1, hex: '#F5C400', colorName: 'Yellow', points: 8, members: ['Maya', 'Liam', 'Zoe'] },
        { id: 'demo-3', name: 'Emerald Aces', color: 'green', colorIndex: 2, hex: '#15803D', colorName: 'Green', points: 7, members: ['Ethan', 'Chloe', 'Ryan'] },
        { id: 'demo-4', name: 'Blue Comets', color: 'blue', colorIndex: 3, hex: '#1D4ED8', colorName: 'Blue', points: 5, members: ['Hana', 'Jay', 'Tessa'] },
      ]
  const sessionName = session?.name || 'Friday UNO Night'

  switch (type) {
    case TRANSITION_TYPES.SESSION_OPENED:
      return buildTransitionEvent({
        type,
        stage: 'registration',
        title: `Welcome to ${sessionName}`,
        subtitle: 'Scan the QR code to pick your team and join the draw.',
        meta: { badge: 'Registration Open', sessionName },
      })
    case TRANSITION_TYPES.TEAMS_LOCKED:
      return buildTransitionEvent({
        type,
        stage: 'closed',
        title: 'Lineup Confirmed',
        subtitle: `${sampleTeams.length} teams locked and ready for Round 1.`,
        teamIds: sampleTeams.map((t) => t.id),
        meta: { teams: sampleTeams, seal: 'Lineup Confirmed' },
      })
    case TRANSITION_TYPES.ROUND_STARTING:
      return buildTransitionEvent({
        type,
        stage: 'round2',
        roundNumber: 2,
        title: 'Round 2 — Begin!',
        subtitle: 'Check your alternating seats and deal 7 cards each.',
        formatBadge: { format: 'round-robin-bye', label: 'Round-Robin + Bye' },
        teamIds: sampleTeams.map((t) => t.id),
        meta: {
          byeTeams: [sampleTeams[sampleTeams.length - 1]],
          totalTables: 2,
        },
      })
    case TRANSITION_TYPES.TABLE_SUBMITTED:
      return buildTransitionEvent({
        type,
        stage: 'round2',
        roundNumber: 2,
        title: `Table 1 Complete · 1st: ${sampleTeams[0].name}`,
        subtitle: '1 of 3 Tables Finished',
        teamIds: [sampleTeams[0].id],
        meta: {
          tableNumber: 1,
          completedTables: 1,
          totalTables: 3,
          winnerTeam: sampleTeams[0],
          awardPoints: 3,
        },
      })
    case TRANSITION_TYPES.ROUND_ENDED:
      return buildTransitionEvent({
        type,
        stage: 'round2',
        roundNumber: 2,
        title: 'Cards Down — Round 2 Complete!',
        subtitle: 'Standings updating live across all screens.',
        teamIds: sampleTeams.slice(0, 2).map((t) => t.id),
        meta: {
          tableWinners: [
            { tableNumber: 1, team: sampleTeams[0], points: 3, wentOut: true },
            { tableNumber: 2, team: sampleTeams[1], points: 3, wentOut: false },
          ],
        },
      })
    case TRANSITION_TYPES.TIEBREAKER_TRIGGERED:
      return buildTransitionEvent({
        type,
        stage: 'playoff',
        title: 'Deadlock — Tiebreaker Required',
        subtitle: 'One quick deciding game determines the final Grand Final spot.',
        teamIds: [sampleTeams[1].id, sampleTeams[2].id],
        meta: { tiedTeams: [sampleTeams[1], sampleTeams[2]] },
      })
    case TRANSITION_TYPES.TEAM_WITHDRAWN_PROMOTION:
      return buildTransitionEvent({
        type,
        stage: 'final',
        title: `${sampleTeams[2].name} Has Withdrawn — ${sampleTeams[3]?.name ?? sampleTeams[1].name} Promoted to Grand Final`,
        subtitle: 'Final table seating and standings have been updated automatically.',
        teamIds: [sampleTeams[2].id, (sampleTeams[3] ?? sampleTeams[1]).id],
        meta: {
          withdrawnTeam: sampleTeams[2],
          promotedTeam: sampleTeams[3] ?? sampleTeams[1],
          targetStage: 'Grand Final',
        },
      })
    case TRANSITION_TYPES.FINALISTS_LOCKED:
      return buildTransitionEvent({
        type,
        stage: 'final',
        title: `Road to the Final — Top ${Math.min(3, sampleTeams.length)} Locked`,
        subtitle: 'The highest-ranked teams advance to the championship table.',
        teamIds: sampleTeams.slice(0, 3).map((t) => t.id),
        meta: {
          seeds: sampleTeams.slice(0, 3).map((tm, i) => ({
            seed: i + 1,
            team: tm,
          })),
        },
      })
    case TRANSITION_TYPES.GRAND_FINAL_STARTING:
      return buildTransitionEvent({
        type,
        stage: 'final',
        title: 'The Grand Final',
        subtitle: 'Finalists, Take Your Seats',
        teamIds: sampleTeams.slice(0, 3).map((t) => t.id),
        meta: {
          finalists: sampleTeams.slice(0, 3),
          perTeam: session?.format?.playersPerTeam ?? 2,
        },
      })
    case TRANSITION_TYPES.FINAL_ENDED_TALLYING:
      return buildTransitionEvent({
        type,
        stage: 'done',
        title: 'Final Cards Down — Counting Scores…',
        subtitle: 'Locking podium results and preparing the Champion Ceremony.',
        teamIds: sampleTeams.slice(0, 3).map((t) => t.id),
        meta: { launchCeremony: true },
      })
    case TRANSITION_TYPES.SESSION_ARCHIVED:
      return buildTransitionEvent({
        type,
        stage: 'done',
        title: 'Saved to 3D Hall of Fame',
        subtitle: `${sessionName} champions are now archived in the gallery.`,
        meta: { sessionName },
      })
    default:
      return buildTransitionEvent({ type: TRANSITION_TYPES.SESSION_OPENED, title: sessionName })
  }
}
