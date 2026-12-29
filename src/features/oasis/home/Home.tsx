import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'

import { CalendarApp } from '../apps/CalendarApp'
import { FeedbackApp } from '../apps/FeedbackApp'
import { GuidesApp } from '../apps/GuidesApp'
import { HologramsApp } from '../apps/HologramsApp'
import { MailApp } from '../apps/MailApp'
import { OasisEdge } from '../apps/OasisEdge'
import { PhotosApp } from '../apps/PhotosApp'
import { SettingsApp } from '../apps/SettingsApp'
import { TipsApp } from '../apps/TipsApp'
import { useOasisStore, type OasisAppId, type Slate as SlateData } from '../core/oasis.store'
import { stopListening } from '../core/voice'
import { useFollow } from '../world/anchors'
import { endVideo } from '../xr/capture'
import { HologramBar } from './HologramBar'
import { Slate } from './Slate'
import { StartMenu } from './StartMenu'

const apps: Record<Exclude<OasisAppId, 'edge'>, () => React.JSX.Element> = {
  holograms: HologramsApp, guides: GuidesApp, photos: PhotosApp, settings: SettingsApp, mail: MailApp, calendar: CalendarApp, feedback: FeedbackApp, tips: TipsApp,
}
function OpenApp({ slate, front }: { slate: SlateData; front: boolean }) {
  if (slate.app === 'edge') return <OasisEdge slate={slate} front={front} />
  const App = apps[slate.app]
  return <Slate slate={slate} front={front}><App /></Slate>
}

function Notice({ text }: { text: string }) {
  const { t } = useTranslation('oasis')
  const element = useFollow<HTMLParagraphElement>('notice', { distance: 1.3, lower: -.3, slack: .1 })
  useEffect(() => {
    const timer = window.setTimeout(() => useOasisStore.getState().tell(null), 4200)
    return () => window.clearTimeout(timer)
  }, [])
  return <p ref={element} className="oa-panel oa-notice" role="status">{t(text, { defaultValue: text })}</p>
}

/* The windows and the orders of the signed-in visitor. */
export function Home() {
  const slates = useOasisStore(state => state.slates)
  const start = useOasisStore(state => state.start)
  const selected = useOasisStore(state => state.selected)
  const notice = useOasisStore(state => state.notice)
  const top = slates.reduce((high, item) => Math.max(high, item.order), 0)
  useEffect(() => () => { stopListening(); endVideo() }, [])
  return <>
    {slates.map(slate => <OpenApp key={slate.app} slate={slate} front={slate.order === top && start === 'closed'} />)}
    {selected !== null && <HologramBar key={selected} id={selected} />}
    {start !== 'closed' && <StartMenu />}
    {notice && <Notice key={notice.id} text={notice.text} />}
  </>
}
