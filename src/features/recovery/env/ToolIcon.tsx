import { shellIcon } from '../../shell/core/shell.assets'
import type { ToolId } from '../core/recovery.store'
import { windowsIcon } from '../core/recovery.assets'

export function ToolIcon({ tool, large = false }: { tool: ToolId | 'firmware'; large?: boolean }) {
  return <span className="rc-icon" data-tool={tool} data-large={large}><img src={tool === 'edge' ? shellIcon('edge') : windowsIcon(tool)} alt="" /></span>
}
