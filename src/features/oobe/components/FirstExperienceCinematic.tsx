
import { useEffect, useRef, useState } from 'react'
import { getOOBECinematics } from '../../../assets/oobe/oobe-cinematics'
import { useSystemStore } from '../../../core/state/system.store'
import './FirstExperienceCinematic.css'

interface FirstExperienceCinematicProps {
  onComplete: () => void
}

export function FirstExperienceCinematic({
  onComplete,
}: FirstExperienceCinematicProps) {
  const shell = useSystemStore(state => state.setupEdition.installationTarget)
  const { firstExperience, enlarged } = getOOBECinematics(shell)
  const videoRef = useRef<HTMLVideoElement>(null)
  const completedRef = useRef(false)
  const [requiresInteraction, setRequiresInteraction] = useState(false)

  function complete() {
    if (completedRef.current) return

    completedRef.current = true
    onComplete()
  }

  useEffect(() => {
    const video = videoRef.current

    if (!video) return

    let cancelled = false

    // Right after a reload the browser only allows it muted; the first
    // interaction brings the sound back.
    const unmute = () => { video.muted = false }

    video.play().catch(() => {
      if (cancelled) return
      video.muted = true
      window.addEventListener('pointerdown', unmute, { once: true })
      video.play().catch(() => {
        if (!cancelled) setRequiresInteraction(true)
      })
    })

    return () => {
      cancelled = true
      window.removeEventListener('pointerdown', unmute)
    }
  }, [])

  async function resumePlayback() {
    const video = videoRef.current

    if (!video) return

    try {
      await video.play()
      setRequiresInteraction(false)
    } catch {
      setRequiresInteraction(true)
    }
  }

  return (
    <div className="wcos-first-experience-cinematic">
      <video
        ref={videoRef}
        className="wcos-first-experience-video"
        data-enlarged={enlarged}
        data-shell={shell}
        src={firstExperience}
        preload="auto"
        playsInline
        onEnded={complete}
        onError={complete}
      />

      {requiresInteraction && (
        <div className="wcos-cinematic-playback-fallback">
          <button onClick={resumePlayback}>
            Continue
          </button>

          <button onClick={complete}>
            Skip introduction
          </button>
        </div>
      )}
    </div>
  )
}
