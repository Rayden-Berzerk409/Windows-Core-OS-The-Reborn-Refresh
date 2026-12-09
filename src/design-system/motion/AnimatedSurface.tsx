import {
  AnimatePresence,
  motion,
} from 'motion/react'

import type {
  CSSProperties,
  ReactNode,
} from 'react'

import {
  motionPresets,
} from './motion.presets'

import type {
  MotionPresetName,
} from './motion.presets'

import {
  resolveMotionTransition,
} from './motion.timing'

interface AnimatedSurfaceProps {
  children: ReactNode

  visible: boolean

  reducedMotion: boolean

  preset?: MotionPresetName

  className?: string

  style?: CSSProperties
}

export function AnimatedSurface({
  children,
  visible,
  reducedMotion,
  preset = 'fade',
  className,
  style,
}: AnimatedSurfaceProps) {
  const variants = motionPresets[preset]

  const transition = resolveMotionTransition(
    preset,
    reducedMotion,
  )

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={
            reducedMotion ? false : 'hidden'
          }
          animate="visible"
          exit="hidden"
          variants={variants}
          transition={transition}
          className={className}
          style={style}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  )
}
