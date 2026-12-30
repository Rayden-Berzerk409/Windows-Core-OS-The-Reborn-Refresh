import { useId, useState } from 'react'
import {
  Apps24Regular,
  CloudSync24Regular,
  Folder24Regular,
  Key24Regular,
  Settings24Regular,
} from '@fluentui/react-icons'
import { useTranslation } from 'react-i18next'

import { setupAssets } from '../../../../assets/setup.assets'
import { identityOf } from '../../../../core/account'
import { useSystemStore } from '../../../../core/state/system.store'
import { useOOBEStore } from '../../core/oobe.store'
import { AccountScreenLayout } from '../account/AccountScreenLayout'
import { AccountPicture } from './AccountPicture'
import { DisclosureLink } from './DisclosureLink'
import { formatBackupDate, useBackups } from './simulated-backups'

import './services.css'

const contents = [
  { id: 'folders', Icon: Folder24Regular },
  { id: 'apps', Icon: Apps24Regular },
  { id: 'settings', Icon: Settings24Regular },
  { id: 'credentials', Icon: Key24Regular },
] as const

const reasons = ['files', 'apps', 'settings', 'passwords'] as const

function useAccountName(): string {
  return useSystemStore(
    state => state.userAccount?.displayName ?? identityOf(state.preferences.userName, state.preferences.displayLanguage).displayName,
  )
}

function BackupSummary({ index }: { index: number }) {
  const { t, i18n } = useTranslation('oobe')
  const { name, daysAgo, shells } = useBackups()[index]

  return (
    <>
      <img
        src={setupAssets.wallpapers.performance}
        alt=""
        draggable={false}
      />
      <span>
        <strong>{name}</strong>
        <small>
          {t('restore.lastBackup', {
            date: formatBackupDate(daysAgo, i18n.resolvedLanguage ?? 'en'),
          })}
          {shells && <><br />{t('restore.shells', { shells })}</>}
        </small>
      </span>
    </>
  )
}

function RestoreIntroduction() {
  const { t } = useTranslation('oobe')

  return (
    <p>
      {t('restore.description')}{' '}
      <DisclosureLink
        label={t('services.privacyStatement')}
        notice={t('restore.notice')}
      />
    </p>
  )
}

export function RestoreWelcomeScreen() {
  const { t } = useTranslation('oobe')
  const name = useAccountName()
  const { next, back } = useOOBEStore.getState()
  const [learnMore, setLearnMore] = useState(false)

  return (
    <AccountScreenLayout
      visual={<AccountPicture />}
      actions={{
        back: { label: t('actions.back'), onClick: () => { back() } },
        secondary: {
          label: t('services.learnMore'),
          onClick: () => setLearnMore(open => !open),
        },
        primary: {
          label: t('services.continue'),
          onClick: () => { next() },
        },
      }}
    >
      <h1>{t('restore.welcome', { name: name.trim().split(/\s+/)[0] })}</h1>
      <RestoreIntroduction />

      {learnMore && (
        <p className="wcos-oobe-notice" role="status">
          {t('restore.learnMore')}
        </p>
      )}

      <h2 className="wcos-oobe-list-heading">{t('restore.experience')}</h2>

      <div className="wcos-oobe-backup-card">
        <div className="wcos-oobe-backup">
          <BackupSummary index={0} />
        </div>
        <ul>
          {contents.map(({ id, Icon }) => (
            <li key={id}>
              <Icon aria-hidden="true" />
              {t(`restore.contents.${id}`)}
            </li>
          ))}
        </ul>
      </div>
    </AccountScreenLayout>
  )
}

export function RestoreDeviceScreen() {
  const { t } = useTranslation('oobe')
  const group = useId()
  const { setServices, next, back } = useOOBEStore.getState()
  const backups = useBackups()

  const [selected, setSelected] = useState(
    () => useOOBEStore.getState().services.backup ?? 0,
  )

  function choose(backup: number | null) {
    setServices({ backup })
    next()
  }

  return (
    <AccountScreenLayout
      visual={<AccountPicture />}
      actions={{
        back: { label: t('actions.back'), onClick: () => { back() } },
        secondary: {
          label: t('restore.newDevice'),
          onClick: () => choose(null),
        },
        primary: {
          label: t('services.continue'),
          onClick: () => choose(selected),
        },
      }}
    >
      <h1>{t('restore.chooseTitle')}</h1>
      <RestoreIntroduction />
      <h2 className="wcos-oobe-list-heading">{t('restore.choose')}</h2>

      <div
        className="wcos-oobe-choice-list"
        role="radiogroup"
        aria-label={t('restore.choose')}
      >
        {backups.map((backup, index) => (
          <label
            key={backup.name}
            className="wcos-oobe-choice wcos-oobe-backup"
            data-selected={selected === index}
          >
            <input
              type="radio"
              name={group}
              checked={selected === index}
              onChange={() => setSelected(index)}
            />
            <BackupSummary index={index} />
          </label>
        ))}
      </div>
    </AccountScreenLayout>
  )
}

export function RestoreConfirmScreen() {
  const { t } = useTranslation('oobe')
  const { next, back } = useOOBEStore.getState()

  return (
    <AccountScreenLayout
      illustration="restoreConfirm"
      fallback={<CloudSync24Regular />}
      actions={{
        back: { label: t('actions.back'), onClick: () => { back() } },
        secondary: {
          label: t('restore.newDevice'),
          onClick: () => { next() },
        },
        primary: {
          label: t('restore.fromBackup'),
          onClick: () => { back() },
        },
      }}
    >
      <h1>{t('restore.confirmTitle')}</h1>
      <h2 className="wcos-oobe-confirm-heading">
        {t('restore.confirmHeading')}
      </h2>
      <ul className="wcos-oobe-bullets">
        {reasons.map(id => (
          <li key={id}>{t(`restore.reasons.${id}`)}</li>
        ))}
      </ul>
    </AccountScreenLayout>
  )
}
