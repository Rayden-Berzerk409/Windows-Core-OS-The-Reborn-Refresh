import { useTranslation } from 'react-i18next'
import { ArrowSync24Regular, Delete24Regular, Eraser24Regular, AddCircle24Regular, ArrowExpand24Regular, ArrowReset24Regular } from '@fluentui/react-icons'
import type { PartitionScreenAction, PartitionScreenProps } from './partition-screen.types'
const icons={refresh:ArrowSync24Regular,delete:Delete24Regular,format:Eraser24Regular,create:AddCircle24Regular,extend:ArrowExpand24Regular,reset:ArrowReset24Regular}
const actions:PartitionScreenAction[]=['refresh','delete','format','create','extend','reset']
export default function PartitionActionBar({availability,onActionRequest}:{availability:Record<PartitionScreenAction,boolean>;onActionRequest:PartitionScreenProps['onActionRequest']}) {
 const {t}=useTranslation('setup');return <div className="wcos-partition-actions">{actions.filter(action=>action!=='reset'||availability.reset).map(action=>{const Icon=icons[action];return <button key={action} type="button" disabled={!availability[action]} onClick={()=>{if(availability[action])onActionRequest(action)}}><Icon aria-hidden="true"/>{t(`storage.actions.${action}`)}</button>})}</div>
}
