
import type {
  ButtonHTMLAttributes,
} from 'react'

import './SetupNavigation.css'

export type SetupNavigationVariant =
  | 'primary'
  | 'secondary'
  | 'link'

interface SetupNavigationButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: SetupNavigationVariant
}

export default function SetupNavigationButton({
  variant = 'secondary',
  type = 'button',
  className = '',
  children,
  ...props
}: SetupNavigationButtonProps) {
  return (
    <button
      {...props}
      type={type}
      className={`
        wcos-setup-navigation-button
        wcos-setup-navigation-button--${variant}
        ${className}
      `.trim()}
    >
      {children}
    </button>
  )
}
