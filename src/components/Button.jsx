// Razor-sharp tactile hard-offset pill buttons in the Black UNO palette (zero blur, single crisp border).

const SIZES = {
  sm: 'h-9 px-4 text-[11px] gap-1.5 rounded-full',
  md: 'h-10 px-5 text-xs gap-2 rounded-full',
  lg: 'h-12 px-6 text-xs sm:text-[13px] gap-2 rounded-full',
}

const VARIANTS = {
  // Crisp white pill with UNO Yellow hard offset shadow
  primary: 'bg-white text-uno-black border-2 border-white shadow-[3px_3px_0_0_#FFDE00] hover:-translate-x-[1px] hover:-translate-y-[1px] hover:shadow-[4px_4px_0_0_#FFDE00] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0_0_#FFDE00]',
  // Iconic UNO Yellow pill with crisp white hard offset shadow
  yellow: 'bg-uno-yellow text-uno-black border-2 border-uno-yellow shadow-[3px_3px_0_0_#FFFFFF] hover:-translate-x-[1px] hover:-translate-y-[1px] hover:shadow-[4px_4px_0_0_#FFFFFF] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0_0_#FFFFFF]',
  // Bold UNO Red tactile pill with white offset shadow
  solid: 'bg-uno-red text-white border-2 border-white shadow-[3px_3px_0_0_#FFFFFF] hover:-translate-x-[1px] hover:-translate-y-[1px] hover:shadow-[4px_4px_0_0_#FFFFFF] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0_0_#FFFFFF]',
  // Bold UNO Green confirm pill with white offset shadow
  success: 'bg-uno-green text-white border-2 border-white shadow-[3px_3px_0_0_#FFFFFF] hover:-translate-x-[1px] hover:-translate-y-[1px] hover:shadow-[4px_4px_0_0_#FFFFFF] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0_0_#FFFFFF]',
  // Dark elevated pill with crisp white border & offset
  secondary: 'bg-uno-elevated text-white border-2 border-white/85 shadow-[3px_3px_0_0_rgba(255,255,255,0.28)] hover:-translate-x-[1px] hover:-translate-y-[1px] hover:border-white hover:shadow-[4px_4px_0_0_rgba(255,255,255,0.4)] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0_0_rgba(255,255,255,0.28)]',
  // Quiet outline pill with subtle tactile snap
  ghost: 'bg-uno-black text-white/90 border border-white/30 shadow-[2px_2px_0_0_rgba(255,255,255,0.16)] hover:border-white/75 hover:text-white active:translate-x-[1px] active:translate-y-[1px] active:shadow-none',
  // Destructive tactile UNO Red outline pill
  danger: 'bg-uno-red/18 text-[#FF8A8E] border-2 border-uno-red shadow-[3px_3px_0_0_rgba(237,28,36,0.45)] hover:-translate-x-[1px] hover:-translate-y-[1px] hover:bg-uno-red/28 active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0_0_rgba(237,28,36,0.45)]',
}

export default function Button({
  variant = 'primary',
  size = 'md',
  type = 'button',
  className = '',
  children,
  ...props
}) {
  return (
    <button
      type={type}
      className={`inline-flex cursor-pointer items-center justify-center whitespace-nowrap font-mono font-bold uppercase tracking-[0.09em] transition-all duration-100 select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uno-yellow disabled:pointer-events-none disabled:opacity-40 disabled:shadow-none ${SIZES[size] ?? SIZES.md} ${VARIANTS[variant] ?? VARIANTS.primary} ${className}`}
      {...props}
    >
      {children}
    </button>
  )
}
