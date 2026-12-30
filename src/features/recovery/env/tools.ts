import type { ComponentType } from 'react'

import { ConsoleTool } from '../apps/ConsoleTool'
import { DevicesTool } from '../apps/DevicesTool'
import { DisksTool } from '../apps/DisksTool'
import { EdgeTool } from '../apps/EdgeTool'
import { FilesTool } from '../apps/FilesTool'
import { LogsTool } from '../apps/LogsTool'
import { ReinstallTool } from '../apps/ReinstallTool'
import { RestoreTool } from '../apps/RestoreTool'
import { ShellsTool } from '../apps/ShellsTool'
import { StartupTool } from '../apps/StartupTool'
import { UpdatesTool } from '../apps/UpdatesTool'
import type { ToolId } from '../core/recovery.store'

export const tools: Record<ToolId, ComponentType> = {
  startup: StartupTool, shells: ShellsTool, restore: RestoreTool, reinstall: ReinstallTool, edge: EdgeTool, disks: DisksTool,
  devices: DevicesTool, console: ConsoleTool, updates: UpdatesTool, files: FilesTool, logs: LogsTool,
}
