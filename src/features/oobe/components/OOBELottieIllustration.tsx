import { useEffect, useRef } from 'react'


import lottie, { type AnimationItem } from 'lottie-web'

/* Kept as text: lottie-web modifies the object it receives. */
const sourceCache = new Map<string, string>()

async function loadSource(src: string): Promise<string> {
  const cached = sourceCache.get(src)
  if (cached) return cached

  const response = await fetch(src)
  if (!response.ok) throw new Error(`HTTP ${response.status}`)

  const text = await response.text()
  sourceCache.set(src, text)
  return text
}

/* Consecutive screens that share an illustration do not replay it. */
let lastPlayedSource: string | null = null

interface OOBELottieIllustrationProps {
src: string
/* Replaces the picture placeholder of the animation. */
picture?: string
reducedMotion: boolean
onError: () => void
}

export function OOBELottieIllustration({
src,
picture,
reducedMotion,
onError,
}: OOBELottieIllustrationProps) {
const containerRef = useRef<HTMLDivElement>(null)

useEffect(() => {
let cancelled = false
let animation: AnimationItem | undefined

function play(text: string) {
const container = containerRef.current

if (cancelled || !container) return

const animationData = JSON.parse(text)

if (picture) {
for (const asset of animationData.assets) {
if (asset.p) Object.assign(asset, { u: '', p: picture, e: 1 })
}
}

const item = lottie.loadAnimation({
container,
renderer: 'svg',
loop: false,
autoplay: false,
animationData,
rendererSettings: {
preserveAspectRatio: 'xMidYMid meet',
},
})

animation = item

if (reducedMotion || lastPlayedSource === src) {
item.goToAndStop(119, true)
return
}

item.addEventListener('complete', () => {
lastPlayedSource = src
})

item.playSegments([0, 120], true)
}

loadSource(src)
.then(play)
.catch(() => {
if (!cancelled) onError()
})

return () => {
cancelled = true
animation?.destroy()
}
}, [src, picture, reducedMotion, onError])

return (
<div
      ref={containerRef}
      className="wcos-oobe-lottie"
      aria-hidden="true"
    />
)
}