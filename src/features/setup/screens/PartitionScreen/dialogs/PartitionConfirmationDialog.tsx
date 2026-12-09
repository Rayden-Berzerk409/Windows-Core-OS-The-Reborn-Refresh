import { useTranslation } from 'react-i18next'
export function PartitionConfirmationDialog(){const {t}=useTranslation('setup');return <p className="wcos-dialog-warning">{t('storage.dialogs.irreversible')}</p>}
