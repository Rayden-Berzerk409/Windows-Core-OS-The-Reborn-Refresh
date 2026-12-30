import { useTranslation } from 'react-i18next'

import type { ShellId } from '../../core/types/system.types'

const pictures = import.meta.glob<string>('../../assets/mshell/*/*.webp', { eager: true, query: '?url', import: 'default' })

/* Real pictures of each shell, in the language of the visitor. They are taken
   again with scripts/shell-previews.mjs when a shell changes. */
export function useShellPicture(name: ShellId | 'windows-10x-desktop', small = true): string {
  const { i18n } = useTranslation()
  const file = small && name !== 'windows-10x-desktop' ? `${name}-small` : name
  return pictures[`../../assets/mshell/${i18n.resolvedLanguage}/${file}.webp`] ?? pictures[`../../assets/mshell/en/${file}.webp`]
}
