
import {
  Globe24Regular,
  Clock24Regular,
  Keyboard24Regular,
} from '@fluentui/react-icons'

import { useTranslation } from 'react-i18next'

import { useSystemStore } from '../../../../core/state/system.store'

import {
  useRegionalCatalog,
} from '../../../../core/regional'

import type {
  RegionalFormat,
  KeyboardLayout,
} from '../../../../core/regional'

import type {
  WCOSLanguage,
} from '../../../../core/i18n'

import {
  SetupComboBox,
} from '../../components/SetupControls'

import './LanguageScreen.css'

export default function LanguageScreen() {
  const { t } = useTranslation('setup')

  /* REGIONAL STATE */

  const displayLanguage = useSystemStore(
    (state) => state.preferences.displayLanguage,
  )

  const regionalFormat = useSystemStore(
    (state) => state.preferences.regionalFormat,
  )

  const keyboardLayout = useSystemStore(
    (state) => state.preferences.keyboardLayout,
  )

  /* REGIONAL ACTIONS */

  const setDisplayLanguage = useSystemStore(
    (state) => state.setDisplayLanguage,
  )

  const setRegionalFormat = useSystemStore(
    (state) => state.setRegionalFormat,
  )

  const setKeyboardLayout = useSystemStore(
    (state) => state.setKeyboardLayout,
  )

  /* REGIONAL CATALOG */

  const {
    languageOptions,
    regionalFormatOptions,
    keyboardLayoutOptions,
  } = useRegionalCatalog()

  /* SCREEN CONTENT */

  return (
    <div className="wcos-language-screen">

      {/* DISPLAY LANGUAGE */}

      <div className="wcos-language-screen-field">
        <div
          className="wcos-language-screen-icon"
          aria-hidden="true"
        >
          <Globe24Regular />
        </div>

        <div className="wcos-language-screen-control">
          <SetupComboBox
            label={t('language.displayLanguage')}
            value={displayLanguage}
            options={languageOptions}
            onChange={(value) =>
              setDisplayLanguage(value as WCOSLanguage)
            }
          />
        </div>
      </div>

      {/* REGIONAL FORMAT */}

      <div className="wcos-language-screen-field">
        <div
          className="wcos-language-screen-icon"
          aria-hidden="true"
        >
          <Clock24Regular />
        </div>

        <div className="wcos-language-screen-control">
          <SetupComboBox
            label={t('language.regionalFormat')}
            value={regionalFormat}
            options={regionalFormatOptions}
            onChange={(value) =>
              setRegionalFormat(value as RegionalFormat)
            }
          />
        </div>
      </div>

      {/* KEYBOARD LAYOUT */}

      <div className="wcos-language-screen-field">
        <div
          className="wcos-language-screen-icon"
          aria-hidden="true"
        >
          <Keyboard24Regular />
        </div>

        <div className="wcos-language-screen-control">
          <SetupComboBox
            label={t('language.keyboardLayout')}
            value={keyboardLayout}
            options={keyboardLayoutOptions}
            onChange={(value) =>
              setKeyboardLayout(value as KeyboardLayout)
            }
          />
        </div>
      </div>

    </div>
  )
}
