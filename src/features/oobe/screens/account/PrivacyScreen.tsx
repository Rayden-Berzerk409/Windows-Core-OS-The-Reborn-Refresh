import { useState } from 'react'
import { ShieldCheckmark24Regular } from '@fluentui/react-icons'
import { useTranslation } from 'react-i18next'

import { privacySettingIds } from '../../../../core/account'
import { useSystemStore } from '../../../../core/state/system.store'
import { useOOBEStore } from '../../core/oobe.store'
import { AccountScreenLayout } from './AccountScreenLayout'

export function PrivacyScreen() {
  const { t } = useTranslation('oobe')
  const settings = useSystemStore(state => state.privacySettings)
  const local = useSystemStore(state => state.userAccount?.kind === 'local')
  const setPrivacySetting = useSystemStore(state => state.setPrivacySetting)
  const canGoBack = useOOBEStore(state => state.history.length > 0)
  const { next, back } = useOOBEStore.getState()

  const [learnMore, setLearnMore] = useState(false)

  // Find my device needs an online account.
  // A dedicated device chooses its diagnostic data apart, and nobody types on it.
  const dedicated = useSystemStore(state => state.setupEdition.installationTarget === 'kiosk')
  const visible = privacySettingIds.filter(
    id => !(local && id === 'find-device') &&
      (!dedicated || id === 'location' || id === 'find-device'),
  )

  return (
    <AccountScreenLayout
      illustration="privacy"
      fallback={<ShieldCheckmark24Regular />}
      actions={{
        back: canGoBack
          ? { label: t('actions.back'), onClick: () => { back() } }
          : undefined,
        secondary: {
          label: t('privacy.learnMore'),
          onClick: () => setLearnMore(open => !open),
        },
        primary: { label: t('actions.next'), onClick: () => { next() } },
      }}
    >
      <h1>{t('privacy.title')}</h1>
      <p>{t('privacy.description')}</p>

      {learnMore && (
        <p className="wcos-oobe-notice" role="status">
          {t('privacy.notice')}
        </p>
      )}

      <div
        className="wcos-oobe-privacy-list"
        role="group"
        aria-label={t('privacy.title')}
        tabIndex={0}
      >
        {visible.map(id => (
          <label key={id} className="wcos-oobe-privacy-item">
            <strong>{t(`privacy.settings.${id}.title`)}</strong>
            <span>{t(`privacy.settings.${id}.description`)}</span>
            <span className="wcos-oobe-switch">
              <input
                type="checkbox"
                role="switch"
                checked={settings[id]}
                onChange={event =>
                  setPrivacySetting(id, event.target.checked)}
              />
              <span aria-hidden="true">
                {t(settings[id] ? 'privacy.on' : 'privacy.off')}
              </span>
            </span>
          </label>
        ))}
      </div>
    </AccountScreenLayout>
  )
}
