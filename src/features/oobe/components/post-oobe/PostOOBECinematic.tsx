import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useSystemEnvironment } from '../../../../core/services/useSystemEnvironment'
import { useSystemStore } from '../../../../core/state/system.store'
import { WindowsLoadingRing } from '../../../boot/components/WindowsLoadingRing'

import { getOOBECinematics } from '../../../../assets/oobe/oobe-cinematics'
import {
  getPostOOBETimeline,
  resolvePostOOBEFrame,
  type PostOOBECue,
  type PostOOBEStage,
} from './post-oobe.timeline'
import '../../../boot/BootExperience.css'
import './PostOOBECinematic.css'

/** Longest wait for the last focus loop before continuing without it. */
const HANDOVER_GRACE_MS = 2000

interface View {
  stage: PostOOBEStage
  cue: PostOOBECue | null
}

export function PostOOBECinematic({
  onComplete,
}: {
  onComplete: () => void
}) {
  const { t } = useTranslation('oobe')
  const mode = useSystemStore(state => state.preferences.experienceMode)
  const shell = useSystemStore(state => state.setupEdition.installationTarget)
  const { focus: focusSource, reveal: revealSource } = getOOBECinematics(shell)
  const { reducedMotion } = useSystemEnvironment()
  const artRef = useRef<HTMLDivElement>(null)
  const cueRef = useRef<HTMLDivElement>(null)
  const warningRef = useRef<HTMLParagraphElement>(null)
  const focusRef = useRef<HTMLVideoElement>(null)
  const revealRef = useRef<HTMLVideoElement>(null)
  const [view, setView] = useState<View>({ stage: 'intro', cue: 'moment' })

  useEffect(() => {
    const timeline = getPostOOBETimeline(mode)
    const focus = focusRef.current
    const reveal = revealRef.current
    const broken = new Set<HTMLVideoElement>()

    let request = 0
    let previous: number | null = null
    let time = 0
    let held = 0
    let loops = 0
    let lastPosition = 0
    let playing: HTMLVideoElement | null = null
    let stage: PostOOBEStage = 'intro'

    function play(video: HTMLVideoElement | null, rate: number) {
      playing = video
      if (!video) return
      video.currentTime = 0
      video.playbackRate = rate
      // Without video the phrases continue over the still background.
      video.play().catch(() => broken.add(video))
    }

    /** The reveal begins exactly where the last focus loop ends. */
    function focusFinished() {
      return !focus || broken.has(focus) || focus.error !== null ||
        focus.ended || held >= HANDOVER_GRACE_MS
    }

    function step(now: number) {
      const delta = previous === null ? 0 : now - previous
      previous = now
      time += delta

      if (stage === 'focus' && focus) {
        if (focus.currentTime < lastPosition) loops += 1
        lastPosition = focus.currentTime
        focus.loop = loops < timeline.focusCycles - 1
      }

      if (stage !== 'reveal' && time >= timeline.revealAt && !focusFinished()) {
        held += delta
        time = timeline.revealAt - 1
      }

      // Each clip starts exactly with its phrase, even after a slow frame.
      if (stage === 'intro' && time >= timeline.focusAt) {
        stage = 'focus'
        time = timeline.focusAt
        play(focus, timeline.focusRate)
      } else if (stage === 'focus' && time >= timeline.revealAt) {
        stage = 'reveal'
        time = timeline.revealAt
        play(reveal, timeline.revealRate)
      }

      const frame = resolvePostOOBEFrame(timeline, time)

      if (cueRef.current) cueRef.current.style.opacity = `${frame.cueOpacity}`
      if (warningRef.current) warningRef.current.style.opacity = `${frame.warningOpacity}`
      if (artRef.current) artRef.current.style.opacity = `${frame.artOpacity}`

      setView(current =>
        current.stage === frame.stage && current.cue === frame.cue
          ? current : { stage: frame.stage, cue: frame.cue },
      )

      if (time >= timeline.endAt) onComplete()
      else request = requestAnimationFrame(step)
    }

    // A hidden tab pauses the sequence: text and video resume together.
    function synchronizeVisibility() {
      previous = null
      if (!playing || playing.ended) return
      if (document.hidden) playing.pause()
      else void playing.play().catch(() => undefined)
    }

    document.addEventListener('visibilitychange', synchronizeVisibility)
    request = requestAnimationFrame(step)

    return () => {
      cancelAnimationFrame(request)
      document.removeEventListener('visibilitychange', synchronizeVisibility)
      focus?.pause()
      reveal?.pause()
    }
  }, [mode, reducedMotion, onComplete])

  return (
    <section
      className="wcos-post-oobe"
      data-stage={view.stage}
      data-shell={shell}
      data-reduced-motion={reducedMotion}
    >
      <div ref={artRef} className="wcos-post-oobe-art" aria-hidden="true">
        {!reducedMotion && (
          <>
            <video ref={focusRef} src={focusSource} data-clip="focus"
              preload="auto" muted playsInline disablePictureInPicture />
            <video ref={revealRef} src={revealSource} data-clip="reveal"
              preload="auto" muted playsInline disablePictureInPicture />
          </>
        )}
      </div>

      <div className="wcos-post-oobe-copy" data-cue={view.cue ?? undefined}>
        <div ref={cueRef} className="wcos-post-oobe-cue" role="status">
          {view.cue === 'moment' && (
            <WindowsLoadingRing reducedMotion={reducedMotion} />
          )}
          {view.cue && <p>{t(`postOOBE.${view.cue}`)}</p>}
        </div>

        <p
          ref={warningRef}
          className="wcos-post-oobe-warning"
          hidden={view.stage !== 'focus'}
        >
          {t('postOOBE.warning')}
        </p>
      </div>
    </section>
  )
}
