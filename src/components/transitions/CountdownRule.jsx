import { motion } from 'framer-motion'

/**
 * Razor-thin 2px countdown progress hairline sweeping cleanly via GPU `scaleX: 1 -> 0`
 * showing exact remaining time before an auto-dismissing alert clears.
 */
export default function CountdownRule({
  durationMs = 2400,
  tone = 'ink', // 'ink' | 'cream' | 'yellow'
  className = '',
}) {
  const track =
    tone === 'cream'
      ? 'bg-[#FAF8F2]/20'
      : tone === 'yellow'
        ? 'bg-[#18181B]/18'
        : 'bg-[#18181B]/12'
  const fill =
    tone === 'cream'
      ? 'bg-[#FAF8F2]'
      : tone === 'yellow'
        ? 'bg-[#18181B]'
        : 'bg-[#18181B]'

  return (
    <div aria-hidden="true" className={`h-[2px] w-full overflow-hidden ${track} ${className}`}>
      <motion.div
        initial={{ scaleX: 1 }}
        animate={{ scaleX: 0 }}
        transition={{ duration: Math.max(0.2, durationMs / 1000), ease: 'linear' }}
        style={{ transformOrigin: 'left' }}
        className={`h-full w-full ${fill}`}
      />
    </div>
  )
}
