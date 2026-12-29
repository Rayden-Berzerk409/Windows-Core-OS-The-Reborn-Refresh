import type { ShellId } from '../types/system.types'

/* Fictional components that each shell adds to Windows Core OS. Their names
   live in desktop:mshell.components. Sizes in megabytes. */
export const mshellComponents: Record<ShellId, readonly (readonly [id: string, megabytes: number])[]> = {
  'windows-10x': [['desktop', 1240], ['containers', 1130], ['apps', 780]],
  aruba: [['canvas', 1080], ['ink', 640], ['meetings', 910]],
  scarlett: [['dashboard', 1460], ['graphics', 1720], ['controllers', 390]],
  oasis: [['spatial', 1890], ['tracking', 860], ['avatars', 720]],
  kiosk: [['assigned', 420], ['touch', 310], ['remote', 280]],
}

export const mshellSize = (shell: ShellId) =>
  mshellComponents[shell].reduce((total, [, megabytes]) => total + megabytes, 0)
