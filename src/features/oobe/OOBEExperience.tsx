
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { useSystemStore } from '../../core/state/system.store'

import { useOOBEStore } from './core/oobe.store'

import {
  FirstExperienceCinematic,
} from './components/FirstExperienceCinematic'

import { OOBELayout } from './components/OOBELayout'
import { OOBEActionBar } from './components/OOBEActionBar'

import {
  RegionScreen,
} from './screens/regional/RegionScreen'

import {
  KeyboardScreen,
} from './screens/regional/KeyboardScreen'

import {
  AdditionalKeyboardScreen,
} from './screens/regional/AdditionalKeyboardScreen'

import {
  RegionalCompleteScreen,
} from './screens/regional/RegionalCompleteScreen'

import './OOBEExperience.css'

type OOBEStage =
  | 'cinematic'
  | 'interactive'
  | 'error'

export function OOBEExperience() {
  const { t } = useTranslation('oobe')

  const [stage, setStage] =
    useState<OOBEStage>('cinematic')

  const currentScreen = useOOBEStore(
    (state) => state.currentScreen,
  )

  function completeCinematic() {
    const store = useOOBEStore.getState()

    store.resetSession()

    const initialized =
      store.initializeSession()

    setStage(
      initialized
        ? 'interactive'
        : 'error',
    )
  }

  function resetExperience() {
    useSystemStore.getState().resetSystem()
    useOOBEStore.getState().resetSession()
  }

  function renderInteractiveScreen() {
    switch (currentScreen) {
      case 'region':
        return <RegionScreen />

      case 'keyboard':
        return <KeyboardScreen />

      case 'additional-keyboard':
        return <AdditionalKeyboardScreen />

      case 'regional-complete':
        return <RegionalCompleteScreen />
    }
  }

  return (
    <main
      className="wcos-oobe-experience"
      data-stage={stage}
    >
      {stage === 'cinematic' ? (
        <FirstExperienceCinematic
          onComplete={completeCinematic}
        />
      ) : stage === 'error' ? (
        <OOBELayout
          variant="centered"
          actions={
            <OOBEActionBar
              primary={{
                label: t('actions.reset'),
                onClick: resetExperience,
              }}
            />
          }
        >
          <h1>{t('errors.initialization')}</h1>
        </OOBELayout>
      ) : (
        renderInteractiveScreen()
      )}
    </main>
  )
}
