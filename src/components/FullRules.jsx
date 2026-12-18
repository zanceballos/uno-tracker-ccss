const FORMAT = [
  ['3 teams (4+ each)', 'Split-Squad Rotation', '3 tables of 2 teams (everyone plays every round)'],
  ['3 teams (< 4 each)', '1v1 + Cheering Squad', '1 table 1v1 per round (A vs B, B vs C, C vs A) + 1 Cheering Squad'],
  ['15 players', '5 teams of 3', '2 tables (3 teams + 2 teams)'],
  ['16–17 players', '4 teams of 3 + 1–2 teams of 4', '2 tables'],
  ['18 players', '6 teams of 3', '3 tables of 2 teams'],
  ['19–20 players', '4 teams of 3 + 2 teams of 4', '3 tables of 2 teams'],
]
const SCORING = [
  'The team whose player goes out first scores 3 points.',
  'Among the remaining teams at that table, the team with the fewest total cards left scores 2 points.',
  'Every other team at that table scores 1 point.',
  'If 15 minutes expire and nobody went out, the fewest cards left scores 2 points (ties all score 2) and others score 1 point.',
  'Total league points decide the Top 3 finalists. Ties break by fewest cards left in the last round; exact ties play a decisive play-off.',
  'The Top 3 teams play the Grand Final. The final winner takes the title.',
]
const FLOW = [
  'Players sit at their assigned tables shown on screen.',
  'Deal 7 cards to every player. Standard UNO rules + turn rules apply.',
  'Each round runs up to 15 minutes, ending early if any player clears all cards.',
  'Facilitators verify card counts and log table scores before rotating.',
  'After all league rounds, the Top 3 teams advance to the Grand Final.',
]
const TURNS = [
  '10 seconds per turn: taking longer forfeits the turn (draw 1 card and skip).',
  'Wrong card placement (e.g. out of turn): draw 1 penalty card, then play continues.',
]
const WALKIN = [
  ['Before Round 1', 'Join the smallest team (max 4 players).'],
  ['3+ walk-ins together', 'Open a new team — mid-game teams start level with the lowest team.'],
  ['More than 20 players', 'Open a casual volunteer-led non-scoring table.'],
  ['9 or fewer players', 'Use a single table with 2 league rounds + final.'],
  ['Players leaving early', 'Team continues with remaining members or merges with another short team.'],
]
const ROLES = [
  '1 Lead — schedule & timekeeping',
  '1 Scorekeeper — enters table results',
  '2–3 Table Facilitators — monitor turn timers & count cards',
  '1 Floater — greets walk-ins & settles rule disputes',
]
const DISPUTES = [
  'Table facilitator checks the rules sheet and decides on the spot.',
  'If still disputed, the floater or lead makes the final call.',
  'The ruling stands for the session. If no clear rule applies, replay the turn.',
]

function Heading({ children }) {
  return <h3 className="mb-2 mt-6 font-display text-xl font-extrabold text-uno-yellow">{children}</h3>
}

export default function FullRules() {
  return (
    <div className="text-sm leading-relaxed text-white/90">
      <p className="text-ink-muted">Formal community tournament rules. Standard UNO rules apply alongside the turn and scoring rules below.</p>

      <div className="mt-4 grid grid-cols-3 divide-x divide-white/12 overflow-hidden rounded-2xl border border-white/15 bg-uno-black text-center">
        <div className="p-3">
          <p className="font-display text-2xl font-extrabold text-uno-green">3 pts</p>
          <p className="mt-0.5 text-[11px] font-semibold text-ink-muted">Went out 1st</p>
        </div>
        <div className="p-3">
          <p className="font-display text-2xl font-extrabold text-uno-yellow">2 pts</p>
          <p className="mt-0.5 text-[11px] font-semibold text-ink-muted">Fewest cards</p>
        </div>
        <div className="p-3">
          <p className="font-display text-2xl font-extrabold text-white">1 pt</p>
          <p className="mt-0.5 text-[11px] font-semibold text-ink-muted">Other teams</p>
        </div>
      </div>

      <Heading>Scoring</Heading>
      <ul className="list-disc space-y-1.5 pl-5">{SCORING.map((t) => <li key={t}>{t}</li>)}</ul>

      <Heading>Round Flow</Heading>
      <ol className="list-decimal space-y-1.5 pl-5">{FLOW.map((t) => <li key={t}>{t}</li>)}</ol>

      <Heading>Turn Rules</Heading>
      <ul className="list-disc space-y-1.5 pl-5">{TURNS.map((t) => <li key={t}>{t}</li>)}</ul>

      <Heading>Table Format Guide</Heading>
      <div className="overflow-hidden rounded-xl border border-white/15 bg-uno-black">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-white/12 bg-uno-elevated text-ink-muted">
            <tr>
              <th className="px-3 py-2 font-bold">Players</th>
              <th className="px-3 py-2 font-bold">Teams</th>
              <th className="px-3 py-2 font-bold">Tables</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/10">
            {FORMAT.map(([p, t, tb]) => (
              <tr key={p}>
                <td className="px-3 py-2 font-bold text-white">{p}</td>
                <td className="px-3 py-2 text-ink-muted">{t}</td>
                <td className="px-3 py-2 text-ink-muted">{tb}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Heading>Walk-Ins &amp; Adjustments</Heading>
      <dl className="divide-y divide-white/10 rounded-xl border border-white/15 bg-uno-black px-3.5">
        {WALKIN.map(([s, a]) => (
          <div key={s} className="py-2.5">
            <dt className="font-bold text-white">{s}</dt>
            <dd className="mt-0.5 text-ink-muted">{a}</dd>
          </div>
        ))}
      </dl>

      <Heading>Volunteer Roles</Heading>
      <ul className="list-disc space-y-1 pl-5 text-ink-muted">{ROLES.map((t) => <li key={t}>{t}</li>)}</ul>

      <Heading>Settling Disputes</Heading>
      <ol className="list-decimal space-y-1 pl-5 text-ink-muted">{DISPUTES.map((t) => <li key={t}>{t}</li>)}</ol>
    </div>
  )
}
