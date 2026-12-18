import { motion } from 'framer-motion'
import { cardSnap } from '../lib/motion'

// Razor-sharp tactile cardstock-stack buttons (crisp ink/white border + hard 3px offset bottom edge, zero blur).
// Enhanced with Framer Motion cardSnap spring micro-physics (hover lift y: -2, press y: 1, scale: 0.985).

const SIZES = {
  sm: 'h-9 px-4 text-[11px] gap-1.5 rounded-full',
  md: 'h-10 px-5 text-xs gap-2 rounded-full',
  lg: 'h-12 px-6 text-xs sm:text-[13px] gap-2 rounded-full',
}

const VARIANTS = {
  // Crisp white pill with matte UNO Yellow hard offset cardstock stack
  primary: 'bg-white text-uno-black border-2 border-white border-b-[3px] shadow-[3px_3px_0_0_#F5C400] hover:shadow-[4px_5px_0_0_#F5C400] active:shadow-[1px_1px_0_0_#F5C400]',
  // Matte UNO Yellow pill with crisp white hard offset cardstock edge
  yellow: 'bg-uno-yellow text-[#18181B] border-2 border-[#18181B] border-b-[3px] shadow-[3px_3px_0_0_#FFFFFF] hover:shadow-[4px_5px_0_0_#FFFFFF] active:shadow-[1px_1px_0_0_#FFFFFF]',
  // Matte UNO Red tactile pill with crisp white offset edge
  solid: 'bg-uno-red text-white border-2 border-white border-b-[3px] shadow-[3px_3px_0_0_#FFFFFF] hover:shadow-[4px_5px_0_0_#FFFFFF] active:shadow-[1px_1px_0_0_#FFFFFF]',
  // Matte UNO Green confirm pill with crisp white offset edge
  success: 'bg-uno-green text-white border-2 border-white border-b-[3px] shadow-[3px_3px_0_0_#FFFFFF] hover:shadow-[4px_5px_0_0_#FFFFFF] active:shadow-[1px_1px_0_0_#FFFFFF]',
  // Dark elevated pill with crisp white border & offset
  secondary: 'bg-uno-elevated text-white border-2 border-white/85 border-b-[3px] shadow-[3px_3px_0_0_rgba(255,255,255,0.28)] hover:border-white hover:shadow-[4px_5px_0_0_rgba(255,255,255,0.42)] active:shadow-[1px_1px_0_0_rgba(255,255,255,0.28)]',
  // Quiet outline pill with subtle tactile snap
  ghost: 'bg-uno-black text-white/90 border border-white/30 border-b-2 shadow-[2px_2px_0_0_rgba(255,255,255,0.16)] hover:border-white/75 hover:text-white active:shadow-none',
  // Destructive tactile UNO Red outline pill
  danger: 'bg-uno-red/18 text-[#FF8A8E] border-2 border-uno-red border-b-[3px] shadow-[3px_3px_0_0_rgba(217,48,37,0.45)] hover:bg-uno-red/28 hover:shadow-[4px_5px_0_0_rgba(217,48,37,0.55)] active:shadow-[1px_1px_0_0_rgba(217,48,37,0.45)]',
}

export default function Button({
  variant = 'primary',
  size = 'md',
  type = 'button',
  className = '',
  disabled = false,
  children,
  ...props
}) {
  return (
    <motion.button
      type={type}
      disabled={disabled}
      whileHover={disabled ? undefined : { y: -2 }}
      whileTap={disabled ? undefined : { y: 1, scale: 0.985 }}
      transition={cardSnap}
      className={`inline-flex cursor-pointer items-center justify-center whitespace-nowrap font-mono font-bold uppercase tracking-[0.09em] transition-colors duration-150 select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uno-yellow disabled:pointer-events-none disabled:opacity-40 disabled:shadow-none ${SIZES[size] ?? SIZES.md} ${VARIANTS[variant] ?? VARIANTS.primary} ${className}`}
      {...props}
    >
      {children}
    </motion.button>
  )
}
