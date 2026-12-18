import { resolveTeamColor } from '../teamColors.js'

function toDateObj(value) {
  if (!value) return null
  if (typeof value?.toDate === 'function') return value.toDate()
  if (typeof value?.seconds === 'number') return new Date(value.seconds * 1000)
  const d = new Date(value)
  return Number.isNaN(d.getTime()) ? null : d
}

export function formatMuseumDate(value) {
  const d = toDateObj(value)
  if (!d) return 'Date Recorded'
  return d.toLocaleDateString('en-SG', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

export function formatShortYear(value) {
  const d = toDateObj(value)
  return d ? String(d.getFullYear()) : 'UNO'
}

/**
 * Normalizes Firestore `pastSessions` documents into ordered Hall of Fame champion exhibits.
 * Chronological order (oldest -> newest) so SESSION 01, SESSION 02, ... reads like a museum walk.
 */
export function buildChampionExhibits(pastSessions = []) {
  const completed = (pastSessions ?? [])
    .filter((s) => Array.isArray(s?.standings) && s.standings.length > 0)
    .slice()
    .sort((a, b) => {
      const aSec = toDateObj(a.date ?? a.finishedAt)?.getTime() ?? 0
      const bSec = toDateObj(b.date ?? b.finishedAt)?.getTime() ?? 0
      return aSec - bSec
    })

  return completed.map((session, idx) => {
    const champion = session.standings[0]
    const runnerUp = session.standings[1] ?? null
    const sessionNumber = idx + 1
    const sessionBadge = `SESSION ${String(sessionNumber).padStart(2, '0')}`
    const color = resolveTeamColor(champion, idx)

    const leaguePoints = Number(champion.points ?? 0)
    const grandFinalPoints =
      champion.finalAward != null && Number.isFinite(Number(champion.finalAward))
        ? Number(champion.finalAward)
        : null
    const totalPoints = leaguePoints + (grandFinalPoints ?? 0)

    const winners = Array.isArray(session.winners) ? session.winners : []
    const participation = Array.isArray(session.participation) ? session.participation : []
    const members = Array.isArray(champion.members) ? champion.members.filter(Boolean) : []

    // Count unique rounds played in this session
    const uniqueRounds = new Set(winners.map((w) => w.round).filter(Boolean))
    const teamParticipation = participation.filter((p) => {
      if (champion?.id && p?.teamId) return p.teamId === champion.id
      return Boolean(p?.team && champion?.name && p.team.toLowerCase() === champion.name.toLowerCase())
    })
    const maxPlayerRounds = teamParticipation.reduce(
      (acc, p) => Math.max(acc, Number(p.played ?? 0)),
      0,
    )
    const roundsPlayed =
      uniqueRounds.size > 0
        ? uniqueRounds.size
        : maxPlayerRounds > 0
          ? maxPlayerRounds
          : grandFinalPoints != null
            ? 4
            : 3

    // Count 1st-place finishes earned by the champion team across league & final rounds
    // Prefer stable `teamIds` foreign keys; fall back to name comparison only for legacy records.
    const championWins = winners.filter((w) => {
      if (champion?.id && Array.isArray(w?.teamIds) && w.teamIds.length > 0) {
        return w.teamIds.includes(champion.id)
      }
      if (!w?.team || !champion?.name) return false
      const champLower = champion.name.trim().toLowerCase()
      const raw = String(w.team).trim().toLowerCase()
      if (raw === champLower) return true
      const names = raw.split(/\s+&\s+/).map((n) => n.trim())
      return names.includes(champLower)
    })
    const firstPlaceFinishes =
      championWins.length > 0 ? championWins.length : grandFinalPoints != null ? 1 : 0

    // Fair Play & Highlights synthesis from participation, round winners, and margin
    const highlights = []

    if (grandFinalPoints != null) {
      highlights.push(`Clinched the Grand Final with +${grandFinalPoints} bonus pts`)
    }

    if (championWins.length > 0) {
      const roundTags = championWins
        .slice(0, 3)
        .map((w) => `${w.round}${w.table ? ` (T${w.table})` : ''}`)
        .join(', ')
      highlights.push(`Table victories: ${roundTags}`)
    }

    if (teamParticipation.length > 0) {
      const counts = teamParticipation.map((p) => Number(p.played ?? 0))
      const allPlayed = counts.every((c) => c > 0)
      const spread = Math.max(...counts) - Math.min(...counts)
      if (allPlayed && spread <= 1) {
        highlights.push(`Fair-Play Rotation: all ${teamParticipation.length} teammates shared equal turns`)
      } else if (allPlayed) {
        highlights.push(`Full Squad Participation: every player competed on table`)
      } else {
        const activeCount = counts.filter((c) => c > 0).length
        highlights.push(`${activeCount} of ${teamParticipation.length} roster players logged table rounds`)
      }
    } else if (members.length > 0) {
      highlights.push(`Squad of ${members.length} player${members.length === 1 ? '' : 's'} crowned session champions`)
    }

    if (runnerUp) {
      const runnerTotal = Number(runnerUp.points ?? 0) + Number(runnerUp.finalAward ?? 0)
      const diff = totalPoints - runnerTotal
      if (diff > 0) {
        highlights.push(`Finished ${diff} pt${diff === 1 ? '' : 's'} ahead of runner-up ${runnerUp.name}`)
      } else if (diff === 0) {
        highlights.push(`Edged out ${runnerUp.name} on final tie-break`)
      }
    }

    if (highlights.length === 0) {
      highlights.push('Crowned champion in official Care Community Services Society UNO play')
    }

    const rawDate = session.date ?? session.finishedAt ?? null
    const photoUrl =
      session.championPhotoUrl ||
      session.photoUrl ||
      champion.photoUrl ||
      null

    return {
      id: session.id,
      index: idx,
      sessionNumber,
      sessionBadge,
      sessionName: session.name || `UNO Tournament ${sessionNumber}`,
      date: rawDate,
      dateLabel: formatMuseumDate(rawDate),
      yearLabel: formatShortYear(rawDate),
      teamId: champion.id ?? null,
      teamName: champion.name || 'Champion Team',
      colorToken: champion.color ?? color.token,
      colorIndex: champion.colorIndex ?? color.index ?? idx,
      color,
      members,
      leaguePoints,
      grandFinalPoints,
      totalPoints,
      roundsPlayed,
      firstPlaceFinishes,
      highlights,
      photoUrl,
      teamsCount: session.standings.length,
      playersCount: Array.isArray(session.players) ? session.players.length : members.length,
    }
  })
}
