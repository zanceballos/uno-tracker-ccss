// Iconic vibrant UNO team palette with guaranteed WCAG contrast pairs.
// Solid chips & left bars pop cleanly against matte black (#111111) and dark UNO cards (#1A1A1E).

export const UNO_COLOR_TOKENS = ['red', 'yellow', 'green', 'blue']

export const TEAM_COLORS = [
  {
    index: 0,
    token: 'red',
    name: 'Red',
    letter: 'R',
    hex: '#D93025',
    bg: 'bg-uno-red',
    text: 'text-white',
    bar: 'bg-uno-red',
    softBg: 'bg-uno-red/15',
    border: 'border-uno-red/50',
  },
  {
    index: 1,
    token: 'yellow',
    name: 'Yellow',
    letter: 'Y',
    hex: '#F5C400',
    bg: 'bg-uno-yellow',
    text: 'text-[#111111]',
    bar: 'bg-uno-yellow',
    softBg: 'bg-uno-yellow/15',
    border: 'border-uno-yellow/50',
  },
  {
    index: 2,
    token: 'green',
    name: 'Green',
    letter: 'G',
    hex: '#15803D',
    bg: 'bg-uno-green',
    text: 'text-white',
    bar: 'bg-uno-green',
    softBg: 'bg-uno-green/15',
    border: 'border-uno-green/50',
  },
  {
    index: 3,
    token: 'blue',
    name: 'Blue',
    letter: 'B',
    hex: '#1D4ED8',
    bg: 'bg-uno-blue',
    text: 'text-white',
    bar: 'bg-uno-blue',
    softBg: 'bg-uno-blue/15',
    border: 'border-uno-blue/50',
  },
  {
    index: 4,
    token: 'orange',
    name: 'Orange',
    letter: 'O',
    hex: '#FF7A00',
    bg: 'bg-uno-orange',
    text: 'text-[#111111]',
    bar: 'bg-uno-orange',
    softBg: 'bg-uno-orange/15',
    border: 'border-uno-orange/50',
  },
  {
    index: 5,
    token: 'purple',
    name: 'Purple',
    letter: 'P',
    hex: '#7B2CBF',
    bg: 'bg-uno-purple',
    text: 'text-white',
    bar: 'bg-uno-purple',
    softBg: 'bg-uno-purple/15',
    border: 'border-uno-purple/50',
  },
  {
    index: 6,
    token: 'pink',
    name: 'Pink',
    letter: 'K',
    hex: '#FF5FA8',
    bg: 'bg-uno-pink',
    text: 'text-[#111111]',
    bar: 'bg-uno-pink',
    softBg: 'bg-uno-pink/15',
    border: 'border-uno-pink/50',
  },
  {
    index: 7,
    token: 'teal',
    name: 'Teal',
    letter: 'T',
    hex: '#19C3B0',
    bg: 'bg-uno-teal',
    text: 'text-[#111111]',
    bar: 'bg-uno-teal',
    softBg: 'bg-uno-teal/15',
    border: 'border-uno-teal/50',
  },
  {
    index: 8,
    token: 'silver',
    name: 'Silver',
    letter: 'S',
    hex: '#B8BFCC',
    bg: 'bg-uno-silver',
    text: 'text-[#111111]',
    bar: 'bg-uno-silver',
    softBg: 'bg-uno-silver/15',
    border: 'border-uno-silver/50',
  },
]

const COLOR_BY_TOKEN = Object.fromEntries(TEAM_COLORS.map((c) => [c.token, c]))

export const teamColor = (i = 0) => {
  if (typeof i === 'string') {
    const byToken = COLOR_BY_TOKEN[i.trim().toLowerCase()]
    if (byToken) return byToken
  }
  if (i && typeof i === 'object') return resolveTeamColor(i)
  const num = Number(i)
  const safeIdx = Number.isFinite(num) ? Math.floor(Math.abs(num)) : 0
  return TEAM_COLORS[safeIdx % TEAM_COLORS.length]
}

export const teamColorByToken = (token) =>
  typeof token === 'string' ? (COLOR_BY_TOKEN[token.trim().toLowerCase()] ?? null) : null

export function resolveTeamColor(teamOrValue, fallbackIndex = 0) {
  if (typeof teamOrValue === 'string') {
    return teamColorByToken(teamOrValue) ?? teamColor(fallbackIndex)
  }
  if (teamOrValue && typeof teamOrValue === 'object') {
    const byToken = teamColorByToken(teamOrValue.color)
    if (byToken) return byToken
    if (teamOrValue.colorIndex != null) return teamColor(teamOrValue.colorIndex)
    if (teamOrValue.number != null) return teamColor(unoColorIndexFor(teamOrValue.number))
    return teamColor(fallbackIndex)
  }
  if (teamOrValue != null) return teamColor(teamOrValue)
  return teamColor(fallbackIndex)
}

export const unoColorIndexFor = (number = 1) =>
  (Math.max(1, Math.floor(Number(number) || 1)) - 1) % UNO_COLOR_TOKENS.length

export const unoColorTokenFor = (number = 1) => UNO_COLOR_TOKENS[unoColorIndexFor(number)]
