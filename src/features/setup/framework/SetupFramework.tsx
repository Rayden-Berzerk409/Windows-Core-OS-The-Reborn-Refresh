import type { ReactNode } from 'react'
import { useSystemEnvironment } from '../../../core/services/useSystemEnvironment'
import { MotionProvider } from '../../../design-system/motion/MotionProvider'
import type { SetupShellIdentity } from '../../../assets/setup.assets'
import SetupEnvironment from '../components/SetupEnvironment/SetupEnvironment'
import SetupWindow from '../components/SetupWindow/SetupWindow'
import SetupTitleBar from '../components/SetupTitleBar/SetupTitleBar'
import SetupBrandingPanel from '../components/SetupBrandingPanel/SetupBrandingPanel'
import SetupContentPanel from '../components/SetupContentPanel/SetupContentPanel'
import SetupNavigation from '../components/SetupNavigation/SetupNavigation'
import { SetupControlsProvider } from '../components/SetupControls'

export interface SetupFrameworkProps {
  initialization?: ReactNode
  /** The window comes back after the initialization. */
  returning?: boolean
  children: ReactNode
  shell: SetupShellIdentity
  screenKey: string
  title: string
  subtitle: string
  description: string
  auxiliary?: ReactNode
  secondary?: ReactNode
  primary: ReactNode
  onClose: () => void
}

export default function SetupFramework({
  initialization,
  returning = false,
  children,
  shell,
  screenKey,
  title,
  subtitle,
  description,
  auxiliary,
  secondary,
  primary,
  onClose,
}: SetupFrameworkProps) {
  const { effectiveTheme, reducedMotion } = useSystemEnvironment()

  return (
    <MotionProvider reducedMotion={reducedMotion}>
      <SetupEnvironment>
        {initialization ?? (
        <SetupControlsProvider
          effectiveTheme={effectiveTheme}
          reducedMotion={reducedMotion}
        >
          <SetupWindow
            entrance={returning && !reducedMotion}
            titleBar={
              <SetupTitleBar
                effectiveTheme={effectiveTheme}
                onClose={onClose}
              />
            }
            branding={
              <SetupBrandingPanel
                shell={shell}
                reducedMotion={reducedMotion}
              />
            }
            navigation={
              <SetupNavigation
                effectiveTheme={effectiveTheme}
                reducedMotion={reducedMotion}
                auxiliary={auxiliary}
                secondary={secondary}
                primary={primary}
              />
            }
          >
            <SetupContentPanel
              screenKey={screenKey}
              title={title}
              subtitle={subtitle}
              description={description}
              reducedMotion={reducedMotion}
            >
              {children}
            </SetupContentPanel>
          </SetupWindow>
        </SetupControlsProvider>
        )}
      </SetupEnvironment>
    </MotionProvider>
  )
}
