
import type { ReactNode } from 'react'

import { MotionConfig } from 'motion/react'

interface MotionProviderProps {
  children: ReactNode
  reducedMotion: boolean
}

export function MotionProvider({
  children,
  reducedMotion,
}: MotionProviderProps) {
  return (
    <MotionConfig
      reducedMotion={
        reducedMotion ? 'always' : 'never'
      }
      transition={{
        duration: reducedMotion ? 0 : 0.32,
        ease: [0.16, 1, 0.3, 1],
      }}
    >
      {children}
    </MotionConfig>
  )
}
