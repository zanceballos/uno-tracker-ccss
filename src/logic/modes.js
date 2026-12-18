export const MODES = [
  { value: 'choose', label: 'Players choose their team' },
  { value: 'mixed', label: 'Mixed teams (organiser assigns)' },
]

export const THREE_TEAM_MODES = [
  { value: 'auto', label: 'Smart Auto (Recommended)' },
  { value: 'split-squad', label: 'Split-Squad (4+ players/team)' },
  { value: 'round-robin-bye', label: '1v1 + Cheering Squad' },
  { value: 'three-way', label: 'Classic 3-Way Table' },
]

export const FORMAT_META = {
  'split-squad': {
    badge: 'Split-Squad Rotation',
    short: 'Split-Squad',
    tone: 'green',
  },
  'round-robin-bye': {
    badge: '1v1 + Cheering Squad',
    short: 'Cheering Squad',
    tone: 'yellow',
  },
  'three-way': {
    badge: '3-Way Table',
    short: '3-Way Table',
    tone: 'blue',
  },
  standard: {
    badge: 'Anti-Repeat Rotation',
    short: 'Anti-Repeat',
    tone: 'blue',
  },
}
