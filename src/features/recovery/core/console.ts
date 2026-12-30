import { useVirtualNetworkStore } from '../../../core/network'
import { useSystemStore } from '../../../core/state/system.store'
import { sectorsToMiB } from '../../../core/storage/storage.units'
import type { SystemFault } from '../../../core/recovery'
import { mshellNames } from '../../../core/mshell/mshell.policy'
import { useRecoveryStore, type ToolId } from './recovery.store'
import { lettersOf, visibleRegions } from './volumes'

export interface ConsoleState { readonly cwd: string; readonly mode: 'cmd' | 'diskpart'; readonly disk: number | null }
/* What a command shows, how long it takes and what it changes. */
export interface ConsoleStep {
  readonly text?: string
  readonly wait?: number
  /* Replaces the last text, as a percentage does. */
  readonly over?: boolean
  readonly run?: () => string | void
  readonly state?: Partial<ConsoleState>
  readonly clear?: boolean
  readonly exit?: boolean
}
type Translate = (key: string, values?: Record<string, unknown>) => string

export const firstState: ConsoleState = { cwd: 'X:\\Windows\\System32', mode: 'cmd', disk: null }
export const promptOf = (state: ConsoleState) => state.mode === 'diskpart' ? 'DISKPART> ' : `${state.cwd}>`
export const banner = 'Microsoft Windows [Version 10.0.26337.1200]\nCore Recovery WinPE\n'

const pad = (value: string | number, size: number) => String(value).padEnd(size)
const row = (sizes: readonly number[], values: readonly (string | number)[]) => `  ${values.map((value, index) => pad(value, sizes[index])).join('  ')}`.trimEnd()

const launchers: Readonly<Record<string, ToolId>> = {
  msedge: 'edge', 'diskmgmt.msc': 'disks', 'devmgmt.msc': 'devices', rstrui: 'restore', wusa: 'updates', eventvwr: 'logs',
}

function percent(prefix: string): ConsoleStep[] {
  return [0, 18, 41, 63, 87, 100].map((value, index) => ({ text: `${prefix} ${value}%`, wait: 500, over: index > 0 }))
}

function storageOf() {
  const { setupStorage } = useSystemStore.getState()
  return setupStorage.status === 'ready' ? setupStorage : null
}

function windowsLetter(): string | null {
  const storage = storageOf()
  const id = storage?.confirmedDestination?.target.partitionId
  return storage && id ? lettersOf(storage.topology).get(id) ?? null : null
}

function diskpart(line: string, state: ConsoleState, t: Translate): ConsoleStep[] {
  const words = line.toLowerCase().split(/\s+/)
  const [first, second = '', third = ''] = words
  const storage = storageOf()
  if (!storage) return []
  const { disks } = storage.topology
  const disk = disks.find(item => item.number === state.disk)
  const size = (sectors: number) => { const mib = sectorsToMiB(sectors); return mib >= 1024 ? `${Math.floor(mib / 1024)} GB` : `${Math.floor(mib)} MB` }
  if (first === 'exit') return [{ text: t('console.diskpart.bye'), state: { mode: 'cmd', disk: null } }]
  if (first === 'list' && second === 'disk') return [{ text: ['', row([9, 10, 8, 4], [t('console.diskpart.disk'), t('console.diskpart.state'), t('console.diskpart.size'), 'GPT']), row([9, 10, 8, 4], ['---------', '----------', '--------', '---']),
    ...disks.map(item => row([9, 10, 8, 4], [`${t('console.diskpart.disk')} ${item.number}`, t('console.diskpart.online'), size(item.sectorCount), item.style === 'gpt' ? '*' : '']))].join('\n') }]
  if (first === 'list' && second.startsWith('vol')) {
    const letters = lettersOf(storage.topology)
    const parts = disks.flatMap(item => visibleRegions(item.regions)).flatMap(item => item.kind === 'partition' && item.fileSystem !== 'none' ? [item] : [])
    return [{ text: ['', row([10, 3, 18, 6, 8], [t('console.diskpart.volume'), 'Ltr', t('console.diskpart.label'), 'Fs', t('console.diskpart.size')]), row([10, 3, 18, 6, 8], ['----------', '---', '------------------', '------', '--------']),
      ...parts.map((item, index) => row([10, 3, 18, 6, 8], [`${t('console.diskpart.volume')} ${index}`, letters.get(item.id) ?? '',
        item.partitionKind === 'recovery' ? 'Core Recovery' : item.partitionKind === 'efi' ? 'SYSTEM' : item.id === storage.confirmedDestination?.target.partitionId ? 'Windows Core OS' : '', item.fileSystem.toUpperCase(), size(item.sectorCount)])),
      row([10, 3, 18, 6, 8], [`${t('console.diskpart.volume')} ${parts.length}`, 'E', 'USB', 'exFAT', '29 GB'])].join('\n') }]
  }
  if (first === 'select' && second === 'disk') {
    const number = Number(third)
    return third && disks.some(item => item.number === number) ? [{ text: t('console.diskpart.selected', { number }), state: { disk: number } }] : [{ text: t('console.diskpart.noDisk') }]
  }
  if (first === 'list' && second.startsWith('part')) return !disk ? [{ text: t('console.diskpart.choose') }]
    : [{ text: ['', row([12, 16, 8], [t('console.diskpart.partition'), t('console.diskpart.type'), t('console.diskpart.size')]), row([12, 16, 8], ['------------', '----------------', '--------']),
      ...visibleRegions(disk.regions).flatMap(item => item.kind === 'partition' ? [item] : []).map((item, index) => row([12, 16, 8], [`${t('console.diskpart.partition')} ${index + 1}`, t(`console.diskpart.kinds.${item.partitionKind}`), size(item.sectorCount)]))].join('\n') }]
  if (first === 'clean' || first === 'format' || first === 'delete' || first === 'create' || first === 'extend') return [{ text: t('console.diskpart.graphic') }, { run: () => useRecoveryStore.getState().open('disks') }]
  return [{ text: t('console.diskpart.help') }]
}

export function runCommand(input: string, state: ConsoleState, t: Translate): ConsoleStep[] {
  const line = input.trim()
  if (!line) return []
  if (state.mode === 'diskpart') return diskpart(line, state, t)
  const lower = line.toLowerCase()
  const [name, ...rest] = lower.split(/\s+/)
  const command = name.replace(/\.exe$/, '')
  const system = useSystemStore.getState()
  const recovery = useRecoveryStore.getState()
  const installed = system.installedShellSession !== null
  const core = () => useSystemStore.getState().faults.find(fault => fault.shell === null)
  const letter = windowsLetter()
  const none: ConsoleStep[] = [{ text: t('console.noWindows') }]

  // Repairs what a tool can reach; the image needs more than a command.
  const repair = (limit: SystemFault['level'], key: string) => () => {
    const fault = core()
    if (!fault) return t(`console.${key}.clean`)
    const fixed = fault.level <= limit && useSystemStore.getState().repairSystem(null, 3)
    useRecoveryStore.getState().write(fixed ? 'repaired' : 'notRepaired', { name: 'Windows Core OS', level: '3' })
    return t(`console.${key}.${fixed ? 'fixed' : 'failed'}`)
  }

  if (launchers[command]) return [{ run: () => recovery.open(launchers[command]) }]
  if (/^[a-z]:$/.test(lower)) return folder(`${lower.toUpperCase()}\\`)
  switch (command) {
    case 'help': return [{ text: t('console.help') }]
    case 'cls': return [{ clear: true }]
    case 'ver': return [{ text: banner.trim() }]
    case 'exit': return [{ exit: true }]
    case 'echo': return [{ text: line.slice(5) }]
    case 'cd': return rest.length ? folder(resolve(line.slice(3).trim())) : [{ text: state.cwd }]
    case 'dir': return [{ text: listing(state.cwd) }]
    case 'diskpart': return [{ text: `Microsoft DiskPart 10.0.26337.1200\n${t('console.diskpart.computer', { name: 'CORE-RECOVERY' })}`, wait: 700, state: { mode: 'diskpart', disk: null } }]
    case 'sfc': return lower.includes('/scannow') || lower.includes('/verifyonly') ? installed ? [{ text: t('console.sfc.start') }, ...percent(t('console.progress')), { run: repair(3, 'sfc') }] : none : [{ text: t('console.sfc.help') }]
    case 'dism': {
      if (!rest.length || lower.includes('/?')) return [{ text: t('console.dism.help') }]
      if (lower.includes('/get-drives') || lower.includes('/get-packages') || lower.includes('/get-drivers')) return [{ text: recovery.installed.length ? recovery.installed.join('\n') : t('console.dism.packages') }]
      if (!installed) return none
      const act = lower.includes('/restorehealth') ? repair(3, 'dism') : () => t(core() ? 'console.dism.damaged' : 'console.dism.clean')
      return /\/(restorehealth|scanhealth|checkhealth)/.test(lower) ? [{ text: `DISM 10.0.26337.1200\n${t('console.dism.image')}` }, ...percent('[=====]'), { run: act }] : [{ text: t('console.dism.help') }]
    }
    case 'bootrec':
      if (/\/(fixmbr|fixboot)/.test(lower)) return [{ wait: 900, text: t('console.done') }]
      if (/\/(scanos|rebuildbcd)/.test(lower)) return [{ text: t('console.bootrec.scan'), wait: 2000 }, { text: installed ? t('console.bootrec.found', { path: `${letter ?? 'C'}:\\Windows` }) : t('console.bootrec.none') }, { text: t('console.done') }]
      return [{ text: t('console.bootrec.help') }]
    case 'bcdedit': return [{ text: installed ? ['Windows Boot Manager', '--------------------', 'identifier    {bootmgr}', 'timeout       30', '', 'Windows Boot Loader', '-------------------', 'identifier    {default}', `device        partition=${letter ?? 'C'}:`,
      `description   Windows Core OS (${mshellNames[system.installedShellSession!.shell]})`, 'recoveryenabled  Yes', 'recoverysequence {core-recovery}'].join('\n') : t('console.noWindows') }]
    case 'chkdsk': return installed ? [{ text: t('console.chkdsk.start') }, ...percent(t('console.progress')), { text: t('console.chkdsk.clean') }] : none
    case 'reagentc': return [{ text: t('console.reagentc', { state: installed ? 'Enabled' : 'WinPE', version: recovery.version }) }]
    case 'ipconfig': {
      const online = useVirtualNetworkStore.getState().connection
      return [{ text: online ? `${t('console.adapter')}\n\n   IPv4 . . . . . : 192.168.0.118\n   ${t('console.mask')} . . . : 255.255.255.0\n   ${t('console.gateway')} . . . : 192.168.0.1` : t('console.offline') }]
    }
    case 'ping': {
      const host = rest[0] ?? 'localhost'
      if (!useVirtualNetworkStore.getState().connection?.internetAvailable && !/^(localhost|127\.)/.test(host)) return [{ text: t('console.pingFailed', { host }) }]
      return [0, 1, 2, 3].map(index => ({ text: t('console.reply', { host, time: 11 + index * 3 % 7 }), wait: 700 }))
    }
    case 'wpeutil': return rest[0] === 'reboot' ? [{ run: () => { system.leaveRecovery('continue') } }] : rest[0] === 'shutdown' ? [{ run: () => { system.leaveRecovery('shutdown') } }] : [{ text: 'wpeutil reboot | shutdown' }]
    case 'setup': case 'h:\\setup': return recovery.mounted ? [{ run: () => recovery.open('reinstall') }] : [{ text: t('console.noImage') }]
    default: return [{ text: t('console.unknown', { command: name }) }]
  }

  function resolve(path: string): string {
    if (/^[a-z]:/i.test(path)) return path.length === 2 ? `${path.toUpperCase()}\\` : path[0].toUpperCase() + path.slice(1)
    const root = state.cwd.slice(0, 3)
    if (path === '\\') return root
    const parts = state.cwd.slice(3).split('\\').filter(Boolean)
    for (const part of path.split('\\')) { if (part === '..') parts.pop(); else if (part && part !== '.') parts.push(part) }
    return root + parts.join('\\')
  }
  function entries(path: string): readonly string[] | null {
    const drive = path[0].toUpperCase()
    const at = path.slice(3).toLowerCase()
    if (drive === 'X') return at === '' ? ['Windows'] : at === 'windows' ? ['System32', 'Edge'] : at === 'windows\\system32'
      ? ['bootrec.exe', 'cmd.exe', 'dism.exe', 'diskpart.exe', 'reagentc.exe', 'sfc.exe', 'wpeutil.exe'] : at === 'windows\\edge' ? ['msedge.exe'] : null
    if (drive === 'E') return at === '' ? recovery.files.filter(file => file.drive === 'E').map(file => file.name) : null
    if (drive === 'H' && recovery.mounted) return at === '' ? ['boot', 'efi', 'sources', 'setup.exe'] : null
    if (drive === letter) return at === '' ? ['Program Files', 'Shells', 'Users', 'Windows'] : at === 'shells' ? Object.entries(system.shells).filter(([, status]) => status === 'ready' || status === 'active').map(([id]) => mshellNames[id as keyof typeof mshellNames]) : at === 'windows' ? ['System32'] : null
    return null
  }
  function folder(path: string): ConsoleStep[] {
    return entries(path) ? [{ state: { cwd: path } }] : [{ text: t('console.noPath') }]
  }
  function listing(path: string): string {
    const list = entries(path) ?? []
    return `${t('console.directory', { path })}\n\n${list.map(item => `  ${/\.\w{3}$/.test(item) ? '     ' : '<DIR>'}  ${item}`).join('\n')}\n  ${t('console.items', { count: list.length })}`
  }
}
