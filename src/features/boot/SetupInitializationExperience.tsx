import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { BootSession } from '../../core/boot/boot.types'
import type { GraphicsQuality } from '../../core/types/system.types'
import { setupAssets } from '../../assets/setup.assets'
import { initializationAssets } from '../../assets/boot/initialization.assets'
import { WindowsLoadingRing } from './components/WindowsLoadingRing'
import './BootExperience.css'
import './SetupInitializationExperience.css'

const loadingStartSeconds = 3.75
const stallTimeoutMs = 5000
const playbackLimitMs = 20000

type PlaybackState = 'playing' | 'hold' | 'fallback'

export function SetupInitializationExperience({ quality, mode, reducedMotion, onComplete, embedded = false }: {
  embedded?: boolean
  quality: GraphicsQuality
  mode: BootSession['mode']
  reducedMotion: boolean
  onComplete: () => void
}) {
  const { t } = useTranslation('setup')
  const videoRef = useRef<HTMLVideoElement>(null)
  const [playback, setPlayback] = useState<PlaybackState>(reducedMotion ? 'fallback' : 'playing')
  const [loadingVisible, setLoadingVisible] = useState(false)
  const [exiting, setExiting] = useState(false)
  const showLoading = loadingVisible || playback !== 'playing'

  useEffect(() => {
    if (playback !== 'playing') return
    const video = videoRef.current
    if (!video) return
    let cancelled = false
    let frame = 0
    let lastTime = video.currentTime
    const start = performance.now()
    let lastProgress = start
    const fallback = () => { if (!cancelled) setPlayback('fallback') }
    let loadingRevealed = video.currentTime >= loadingStartSeconds
    const sample = () => {
      if (cancelled) return
      if (!loadingRevealed && video.currentTime >= loadingStartSeconds) {
        loadingRevealed = true
        setLoadingVisible(true)
      }
      if (video.ended) { setPlayback('hold'); return }
      frame = requestAnimationFrame(sample)
    }
    const watchdog = window.setInterval(() => {
      const now = performance.now()
      if (video.currentTime !== lastTime) {
        lastTime = video.currentTime
        lastProgress = now
      }
      if (video.ended) setPlayback('hold')
      else if (now - lastProgress >= stallTimeoutMs || now - start >= playbackLimitMs) fallback()
    }, 250)
    if (video.error) fallback()
    else void video.play().catch(fallback)
    frame = requestAnimationFrame(sample)
    return () => {
      cancelled = true
      cancelAnimationFrame(frame)
      window.clearInterval(watchdog)
    }
  }, [playback])

  useEffect(() => {
    if (playback === 'playing') return
    const holdMs = mode === 'authentic' ? 3000 : 500
    const timer = window.setTimeout(() => setExiting(true), holdMs)
    return () => window.clearTimeout(timer)
  }, [playback, mode])

  useEffect(() => {
    if (!exiting) return
    const timer = window.setTimeout(onComplete, reducedMotion ? 0 : 200)
    return () => window.clearTimeout(timer)
  }, [exiting, onComplete, reducedMotion])

  return <section className="wcos-setup-initialization" data-reduced-motion={reducedMotion} data-exiting={exiting} data-embedded={embedded}>
    {!embedded && <div className="wcos-setup-environment-background wcos-initialization-background"
      style={{ backgroundImage: `url("${setupAssets.wallpapers[quality]}")` }} aria-hidden="true" />}
    <div className="wcos-initialization-canvas">
      {playback === 'fallback' ? (
        <img className="wcos-initialization-media" src={initializationAssets.staticBrand}
          alt="Windows Core OS – The Reborn" />
      ) : (
        <video ref={videoRef} className="wcos-initialization-media"
          src={initializationAssets.videos[quality]} muted playsInline preload="auto"
          aria-label="Windows Core OS – The Reborn"
          onEnded={() => setPlayback(state => state === 'playing' ? 'hold' : state)}
          onError={() => setPlayback('fallback')} />
      )}
      {showLoading && <div className="wcos-initialization-loading" role="status">
        <WindowsLoadingRing reducedMotion={reducedMotion} />
        <p>{t('initialization.message')}</p>
      </div>}
    </div>
  </section>
}
