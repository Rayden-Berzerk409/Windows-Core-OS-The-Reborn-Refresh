import { useEffect, useRef } from 'react'

import impulse from '../../../assets/shells/scarlett/wallpapers/impulse.mp4'

/* The living background: one film shared by the profiles and the home, so that
   it never restarts between them. It rests behind a game or another shell. */
export function Backdrop({ running, onError }: { running: boolean; onError: () => void }) {
  const film = useRef<HTMLVideoElement>(null)
  useEffect(() => {
    const video = film.current
    if (!video) return
    if (running) video.play().catch(() => undefined)
    else video.pause()
  }, [running])
  return <video ref={film} className="sc-backdrop" src={impulse} preload="auto" muted loop playsInline disablePictureInPicture aria-hidden="true" onError={onError} />
}
