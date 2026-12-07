
import {
  WeatherSunny20Regular,
  WeatherMoon20Regular,
  Dismiss16Regular,
} from '@fluentui/react-icons'

import { useTranslation } from 'react-i18next'

import { useSystemStore } from '../../../../core/state/system.store'
import { setupAssets } from '../../../../assets/setup.assets'

import './SetupTitleBar.css'

interface SetupTitleBarProps {
  title?: string
  effectiveTheme: 'light' | 'dark'
  onClose: () => void
}

export default function SetupTitleBar({
  title,
  effectiveTheme,
  onClose,
}: SetupTitleBarProps) {

  const { t } = useTranslation([
    'common',
    'setup',
  ])

  const setPreference = useSystemStore(
    (state) => state.setPreference
  )

  const resolvedTitle =
    title ?? t('setup:window.title')

  const nextTheme =
    effectiveTheme === 'dark' ? 'light' : 'dark'

  const themeLabel =
    nextTheme === 'light'
      ? t('setup:controls.lightTheme')
      : t('setup:controls.darkTheme')

  const closeLabel =
    t('common:actions.close')

  function handleThemeChange() {
    setPreference('theme', nextTheme)
  }

  return (
    <header className="wcos-setup-titlebar">

      <div className="wcos-setup-titlebar-identity">
        <img
          className="wcos-setup-titlebar-icon"
          src={setupAssets.icons.setup}
          alt=""
          draggable={false}
        />

        <span className="wcos-setup-titlebar-title">
          {resolvedTitle}
        </span>
      </div>

      <div className="wcos-setup-caption-buttons">

        <button
          type="button"
          className="wcos-setup-caption-button"
          aria-label={themeLabel}
          title={themeLabel}
          onClick={handleThemeChange}
        >
          {effectiveTheme === 'dark'
            ? <WeatherSunny20Regular aria-hidden="true" />
            : <WeatherMoon20Regular aria-hidden="true" />}
        </button>

        <button
          type="button"
          className="
            wcos-setup-caption-button
            wcos-setup-caption-close
          "
          aria-label={closeLabel}
          title={closeLabel}
          onClick={onClose}
        >
          <Dismiss16Regular aria-hidden="true" />
        </button>

      </div>
    </header>
  )
}
