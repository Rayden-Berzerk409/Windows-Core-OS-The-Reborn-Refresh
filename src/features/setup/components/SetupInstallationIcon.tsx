import {
  ArrowSync24Regular,
  HardDrive24Regular,
} from '@fluentui/react-icons'

import type {
  InstallationTypeIconId,
} from '../data/setup.installation-types'

const installationIcons = {
  upgrade: ArrowSync24Regular,
  storage: HardDrive24Regular,
} satisfies Record<
  InstallationTypeIconId,
  typeof ArrowSync24Regular
>

export interface SetupInstallationIconProps {
  icon: InstallationTypeIconId
}

export function SetupInstallationIcon({
  icon,
}: SetupInstallationIconProps) {
  const Icon = installationIcons[icon]

  return (
    <Icon
      aria-hidden="true"
      focusable="false"
      style={{
        width: 24,
        height: 24,
        flexShrink: 0,
      }}
    />
  )
}