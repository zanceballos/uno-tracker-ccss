import { collection, deleteDoc, deleteField, doc, getDocs, increment, runTransaction, serverTimestamp, setDoc, Timestamp, updateDoc, writeBatch } from 'firebase/firestore'
import { resolveTeamColor, unoColorIndexFor, unoColorTokenFor } from '../components/teamColors'
import { db } from '../firebase'
import { lowestPoints } from '../logic/late'
import { generateRoundPlan } from '../logic/tables'
import { finalOrder, finalistPlan, reconcileFinalSeating } from '../logic/ranking'
import { buildTablePlayers, collectRecentNeighborPairs, computeAlternatingSeating } from '../logic/seating'
import { resolveResult } from '../logic/scoring'
import { DEFAULT_ROUNDS, nextAfterLeague } from '../logic/flow'
import { firstName } from '../firstName'
import { DEFAULT_PER_TEAM, summarize } from '../logic/participants'
import { defaultTeamName, validateTeamName } from '../logic/teamName'
import { TRANSITION_TYPES, buildTransitionEvent, compactTeamRef, makeEventId, stripUndefined } from '../lib/transitionEvents'

export const ROUND_SECONDS = 900
const KEY = { round1: '1', round2: '2', round3: '3', final: 'final' }
const sref = (sid, ...p) => doc(db, 'sessions', sid, ...p)

export async function createSession({ name, date, teamCount, mode = 'choose', threeTeamMode = 'auto' }) {
  const ref = doc(collection(db, 'sessions'))
  const b = writeBatch(db)
  b.set(ref, {
    name,
    date: Timestamp.fromDate(new Date(date)),
    status: 'upcoming',
    mode,
    rounds: DEFAULT_ROUNDS,
    format: { playersPerTeam: DEFAULT_PER_TEAM, threeTeamMode },
    deleted: false,
    seating: {},
    roundMeta: {},
    roundEndsAt: null,
    activeTransitionEvent: null,
    createdAt: serverTimestamp(),
  })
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

export async function advance(session, teams, next, scores = {}, { rounds, players = [] } = {}) {
  const effectiveSession = rounds != null ? { ...session, rounds } : session
  const patch = { status: next, roundEndsAt: null }
  if (rounds != null) patch.rounds = rounds
  let warning = null
  const activeTeams = teams.filter((t) => t.members?.length)
  const teamsById = Object.fromEntries(teams.map((t) => [t.id, t]))

  if (next === 'registration') {
    patch.activeTransitionEvent = buildTransitionEvent({
      type: TRANSITION_TYPES.SESSION_OPENED,
      stage: 'registration',
      title: `Welcome to ${session.name}`,
      subtitle: 'Scan the QR code to join a team before registration closes.',
      meta: { badge: 'Registration Open', sessionName: session.name },
    })
  } else if (next === 'closed') {
    patch.activeTransitionEvent = buildTransitionEvent({
      type: TRANSITION_TYPES.TEAMS_LOCKED,
      stage: 'closed',
      title: 'Lineup Confirmed',
      subtitle: `${activeTeams.length} team${activeTeams.length === 1 ? '' : 's'} locked in for ${session.name}.`,
      teamIds: activeTeams.map((t) => t.id),
      meta: {
        teams: activeTeams.map(compactTeamRef),
        seal: 'Lineup Confirmed',
      },
    })
  } else if (next.startsWith('round')) {
    const roundNum = Number(KEY[next])
    const plan = generateRoundPlan({
      roundNumber: roundNum,
      teams,
      players,
      seatingHistory: effectiveSession.seating ?? {},
      roundMetaHistory: effectiveSession.roundMeta ?? {},
      preferredMode: effectiveSession.format?.threeTeamMode ?? 'auto',
    })
    warning = plan.warning
    patch[`seating.${KEY[next]}`] = plan.tables
    patch[`roundMeta.${KEY[next]}`] = {
      format: plan.format,
      label: plan.label,
      shortLabel: plan.shortLabel,
      reason: plan.reason,
      byeTeamIds: plan.byeTeamIds,
    }
    if (next === 'round1' && plan.recommendedRounds && rounds == null) {
      patch.rounds = Math.max(effectiveSession.rounds ?? DEFAULT_ROUNDS, plan.recommendedRounds)
    }
    const byeTeams = (plan.byeTeamIds ?? []).map((id) => compactTeamRef(teamsById[id])).filter(Boolean)
    patch.activeTransitionEvent = buildTransitionEvent({
      type: TRANSITION_TYPES.ROUND_STARTING,
      stage: next,
      roundNumber: roundNum,
      title: `Round ${roundNum} — Begin!`,
      subtitle: 'Find your alternating seat and deal 7 cards each.',
      formatBadge: { format: plan.format, label: plan.label },
      teamIds: activeTeams.map((t) => t.id),
      meta: {
        byeTeams,
        byeTeamIds: plan.byeTeamIds ?? [],
        totalTables: plan.tables.length,
      },
    })
  } else if (next === 'playoff' || next === 'final') {
    const plan = finalistPlan(effectiveSession, teams, scores)
    const group = next === 'playoff' ? plan.tie?.teams : plan.finalists
    if (!group?.length) throw new Error('No teams to seat')
    const teamIds = group.map((t) => t.id)
    const neighborHistory = collectRecentNeighborPairs(effectiveSession.seating ?? {}, next)
    const tablePlayers = buildTablePlayers({ teams: teamIds }, teamsById, players)
    const solved = computeAlternatingSeating(tablePlayers, { recentNeighborPairs: neighborHistory, rotationOffset: 3 })
    patch[`seating.${next}`] = [{ teams: teamIds, seatOrder: solved.seats.map((s) => s.id) }]

    const groupRefs = group.map(compactTeamRef).filter(Boolean)
    if (next === 'playoff') {
      patch.activeTransitionEvent = buildTransitionEvent({
        type: TRANSITION_TYPES.TIEBREAKER_TRIGGERED,
        stage: 'playoff',
        title: 'Deadlock — Tiebreaker Required',
        subtitle: 'One decisive game settles the final Grand Final spot.',
        teamIds,
        meta: { tiedTeams: groupRefs },
      })
    } else {
      const grandFinalStart = buildTransitionEvent({
        type: TRANSITION_TYPES.GRAND_FINAL_STARTING,
        stage: 'final',
        title: 'The Grand Final',
        subtitle: 'Finalists, Take Your Seats',
        teamIds,
        meta: {
          finalists: groupRefs,
          perTeam: effectiveSession.format?.playersPerTeam ?? DEFAULT_PER_TEAM,
        },
      })
      patch.activeTransitionEvent = buildTransitionEvent({
        type: TRANSITION_TYPES.FINALISTS_LOCKED,
        stage: 'final',
        title: `Road to the Final — Top ${groupRefs.length} Locked`,
        subtitle: 'Top league finishers advance to the championship table.',
        teamIds,
        meta: {
          seeds: groupRefs.map((tm, idx) => ({ seed: idx + 1, team: tm })),
          followUp: grandFinalStart,
        },
      })
    }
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

// Re-runs the matchmaking generator for the current UNSTARTED league round (timer not started, 0 scores saved)
// without touching any completed prior round results.
export async function regenerateRoundTables(session, teams, players, scores = {}) {
  const status = session?.status ?? ''
  if (!/^round\d$/.test(status) || session?.roundEndsAt != null) {
    throw new Error('Tables can only be regenerated before the round timer starts.')
  }
  const roundKey = status.slice(5)
  if (Object.keys(scores ?? {}).some((k) => k.startsWith(`${roundKey}_`))) {
    throw new Error('Cannot regenerate tables after scores have been recorded for this round.')
  }
  const roundNum = Number(roundKey)
  const plan = generateRoundPlan({
    roundNumber: roundNum,
    teams,
    players,
    seatingHistory: session.seating ?? {},
    roundMetaHistory: session.roundMeta ?? {},
    preferredMode: session.format?.threeTeamMode ?? 'auto',
  })
  const teamsById = Object.fromEntries(teams.map((t) => [t.id, t]))
  const byeTeams = (plan.byeTeamIds ?? []).map((id) => compactTeamRef(teamsById[id])).filter(Boolean)
  const patch = {
    [`seating.${roundKey}`]: plan.tables,
    [`roundMeta.${roundKey}`]: {
      format: plan.format,
      label: plan.label,
      shortLabel: plan.shortLabel,
      reason: plan.reason,
      byeTeamIds: plan.byeTeamIds,
    },
    activeTransitionEvent: buildTransitionEvent({
      type: TRANSITION_TYPES.ROUND_STARTING,
      stage: status,
      roundNumber: roundNum,
      title: `Round ${roundNum} — Fresh Shuffle!`,
      subtitle: 'Tables reshuffled — check your new seats.',
      formatBadge: { format: plan.format, label: plan.label },
      teamIds: teams.filter((t) => t.members?.length).map((t) => t.id),
      meta: {
        byeTeams,
        byeTeamIds: plan.byeTeamIds ?? [],
        totalTables: plan.tables.length,
      },
    }),
  }
  if (roundNum === 1 && plan.recommendedRounds) {
    patch.rounds = Math.max(session.rounds ?? DEFAULT_ROUNDS, plan.recommendedRounds)
  }
  await updateDoc(sref(session.id), patch)
  return plan
}

export const setSeating = (session, round, tables) => updateDoc(sref(session.id), { [`seating.${round}`]: tables })

export const seatTeam = (session, round, tables, index, teamId) =>
  updateDoc(sref(session.id), { [`seating.${round}`]: tables.map((t, i) => (i === index ? { teams: [...t.teams, teamId] } : t)) })

export const startTimer = (sid) =>
  updateDoc(sref(sid), { roundEndsAt: Timestamp.fromMillis(Date.now() + ROUND_SECONDS * 1000) })

export const endRound = (sid, context = null) => {
  const patch = { roundEndsAt: Timestamp.now() }
  if (context?.round && /^\d+$/.test(String(context.round))) {
    const rNum = Number(context.round)
    patch.activeTransitionEvent = buildTransitionEvent({
      type: TRANSITION_TYPES.ROUND_ENDED,
      stage: `round${rNum}`,
      roundNumber: rNum,
      title: `Cards Down — Round ${rNum} Complete!`,
      subtitle: 'Stop playing immediately and count remaining cards.',
      meta: { tableWinners: [], timerEnded: true },
    })
  }
  return updateDoc(sref(sid), patch)
}

export const setPlayersPerTeam = (sid, n) => updateDoc(sref(sid), { 'format.playersPerTeam': n })

export const setThreeTeamMode = (sid, mode) => updateDoc(sref(sid), { 'format.threeTeamMode': mode })

export const setRounds = (sid, rounds) => updateDoc(sref(sid), { rounds })

// winnerId (went out first) is optional: with no one out, the fewest cards gets 2 points and the rest 1. participants: { teamId: [playerId] }.
export async function saveScore(sid, key, entries, winnerId, old, participants = null, context = null) {
  const res = resolveResult(entries, winnerId || null)
  if (!res.ok) throw new Error(res.error)
  const { award } = res
  entries = res.entries
  winnerId = res.winnerId
  const { leaders, outId } = res
  const scoreDoc = {
    award,
    winnerId,
    leaders,
    wentOut: !!outId,
    cards: Object.fromEntries(entries.map((e) => [e.id, e.cards])),
    ...(participants ? { participants } : {}),
  }

  const b = writeBatch(db)
  for (const e of entries) {
    if (/^\d_/.test(key)) {
      const delta = award[e.id] - (old?.award?.[e.id] ?? 0)
      if (delta) b.update(sref(sid, 'teams', e.id), { points: increment(delta) })
    } else if (key.startsWith('final')) {
      b.update(sref(sid, 'teams', e.id), { finalAward: award[e.id], finalCards: e.cards })
    }
  }
  b.set(sref(sid, 'scores', key), scoreDoc)

  // Atomic Broadcast Stinger event written inside the exact same writeBatch
  if (context?.teams) {
    const teamsById = Object.fromEntries(context.teams.map((t) => [t.id, t]))
    const primaryWinnerId = winnerId || leaders?.[0] || entries[0]?.id
    const primaryWinner = compactTeamRef(teamsById[primaryWinnerId])

    if (/^\d_/.test(key)) {
      const [roundStr, tableIdxStr] = key.split('_')
      const roundNum = Number(roundStr)
      const tableNum = Number(tableIdxStr) + 1
      const tables = (context.tables ?? context.session?.seating?.[roundStr] ?? []).filter((t) => t?.teams?.length)
      const nextScores = { ...(context.scores ?? {}), [key]: scoreDoc }
      const totalTables = Math.max(1, tables.length)
      const completedTables = tables.filter((_, idx) => Boolean(nextScores[`${roundStr}_${idx}`])).length
      const leaderNames = (leaders?.length ? leaders : [primaryWinnerId])
        .map((id) => teamsById[id]?.name)
        .filter(Boolean)
        .join(' & ')

      let followUp = null
      if (completedTables >= totalTables) {
        const tableWinners = tables
          .map((_, idx) => {
            const sc = nextScores[`${roundStr}_${idx}`]
            if (!sc) return null
            const winId = sc.winnerId || sc.leaders?.[0]
            const tm = compactTeamRef(teamsById[winId])
            if (!tm) return null
            return {
              tableNumber: idx + 1,
              team: tm,
              points: sc.award?.[winId] ?? 3,
              wentOut: Boolean(sc.wentOut),
            }
          })
          .filter(Boolean)

        let tiebreakerFollowUp = null
        const totalRounds = context.session?.rounds ?? DEFAULT_ROUNDS
        if (context.session && roundNum >= totalRounds) {
          const updatedTeams = context.teams.map((t) => {
            const e = entries.find((x) => x.id === t.id)
            if (!e) return t
            const delta = award[e.id] - (old?.award?.[e.id] ?? 0)
            return { ...t, points: (t.points ?? 0) + delta }
          })
          const nextStage = nextAfterLeague({ ...context.session, rounds: roundNum }, updatedTeams, nextScores)
          if (nextStage === 'playoff') {
            const p = finalistPlan({ ...context.session, rounds: roundNum }, updatedTeams, nextScores)
            const tiedRefs = (p.tie?.teams ?? []).map(compactTeamRef).filter(Boolean)
            if (tiedRefs.length) {
              tiebreakerFollowUp = buildTransitionEvent({
                type: TRANSITION_TYPES.TIEBREAKER_TRIGGERED,
                stage: 'playoff',
                title: 'Deadlock — Tiebreaker Required',
                subtitle: 'Teams are tied at the finalist cut — play-off up next!',
                teamIds: tiedRefs.map((x) => x.id),
                meta: { tiedTeams: tiedRefs },
              })
            }
          }
        }

        followUp = buildTransitionEvent({
          type: TRANSITION_TYPES.ROUND_ENDED,
          stage: `round${roundNum}`,
          roundNumber: roundNum,
          title: `Cards Down — Round ${roundNum} Complete!`,
          subtitle: 'All tables scored — live standings updating now.',
          teamIds: tableWinners.map((w) => w.team.id),
          meta: {
            tableWinners,
            ...(tiebreakerFollowUp ? { followUp: tiebreakerFollowUp } : {}),
          },
        })
      }

      b.update(sref(sid), {
        activeTransitionEvent: buildTransitionEvent({
          type: TRANSITION_TYPES.TABLE_SUBMITTED,
          stage: `round${roundNum}`,
          roundNumber: roundNum,
          title: `Table ${tableNum} Complete · 1st: ${leaderNames || 'Scored'}`,
          subtitle: `${completedTables} of ${totalTables} Table${totalTables === 1 ? '' : 's'} Finished`,
          teamIds: primaryWinner ? [primaryWinner.id] : [],
          meta: {
            tableNumber: tableNum,
            completedTables,
            totalTables,
            winnerTeam: primaryWinner,
            awardPoints: primaryWinnerId ? (award[primaryWinnerId] ?? null) : null,
            ...(followUp ? { followUp } : {}),
          },
        }),
      })
    } else if (key.startsWith('final')) {
      b.update(sref(sid), {
        activeTransitionEvent: buildTransitionEvent({
          type: TRANSITION_TYPES.FINAL_ENDED_TALLYING,
          stage: 'final',
          title: 'Final Cards Down — Counting Scores…',
          subtitle: 'Grand Final recorded — ready to crown the champion!',
          teamIds: entries.map((e) => e.id),
          meta: { launchCeremony: false },
        }),
      })
    }
  }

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
    name: session.name ?? 'UNO Session',
    date: session.date ?? null,
    standings: ranked.map((t) => {
      const resolved = resolveTeamColor(t)
      return {
        id: t.id,
        number: t.number ?? null,
        name: t.name || defaultTeamName(t),
        points: t.points ?? 0,
        finalAward: t.finalAward ?? null,
        color: t.color ?? resolved.token,
        colorIndex: t.colorIndex ?? resolved.index,
        members: t.members ?? [],
      }
    }),
    players: players.map((p) => ({ name: firstName(p.name), points: credit(p.teamId) })),
    winners: winners.map((w) => ({
      round: w.round ?? '',
      table: w.table ?? 1,
      teamIds: w.teamIds ?? [],
      team: w.team ?? '?',
      members: w.members ?? [],
      points: w.points ?? 0,
    })),
    participation: participation.map((p) => ({
      name: firstName(p.name),
      teamId: p.teamId ?? null,
      team: p.team ?? '—',
      played: p.rounds?.length ?? 0,
    })),
    finishedAt: serverTimestamp(),
  })
  b.update(sref(session.id), {
    status: 'done',
    roundEndsAt: null,
    activeTransitionEvent: buildTransitionEvent({
      type: TRANSITION_TYPES.FINAL_ENDED_TALLYING,
      stage: 'done',
      title: 'Final Cards Down — Counting Scores…',
      subtitle: 'Tallying Grand Final points — Champion Ceremony starting!',
      teamIds: ranked.slice(0, 3).map((t) => t.id),
      meta: {
        launchCeremony: true,
        sessionName: session.name,
      },
    }),
  })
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
    const withdrawn = compactTeamRef(context.teams.find((t) => t.id === emptiedTeamId))
    const promotedRef = compactTeamRef(rec.promoted?.[0])
    const patch = { 'seating.final': rec.tables }
    if (withdrawn && promotedRef) {
      patch.activeTransitionEvent = buildTransitionEvent({
        type: TRANSITION_TYPES.TEAM_WITHDRAWN_PROMOTION,
        stage: 'final',
        title: `${withdrawn.name} Has Withdrawn — ${promotedRef.name} Promoted to Grand Final`,
        subtitle: 'Grand Final seating and standings have updated automatically.',
        teamIds: [withdrawn.id, promotedRef.id],
        meta: {
          withdrawnTeam: withdrawn,
          promotedTeam: promotedRef,
          targetStage: 'Grand Final',
        },
      })
    }
    batch.update(sref(sid), patch)
  }
  return rec.promoted
}

function applyUnstartedRoundRegeneration(batch, sid, context, nextPlayers) {
  const session = context?.session
  if (!session || !/^round\d$/.test(session.status ?? '') || session.roundEndsAt != null) return null
  const roundKey = session.status.slice(5)
  if (Object.keys(context.scores ?? {}).some((k) => k.startsWith(`${roundKey}_`))) return null
  const nextTeams = (context.teams ?? []).map((t) => ({
    ...t,
    members: nextPlayers.filter((p) => p.teamId === t.id).map((p) => firstName(p.name)),
  }))
  const plan = generateRoundPlan({
    roundNumber: Number(roundKey),
    teams: nextTeams,
    players: nextPlayers,
    seatingHistory: session.seating ?? {},
    roundMetaHistory: session.roundMeta ?? {},
    preferredMode: session.format?.threeTeamMode ?? 'auto',
  })
  batch.update(sref(sid), {
    [`seating.${roundKey}`]: plan.tables,
    [`roundMeta.${roundKey}`]: {
      format: plan.format,
      label: plan.label,
      shortLabel: plan.shortLabel,
      reason: plan.reason,
      byeTeamIds: plan.byeTeamIds,
    },
  })
  return plan
}

export async function movePlayer(sid, player, toId, resetTo = null, context = null) {
  if (player.teamId === toId) return { promoted: [], regenerated: null }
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
  const nextPlayers = context?.players
    ? context.players.map((p) => (p.id === player.id ? { ...p, teamId: toId } : p))
    : null
  const regenerated = nextPlayers ? applyUnstartedRoundRegeneration(b, sid, context, nextPlayers) : null
  await b.commit()
  return { promoted, regenerated }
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
  const nextPlayers = context?.players ? context.players.filter((p) => p.id !== player.id) : null
  const regenerated = nextPlayers ? applyUnstartedRoundRegeneration(b, sid, context, nextPlayers) : null
  await b.commit()
  return { promoted, regenerated }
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
      const nameMap = Object.fromEntries(
        liveTeams.map((t) => [t.id, t.id === teamId ? res.name : (t.name || defaultTeamName(t))]),
      )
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

/**
 * Broadcasts (or replays) a Stage/Round Transition Alert onto `sessions/{sid}.activeTransitionEvent`
 * with a fresh unique event ID so every connected Projector tab fires it immediately.
 */
export function broadcastTransitionEvent(sid, event) {
  if (!sid || !event) return Promise.resolve()
  const fresh = stripUndefined({
    ...event,
    id: makeEventId(event.type || 'EVENT'),
    createdAt: Date.now(),
  })
  return updateDoc(sref(sid), { activeTransitionEvent: fresh })
}

export function replayTransitionEvent(sid, existingEvent) {
  return broadcastTransitionEvent(sid, existingEvent)
}

// The session is hidden (soft delete). Its past-leaderboard entry is removed, so Hall of fame and Overall players (summed from past sessions) drop its points too.
export async function deleteSession(sid, { wasActive, nextId }) {
  const b = writeBatch(db)
  b.update(sref(sid), { deleted: true })
  b.delete(doc(db, 'pastSessions', sid))
  if (wasActive) nextId ? b.set(doc(db, 'meta', 'active'), { sessionId: nextId }) : b.delete(doc(db, 'meta', 'active'))
  await b.commit()
}
