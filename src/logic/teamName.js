import { resolveTeamColor } from '../components/teamColors.js'

export const TEAM_NAME_MIN_LENGTH = 1
export const TEAM_NAME_MAX_LENGTH = 24

const DEFAULT_COLOR_CODE_RE = /^(red|yellow|green|blue|orange|purple|pink|teal|silver)\s+(\d+)$/i
const CODE_INPUT_RE = /^(?:(red|yellow|green|blue|orange|purple|pink|teal|silver)\s*)?(\d+)$/i

/**
 * Computes the canonical default name for a team from its immutable UNO color and number (e.g., "Yellow 2").
 */
export function defaultTeamName(team) {
  const c = resolveTeamColor(team)
  const num = team?.number
  return num != null && num !== '' ? `${c.name} ${num}` : c.name
}

/**
 * Collapses repeated whitespace and trims edges without mutating casing.
 */
export function normalizeTeamNameInput(raw) {
  return String(raw ?? '').trim().replace(/\s+/g, ' ')
}

/**
 * Validates and normalizes a custom team name against length limits and session-wide uniqueness.
 * Empty input safely falls back to the team's default color name (e.g., "Yellow 2").
 */
export function validateTeamName(raw, team, allTeams = []) {
  const cleaned = normalizeTeamNameInput(raw)
  const fellBackToDefault = cleaned.length === 0
  const candidate = fellBackToDefault ? defaultTeamName(team) : cleaned

  if (candidate.length < TEAM_NAME_MIN_LENGTH) {
    return { ok: false, error: 'Team name cannot be empty.' }
  }
  if (candidate.length > TEAM_NAME_MAX_LENGTH) {
    return { ok: false, error: `Team name must be ${TEAM_NAME_MAX_LENGTH} characters or fewer.` }
  }

  const key = candidate.toLowerCase()
  const conflict = (Array.isArray(allTeams) ? allTeams : []).find((other) => {
    if (!other || (team?.id != null && other.id === team.id)) return false
    const otherName = normalizeTeamNameInput(other.name || defaultTeamName(other)).toLowerCase()
    return otherName === key
  })

  if (conflict) {
    return { ok: false, error: `"${candidate}" is already used by another team.` }
  }

  return { ok: true, name: candidate, fellBackToDefault }
}

/**
 * Truncates a team display name with an ellipsis for compact badges, SVG seats, and 3D nameplates.
 */
export function truncateTeamName(name, maxChars = 16) {
  const cleaned = normalizeTeamNameInput(name)
  if (!cleaned) return 'Team'
  if (maxChars <= 1) return cleaned.slice(0, Math.max(0, maxChars))
  if (cleaned.length <= maxChars) return cleaned
  return `${cleaned.slice(0, maxChars - 1).trimEnd()}…`
}

/**
 * Formats a celebratory heading cleanly:
 * - Default color+number names ("Yellow 2") read as "Team Yellow 2"
 * - Custom fun names ("The Wild Cards", "Uno Legends") display as-is without awkward "Team The Wild Cards".
 */
export function formatTeamHeading(name) {
  const cleaned = normalizeTeamNameInput(name)
  if (!cleaned) return 'Team'
  return DEFAULT_COLOR_CODE_RE.test(cleaned) ? `Team ${cleaned}` : cleaned
}

/**
 * Resolves a team from a typed join code or custom display name without coupling to team.name format.
 * Matches exact custom name first (case-insensitive), then optional color + team number (e.g. "Yellow 2" or "2").
 */
export function findTeamByCodeOrName(teams = [], input = '') {
  const cleaned = normalizeTeamNameInput(input)
  if (!cleaned || !Array.isArray(teams)) return null

  const lower = cleaned.toLowerCase()
  const byExactName = teams.find((t) => normalizeTeamNameInput(t.name).toLowerCase() === lower)
  if (byExactName) return byExactName

  const m = cleaned.match(CODE_INPUT_RE)
  if (!m) return null
  const colorWord = m[1]?.toLowerCase()
  const num = Number(m[2])
  return (
    teams.find(
      (t) =>
        t.number === num &&
        (!colorWord || resolveTeamColor(t).name.toLowerCase() === colorWord),
    ) ?? null
  )
}
