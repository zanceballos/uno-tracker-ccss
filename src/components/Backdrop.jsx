// Subtle rotated UNO playing cards peeking cleanly from the four corners of the matte black table.
const CORNER_CARDS = [
  { pos: '-left-10 -top-6 rotate-12', bg: 'bg-uno-red/22', symbol: '7', text: 'text-uno-red/50' },
  { pos: '-right-10 top-24 -rotate-12', bg: 'bg-uno-yellow/20', symbol: '⇄', text: 'text-uno-yellow/50' },
  { pos: '-bottom-10 -left-8 -rotate-12', bg: 'bg-uno-green/22', symbol: '+2', text: 'text-uno-green/50' },
  { pos: '-bottom-10 -right-8 rotate-12', bg: 'bg-uno-blue/24', symbol: '⊘', text: 'text-uno-blue/50' },
]

export default function Backdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
      {CORNER_CARDS.map((card) => (
        <div
          key={card.symbol}
          className={`absolute flex h-52 w-36 flex-col justify-between rounded-[22px] border-[3px] border-white/12 p-3 ${card.pos} ${card.bg}`}
        >
          <span className={`font-display text-xl font-extrabold leading-none ${card.text}`}>{card.symbol}</span>
          <span className="mx-auto flex h-24 w-20 -rotate-12 items-center justify-center rounded-[50%] border-2 border-white/12">
            <span className={`font-display text-3xl font-extrabold ${card.text}`}>{card.symbol}</span>
          </span>
          <span className={`self-end font-display text-xl font-extrabold leading-none ${card.text}`}>{card.symbol}</span>
        </div>
      ))}
    </div>
  )
}
