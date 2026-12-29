import { useTranslation } from 'react-i18next'
import { ArrowMove24Regular, Cursor24Regular, HandDraw24Regular, HeadsetVr24Regular, Mic24Regular, Pin24Regular, Scan24Regular } from '@fluentui/react-icons'

const tips = [
  ['look', ArrowMove24Regular], ['start', Cursor24Regular], ['windows', Pin24Regular], ['holograms', HandDraw24Regular],
  ['scan', Scan24Regular], ['voice', Mic24Regular], ['headset', HeadsetVr24Regular],
] as const
export function TipsApp() {
  const { t } = useTranslation('oasis')
  return <div className="oa-page"><p className="oa-lead">{t('tips.intro')}</p>
    <ul className="oa-tips">{tips.map(([id, Icon]) => <li key={id}><Icon /><div><strong>{t(`tips.${id}.title`)}</strong><p>{t(`tips.${id}.body`)}</p></div></li>)}</ul></div>
}
