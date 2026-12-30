import type { ShellId } from '../../core/types/system.types'
import { useShellPicture } from './shell-pictures'

/* Each shell as it looks when it is in use. Blurred behind the panel, Windows 10X
   goes without its Start menu, whose white would wash the whole screen. */
export function ShellArt({ shell, large = false, backdrop = false }: { shell: ShellId; large?: boolean; backdrop?: boolean }) {
  const picture = useShellPicture(backdrop && shell === 'windows-10x' ? 'windows-10x-desktop' : shell, !large)
  return <div className="mshell-art" data-shell={shell} aria-hidden="true"><img src={picture} alt="" draggable={false} /></div>
}
