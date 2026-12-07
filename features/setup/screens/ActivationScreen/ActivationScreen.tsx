import { Key24Regular } from '@fluentui/react-icons'
import { useTranslation } from 'react-i18next'
import { useSystemStore } from '../../../../core/state/system.store'
import { formatProductKey, normalizeProductKey, PRODUCT_KEY_LENGTH } from '../../../../core/licensing'
import { SetupTextBox } from '../../components/SetupControls'
import './ActivationScreen.css'

export interface ActivationScreenProps {
  productKey: string
  onProductKeyChange: (value: string) => void
}

export default function ActivationScreen({ productKey, onProductKeyChange }: ActivationScreenProps) {
  const { t } = useTranslation('setup')
  const setupActivation = useSystemStore(state => state.setupActivation)
  const resetSetupActivation = useSystemStore(state => state.resetSetupActivation)
  const isValidating = setupActivation.status === 'validating'
  const validationError = setupActivation.status === 'invalid'
    ? t(`activation.validation.${setupActivation.error}`) : ''

  function handleProductKeyChange(value: string) {
    resetSetupActivation()
    // Preserve malformed or overlong input so validation can reject it.
    const malformed = /[^a-zA-Z0-9\s-]/.test(value)
      || normalizeProductKey(value).length > PRODUCT_KEY_LENGTH
    onProductKeyChange(malformed ? value : formatProductKey(value))
  }

  return (
    <div className="wcos-activation-screen" aria-busy={isValidating}>
      <div className="wcos-activation-screen-field">
        <div className="wcos-activation-screen-icon" aria-hidden="true"><Key24Regular /></div>
        <div className="wcos-activation-screen-control">
          <SetupTextBox
            label={t('activation.productKey')}
            value={productKey}
            onChange={handleProductKeyChange}
            placeholder="XXXXX-XXXXX-XXXXX-XXXXX-XXXXX"
            description={t('activation.hint')}
            error={validationError}
            autoComplete="off"
            spellCheck={false}
            clearable
            disabled={isValidating}
          />
        </div>
      </div>
      {isValidating && <div className="wcos-activation-screen-status" role="status">{t('activation.validating')}</div>}
    </div>
  )
}
