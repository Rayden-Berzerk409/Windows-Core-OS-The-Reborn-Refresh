import { useCallback, useState } from 'react'
import type { ReactNode } from 'react'


import {
useSystemAccessibility,
} from '../../../design-system/accessibility/useSystemAccessibility'

import {
OOBELottieIllustration,
} from './OOBELottieIllustration'

export interface OOBEIllustrationAsset {
type: 'image' | 'video' | 'lottie'
src: string
staticSrc?: string
animated?: boolean
}

interface OOBEIllustrationHostProps {
asset?: OOBEIllustrationAsset
picture?: string
fallback?: ReactNode
}

export function OOBEIllustrationHost({
asset,
picture,
fallback,
}: OOBEIllustrationHostProps) {
const { prefersReducedMotion } =
useSystemAccessibility()

const [failedSource, setFailedSource] =
useState<string | null>(null)

const showLottie =
asset?.type === 'lottie'

const source = asset
? prefersReducedMotion &&
!showLottie &&
(asset.type === 'video' || asset.animated)
? asset.staticSrc
: asset.src
: undefined

const showVideo =
asset?.type === 'video' &&
!prefersReducedMotion

const handleError = useCallback(() => {
if (source) {
setFailedSource(source)
}
}, [source])

return (
<div
      className="wcos-oobe-illustration"
      aria-hidden="true"
    >
{!source || failedSource === source ? (
<div className="wcos-oobe-illustration-fallback">
{fallback}
</div>
) : showLottie ? (
<OOBELottieIllustration
          key={source}
          src={source}
          picture={picture}
          reducedMotion={prefersReducedMotion}
          onError={handleError}
        />
) : showVideo ? (
<video
          key={source}
          src={source}
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
          onError={handleError}
        />
) : (
<img
          key={source}
          src={source}
          alt=""
          draggable={false}
          onError={handleError}
        />
)}
</div>
)
}