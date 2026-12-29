import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ShareScreenPerson28Regular, ShareScreenStop24Regular } from '@fluentui/react-icons'

import { useSystemStore } from '../../../core/state/system.store'
import { useKeepAwake } from '../core/aruba.hooks'
import { Frame } from '../desktop/Frame'

/* Miracast receiver. What it shows is a real window of the visitor, chosen in
   the browser and never sent anywhere. */
export function ConnectApp() {
  const { t } = useTranslation('aruba')
  const room = useSystemStore(state => state.deviceName)
  const video = useRef<HTMLVideoElement>(null)
  const [stream, setStream] = useState<MediaStream | null>(null)
  const [failed, setFailed] = useState(false)

  useKeepAwake(stream !== null)

  useEffect(() => {
    if (!stream || !video.current) return
    video.current.srcObject = stream
    const [track] = stream.getVideoTracks()
    const end = () => setStream(null)
    track.addEventListener('ended', end)
    return () => {
      track.removeEventListener('ended', end)
      stream.getTracks().forEach(item => item.stop())
    }
  }, [stream])

  async function project() {
    setFailed(false)
    try { setStream(await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false })) } catch { setFailed(true) }
  }

  return <Frame app="connect" tools={stream && <button type="button" className="aruba-frame-save" onClick={() => setStream(null)}><ShareScreenStop24Regular />{t('connect.stop')}</button>}>
    {stream ? <video ref={video} className="aruba-projection" autoPlay muted playsInline />
      : <div className="aruba-connect">
        <ShareScreenPerson28Regular />
        <h1>{t('connect.title', { room })}</h1>
        <p>{t('connect.body')}</p>
        <ol><li>{t('connect.step1')}</li><li>{t('connect.step2', { room })}</li><li>{t('connect.step3')}</li></ol>
        <button type="button" data-primary onClick={() => { void project() }}>{t('connect.try')}</button>
        <small>{t('connect.privacy')}</small>
        {failed && <p role="status">{t('connect.failed')}</p>}
      </div>}
  </Frame>
}
