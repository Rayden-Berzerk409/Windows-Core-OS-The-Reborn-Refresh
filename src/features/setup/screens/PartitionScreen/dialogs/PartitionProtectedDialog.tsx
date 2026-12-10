import { useTranslation } from 'react-i18next'
import { SetupCheckBox } from '../../../components/SetupControls'
import { PartitionConfirmationDialog } from './PartitionConfirmationDialog'
export function PartitionProtectedDialog({ack,setAck,submitted}:{ack:boolean;setAck:(v:boolean)=>void;submitted:boolean}){const {t}=useTranslation('setup');return <><PartitionConfirmationDialog/><SetupCheckBox checked={ack} onChange={setAck} label={t('storage.dialogs.acknowledgement')} required disabled={submitted}/></>}
