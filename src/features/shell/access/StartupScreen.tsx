import { useCallback, useEffect, useRef, useState } from 'react'

import { useSystemStore } from '../../../core/state/system.store'
import { useDesktopStore } from '../core/desktop.store'
import { shellAssets, shellIcon } from '../core/shell.assets'

/* Reference: the last frame fades to black and stays there for a moment
   before the lock screen appears. */
const BLACKOUT = 1580
const FALLBACK = 14000

/* Windows 10X boot animation with its original sound. */
export function StartupScreen({ reducedMotion }: { reducedMotion: boolean }) {
  const finish = useSystemStore(state => state.finishShellStartup)
  const video = useRef<HTMLVideoElement>(null)
  const [ended, setEnded] = useState(false)
  const end = useCallback(() => setEnded(true), [])

  // Ready before the lock screen, so that its entrance starts smoothly.
  useEffect(() => {
    for (const source of [shellAssets.wallpaper, shellAssets.blurredWallpaper]) {
      const image = new Image()
      image.src = source
      image.decode().catch(() => undefined)
    }
  }, [])

  useEffect(() => {
    const player = video.current
    const timer = window.setTimeout(end, reducedMotion ? 1800 : FALLBACK)
    let unmute: (() => void) | null = null

    if (player) {
      player.volume = useDesktopStore.getState().volume / 100
      player.play().catch(() => {
        // Without a previous click the browser only allows it muted;
        // the first interaction brings the sound back.
        player.muted = true
        unmute = () => { player.muted = false }
        window.addEventListener('pointerdown', unmute, { once: true })
        player.play().catch(() => undefined)
      })
    }

    return () => {
      window.clearTimeout(timer)
      if (unmute) window.removeEventListener('pointerdown', unmute)
    }
  }, [end, reducedMotion])

  useEffect(() => {
    if (!ended) return
    const timer = window.setTimeout(finish, BLACKOUT)
    return () => window.clearTimeout(timer)
  }, [ended, finish])

  return (
    <div className="x10-startup">
      {reducedMotion
        ? <img src={shellIcon('start-active')} alt="" />
        : <video ref={video} src={shellAssets.startupVideo} preload="auto"
            playsInline disablePictureInPicture onEnded={end} onError={end} />}
      {ended && <div className="x10-startup-end" />}
    </div>
  )
}
