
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
  const { firstExperience, enlarged } = getOOBECinematics(
    useSystemStore(state => state.setupEdition.installationTarget),
  )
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

    video.play().catch(() => {
      if (!cancelled) {
        setRequiresInteraction(true)
      }
    })

    return () => {
      cancelled = true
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
