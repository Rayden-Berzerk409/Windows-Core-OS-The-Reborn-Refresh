
import { useState } from 'react'
import type { ReactNode } from 'react'

import {
  useSystemAccessibility,
} from '../../../design-system/accessibility/useSystemAccessibility'

export interface OOBEIllustrationAsset {
  type: 'image' | 'video'
  src: string
  staticSrc?: string
  animated?: boolean
}

interface OOBEIllustrationHostProps {
  asset?: OOBEIllustrationAsset
  fallback?: ReactNode
}

export function OOBEIllustrationHost({
  asset,
  fallback,
}: OOBEIllustrationHostProps) {
  const { prefersReducedMotion } =
    useSystemAccessibility()

  const [failedSource, setFailedSource] =
    useState<string | null>(null)

  const source = asset
    ? prefersReducedMotion &&
      (asset.type === 'video' || asset.animated)
      ? asset.staticSrc
      : asset.src
    : undefined

  const showVideo =
    asset?.type === 'video' &&
    !prefersReducedMotion

  return (
    <div
      className="wcos-oobe-illustration"
      aria-hidden="true"
    >
      {!source || failedSource === source ? (
        <div className="wcos-oobe-illustration-fallback">
          {fallback}
        </div>
      ) : showVideo ? (
        <video
          key={source}
          src={source}
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
          onError={() => setFailedSource(source)}
        />
      ) : (
        <img
          key={source}
          src={source}
          alt=""
          draggable={false}
          onError={() => setFailedSource(source)}
        />
      )}
    </div>
  )
}
