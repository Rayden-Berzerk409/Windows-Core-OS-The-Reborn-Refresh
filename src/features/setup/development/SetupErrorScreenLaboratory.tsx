import { useState } from 'react'
import { SetupFramework } from '../framework'
import SetupNavigationButton from '../components/SetupNavigation/SetupNavigationButton'
import { SetupErrorScreen, useSetupErrorPresentation } from '../screens/SetupErrorScreen'
import type { SetupShellIdentity } from '../../../assets/setup.assets'

const shells: readonly SetupShellIdentity[] = ['windows10x', 'aruba', 'scarlett', 'oasis', 'kiosk']

function readShell(): SetupShellIdentity {
  return shells.find(shell => shell === new URLSearchParams(window.location.search).get('shell')) ?? 'windows10x'
}

export default function SetupErrorScreenLaboratory() {
  const [showError, setShowError] = useState(true)
  const [shell] = useState(readShell)
  const presentation = useSetupErrorPresentation('upgrade-unavailable')

  return (
    <SetupFramework
      shell={shell}
      screenKey={showError ? 'setup-error' : 'error-lab-return'}
      title={showError ? presentation.title : 'Setup Error Laboratory'}
      subtitle={showError ? presentation.subtitle : ''}
      description={showError ? presentation.description : 'Recovery callback completed.'}
      onClose={() => setShowError(false)}
      primary={
        <SetupNavigationButton variant="primary" onClick={() => setShowError(value => !value)}>
          {showError ? presentation.recoveryLabel : 'Show error again'}
        </SetupNavigationButton>
      }
    >
      {showError ? <SetupErrorScreen errorId={presentation.metadata.id} /> : null}
    </SetupFramework>
  )
}
