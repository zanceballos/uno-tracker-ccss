import TeamCardChip from './uno/TeamCardChip'

/**
 * Modern Editorial UNO Team Identity Badge.
 * Renders a mini vertical 5:7 UNO playing card chip (`<TeamCardChip>`) in the team's
 * locked color — complete with white inner frame, tilted oval, and bold initial — paired
 * cleanly with the team's custom name across Standings, Brackets, Tables, and Projector.
 */
export default function TeamBadge({
  color,
  colorIndex,
  name,
  size = 'sm',
  pill = false,
  onLight = false,
  className = '',
}) {
  return (
    <TeamCardChip
      color={color}
      colorIndex={colorIndex}
      name={name}
      size={size}
      pill={pill}
      surface={onLight ? 'paper' : 'dark'}
      className={className}
    />
  )
}
