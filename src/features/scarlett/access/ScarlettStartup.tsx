import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'

import startupFilm from '../../../assets/shells/scarlett/Xbox_Startup.mp4'
import { useSystemStore } from '../../../core/state/system.store'
import { useDesktopStore } from '../../shell/core/desktop.store'
import { useScarlettStore } from '../core/scarlett.store'

const finish = () => { useSystemStore.getState().finishShellStartup() }
const LIMIT = 13_000
/* The film stops on the logo, which fades before the profiles appear. */
const FADE = 550

/* The startup of Xbox Series X|S. Express goes straight to the logo. */
export function ScarlettStartup({ reducedMotion }: { reducedMotion: boolean }) {
  const { t } = useTranslation('scarlett')
  const express = useSystemStore(state => state.preferences.experienceMode === 'express')
  const chime = useScarlettStore(state => state.chime)
  const [ended, setEnded] = useState(false)
  const film = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    const video = film.current
    // A film that cannot be shown never holds the console.
    const timer = window.setTimeout(finish, reducedMotion ? 2000 : LIMIT)
    if (video) {
      const { volume } = useDesktopStore.getState()
      video.volume = volume / 100
      video.muted = !chime || !volume
      if (reducedMotion) video.currentTime = 7
      else {
        if (express) video.currentTime = 2.4
        video.play().catch(() => {
          video.muted = true
          video.play().catch(() => undefined)
        })
      }
    }
    return () => window.clearTimeout(timer)
  }, [chime, express, reducedMotion])

  useEffect(() => {
    if (!ended) return
    const timer = window.setTimeout(finish, FADE)
    return () => window.clearTimeout(timer)
  }, [ended])

  return (
    <div className="sc-startup" data-ended={ended} role="status" aria-label={t('access.starting')}>
      <video ref={film} src={startupFilm} preload="auto" playsInline disablePictureInPicture onEnded={() => setEnded(true)} onError={finish} />
    </div>
  )
}
