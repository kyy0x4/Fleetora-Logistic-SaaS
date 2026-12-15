import * as React from 'react'
import { motion, useReducedMotion } from 'motion/react'

/** Animasi masuk halus per div saat halaman dibuka (stagger via `index`).
 *  Hanya transform+opacity — tanpa layout shift; mati untuk reduced-motion. */
export function Reveal({
  index = 0,
  className,
  style,
  children,
}: {
  index?: number
  className?: string
  style?: React.CSSProperties
  children: React.ReactNode
}) {
  const prefersReducedMotion = useReducedMotion()
  return (
    <motion.div
      className={className}
      style={{ minWidth: 0, ...style }}
      initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: prefersReducedMotion ? 0.01 : 0.35,
        delay: prefersReducedMotion ? 0 : Math.min(index, 8) * 0.06,
        ease: [0.22, 1, 0.36, 1],
      }}
    >
      {children}
    </motion.div>
  )
}
