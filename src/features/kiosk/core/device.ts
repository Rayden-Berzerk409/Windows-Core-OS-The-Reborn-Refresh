import { isValidDeviceName } from '../../../core/device'
import { useVirtualNetworkStore } from '../../../core/network'
import { useSystemStore } from '../../../core/state/system.store'
import type { SystemPhase } from '../../../core/types/system.types'
import { useDesktopStore } from '../../shell/core/desktop.store'
import { deviceIPv6, deviceMac } from './device.address'
import { defaultPortalAccount } from './kiosk.setup'
import { appLoad, availableUpdates, nextId, TOTAL_MEMORY, UPDATED_BUILD, useKioskStore } from './kiosk.store'
import {
  kioskAppIds, startupAppIds, type DeviceFile, type DeviceLog, type DeviceProcess, type DiagnosticLevel,
  type KioskAppId, type PerformanceSample, type StartupAppId, type UpdateState,
} from './kiosk.types'

/* ========================================
   WCOS Virtual Device
   What the board tells about itself and what
   it can be asked to do. Its screen, its
   console and its portal use the same door.
   ======================================== */

export const deviceModel = 'Reborn Board 3'
export const usbDevices = ['Generic USB Hub', 'HID Keyboard Device', 'USB Optical Mouse', 'Reborn Board LED (GPIO 5)'] as const

const system: readonly (readonly [pid: number, name: string, user: string, megabytes: number])[] = [
  [4, 'System', 'SYSTEM', 3], [268, 'smss.exe', 'SYSTEM', 1], [372, 'csrss.exe', 'SYSTEM', 4],
  [440, 'wininit.exe', 'SYSTEM', 5], [512, 'services.exe', 'SYSTEM', 6], [528, 'lsass.exe', 'SYSTEM', 11],
  [716, 'svchost.exe', 'LOCAL SERVICE', 23], [904, 'svchost.exe', 'NETWORK SERVICE', 31],
  [1180, 'WebManagement.exe', 'SYSTEM', 14], [1236, 'IoTShell.exe', 'DefaultAccount', 28],
  [1402, 'WUDFHost.exe', 'LOCAL SERVICE', 9], [1588, 'MsMpEng.exe', 'SYSTEM', 71],
]
const executables: Record<KioskAppId, string> = {
  device: 'IoTCoreDefaultApp.exe', edge: 'msedge.exe', github: 'GitHub.exe', mnist: 'DigitsML.exe', update: 'UpdateSettings.exe',
}
const pidOf = (app: KioskAppId) => 2100 + kioskAppIds.indexOf(app) * 164

export function processesOf(running: readonly KioskAppId[], sample?: PerformanceSample): readonly DeviceProcess[] {
  const cpu = sample?.cpu ?? 4
  const weight = running.reduce((sum, app) => sum + appLoad[app][0], 4)
  return [
    ...running.map(app => ({
      pid: pidOf(app), name: executables[app], user: 'DefaultAccount', app,
      cpu: cpu * appLoad[app][0] / weight, megabytes: appLoad[app][1],
    })),
    ...system.map(([pid, name, user, megabytes], index) => ({
      pid, name, user, megabytes, app: null, cpu: index % 4 === 0 ? cpu / weight : 0,
    })),
  ]
}

export interface DeviceSnapshot {
  readonly name: string
  readonly language: string
  readonly model: string
  readonly build: string
  readonly phase: SystemPhase
  readonly ip: string | null
  readonly port: number
  readonly served: boolean
  readonly mac: string
  readonly ipv6: string
  readonly network: string | null
  readonly networks: readonly { readonly id: string; readonly name: string; readonly signal: number; readonly secured: boolean }[]
  readonly bootedAt: number
  readonly app: KioskAppId
  readonly running: readonly KioskAppId[]
  readonly startup: StartupAppId
  readonly assigned: boolean
  readonly samples: readonly PerformanceSample[]
  readonly processes: readonly DeviceProcess[]
  readonly logs: readonly DeviceLog[]
  readonly files: readonly DeviceFile[]
  readonly update: UpdateState
  readonly batch: boolean
  readonly led: { readonly on: boolean; readonly interval: number }
  readonly remote: boolean
  readonly diagnostics: DiagnosticLevel
  readonly location: boolean
  readonly volume: number
  readonly express: boolean
}

export function readDevice(): DeviceSnapshot {
  const device = useKioskStore.getState()
  const state = useSystemStore.getState()
  const { connection, networks } = useVirtualNetworkStore.getState()
  return {
    name: state.deviceName ?? 'REBORN', language: state.preferences.displayLanguage,
    model: deviceModel, build: device.build, phase: state.phase,
    ip: connection ? device.address.ip : null, port: device.address.port, served: device.address.real,
    mac: deviceMac, ipv6: deviceIPv6,
    network: networks.find(item => item.id === connection?.networkId)?.name ?? null,
    networks: networks.filter(item => item.available && item.interfaceType === 'wifi')
      .map(item => ({ id: item.id, name: item.name, signal: item.signalStrength, secured: item.security !== 'open' })),
    bootedAt: device.bootedAt, app: device.app, running: device.running, startup: device.startup, assigned: device.assigned,
    samples: device.samples, processes: processesOf(device.running, device.samples.at(-1)),
    logs: device.logs, files: device.files, update: device.update, batch: device.batch, led: device.led,
    remote: device.remote, diagnostics: device.diagnostics, location: state.privacySettings.location,
    volume: useDesktopStore.getState().volume, express: state.preferences.experienceMode === 'express',
  }
}

/* ORDERS */

export type DeviceOrder =
  | { readonly do: 'power'; readonly action: 'restart' | 'shutdown' }
  | { readonly do: 'open' | 'close'; readonly app: KioskAppId }
  | { readonly do: 'startup'; readonly app: StartupAppId; readonly assigned: boolean }
  | { readonly do: 'kill'; readonly pid: number }
  | { readonly do: 'run'; readonly line: string }
  | { readonly do: 'update'; readonly action: 'check' | 'install' }
  | { readonly do: 'batch' | 'remote' | 'location'; readonly on: boolean }
  | { readonly do: 'led'; readonly on: boolean; readonly interval: number }
  | { readonly do: 'diagnostics'; readonly level: DiagnosticLevel }
  | { readonly do: 'password'; readonly current: string; readonly next: string }
  | { readonly do: 'message'; readonly text: string }
  | { readonly do: 'network'; readonly id: string | null }
  | { readonly do: 'rename'; readonly name: string }
  | { readonly do: 'volume'; readonly value: number }
  | { readonly do: 'save-file'; readonly name: string; readonly text: string }
  | { readonly do: 'delete-file'; readonly name: string }

export type OrderError = 'locked' | 'denied' | 'invalid' | 'password'
export type OrderResult = { readonly error?: OrderError; readonly output?: readonly string[] }

const done: OrderResult = {}
const fail = (error: OrderError): OrderResult => ({ error })
export const MAX_FILE = 16_000

/* Orders may arrive from another tab or device: nothing in them is trusted. */
export function orderDevice(order: DeviceOrder): OrderResult {
  const device = useKioskStore.getState()
  const state = useSystemStore.getState()
  const known = (app: unknown): app is KioskAppId => kioskAppIds.includes(app as KioskAppId)

  switch (order.do) {
    case 'power':
      if (order.action !== 'restart' && order.action !== 'shutdown') return fail('invalid')
      return state.powerShell(order.action) ? done : fail('locked')
    case 'open':
      if (!known(order.app)) return fail('invalid')
      // Nobody opens an app in a device that no one has unlocked.
      if (state.phase !== 'desktop') return fail('locked')
      if (device.confined && order.app !== device.startup) return fail('denied')
      device.open(order.app)
      return done
    case 'close':
      if (!known(order.app) || order.app === 'device' || device.confined) return fail('denied')
      device.close(order.app)
      return done
    case 'startup': {
      if (!startupAppIds.includes(order.app)) return fail('invalid')
      device.set({ startup: order.app, assigned: order.assigned === true && order.app !== 'device' })
      device.log('info', 'IoTShellInfrastructure', `Startup app changed: ${order.app}`)
      return done
    }
    case 'kill': {
      const process = processesOf(device.running).find(item => item.pid === order.pid)
      if (!process) return fail('invalid')
      if (!process.app || process.app === 'device' || device.confined) return fail('denied')
      device.close(process.app)
      return done
    }
    case 'run':
      return typeof order.line === 'string' ? { output: runLine(order.line.slice(0, 200)) } : fail('invalid')
    case 'update':
      if (order.action === 'install') device.installUpdates()
      else device.checkUpdates()
      return done
    case 'batch': device.set({ batch: order.on === true }); return done
    case 'remote': device.set({ remote: order.on === true }); return done
    case 'location': state.setPrivacySetting('location', order.on === true); return done
    case 'led':
      device.set({ led: { on: order.on === true, interval: Math.max(60, Math.min(10_000, Number(order.interval) || 1000)) } })
      return done
    case 'diagnostics':
      if (order.level !== 'basic' && order.level !== 'full') return fail('invalid')
      device.set({ diagnostics: order.level })
      state.setPrivacySetting('diagnostics', order.level === 'full')
      return done
    case 'password':
      if (order.current !== device.portalPassword) return fail('password')
      if (typeof order.next !== 'string' || order.next.length < 4 || order.next.length > 64) return fail('invalid')
      device.set({ portalPassword: order.next })
      return done
    case 'message': {
      const text = typeof order.text === 'string' ? order.text.trim().slice(0, 180) : ''
      if (!text) return fail('invalid')
      device.set({ message: { text, id: nextId() } })
      return done
    }
    case 'network': {
      const network = useVirtualNetworkStore.getState()
      if (order.id === null) network.disconnect()
      else if (network.networks.some(item => item.id === order.id && item.available)) void network.connect(order.id, true)
      else return fail('invalid')
      return done
    }
    case 'rename':
      if (typeof order.name !== 'string' || !isValidDeviceName(order.name)) return fail('invalid')
      useSystemStore.setState({ deviceName: order.name })
      return done
    case 'volume':
      useDesktopStore.getState().update({ volume: Math.max(0, Math.min(100, Math.round(Number(order.value) || 0))) })
      return done
    case 'save-file': {
      const name = typeof order.name === 'string' ? order.name.trim() : ''
      if (!/^[\w .()-]{1,60}$/.test(name) || typeof order.text !== 'string' || order.text.length > MAX_FILE) return fail('invalid')
      device.set({ files: [{ name, text: order.text, at: Date.now() }, ...device.files.filter(item => item.name !== name)].slice(0, 40) })
      return done
    }
    case 'delete-file':
      device.set({ files: device.files.filter(item => item.name !== order.name) })
      return done
    default:
      return fail('invalid')
  }
}

/* COMMAND LINE */

export const commandNames = [
  'cls', 'date', 'dir', 'echo', 'help', 'hostname', 'iotstartup', 'ipconfig', 'led', 'ping', 'setcomputername',
  'shutdown', 'systeminfo', 'taskkill', 'tasklist', 'type', 'ver', 'whoami', 'winver', 'wuauclt',
] as const

/* As in Windows IoT Core, the console answers in English. */
export function runLine(line: string): readonly string[] {
  const [name = '', ...words] = line.trim().split(/\s+/)
  const rest = line.trim().slice(name.length).trim()
  const device = useKioskStore.getState()
  const now = readDevice()
  const refused = (result: OrderResult, text: string) => result.error ? ['Access is denied.'] : [text]
  const appOf = (value = '') => startupAppIds.find(id => id === value.toLowerCase())

  switch (name.toLowerCase()) {
    case '': return []
    case 'help': return ['Commands of this virtual device:', '', ...commandNames.map(item => `  ${item}`)]
    case 'ver': return ['', `Windows Core OS - The Reborn [Version ${now.build}]`]
    case 'winver': return [`Windows Core OS - The Reborn, Kiosk. OS build ${now.build}`]
    case 'hostname': return [now.name]
    case 'whoami': return [`${now.name.toLowerCase()}\\${defaultPortalAccount.user}`]
    case 'date': return [new Date().toISOString().replace('T', ' ').slice(0, 19) + ' UTC']
    case 'echo': return [rest || 'ECHO is on.']
    case 'dir': return [
      ' Directory of C:\\Data\\Users\\DefaultAccount\\Documents', '',
      ...now.files.map(file => `${new Date(file.at).toISOString().slice(0, 16).replace('T', '  ')}  ${String(file.text.length).padStart(9)} ${file.name}`),
      `${String(now.files.length).padStart(16)} File(s)`,
    ]
    case 'type': {
      const file = now.files.find(item => item.name.toLowerCase() === rest.toLowerCase())
      return file ? file.text.split(/\r?\n/) : ['The system cannot find the file specified.']
    }
    case 'ipconfig': return ['Windows IP Configuration', '', 'Wireless LAN adapter Wi-Fi:', '', ...(now.ip ? [
      `   Physical Address. . . . . : ${now.mac}`, `   Link-local IPv6 Address . : ${now.ipv6}`,
      `   IPv4 Address. . . . . . . : ${now.ip}`, '   Subnet Mask . . . . . . . : 255.255.255.0',
      `   Default Gateway . . . . . : ${now.ip.replace(/\d+$/, '1')}`] : ['   Media State . . . . . . . : Media disconnected'])]
    case 'ping': {
      if (!words[0]) return ['Usage: ping target_name']
      const local = ['localhost', '127.0.0.1', now.name.toLowerCase(), now.ip].includes(words[0].toLowerCase())
      if (!local && !now.ip) return [`Ping request could not find host ${words[0]}.`]
      return [`Pinging ${words[0]} with 32 bytes of data (simulated):`,
        ...Array.from({ length: 4 }, () => `Reply: bytes=32 time${local ? '<1' : `=${12 + Math.floor(Math.random() * 20)}`}ms TTL=${local ? 128 : 57}`)]
    }
    case 'systeminfo': {
      const last = now.samples.at(-1)
      return [`Host Name:        ${now.name}`, `OS Name:          Windows Core OS - The Reborn (Kiosk)`, `OS Version:       ${now.build}`,
        `System Model:     ${now.model}`, 'Processor:        4 cores, ARM64, 1.2 GHz', `Total Memory:     ${TOTAL_MEMORY} MB`,
        `Memory In Use:    ${Math.round((last?.memory ?? 0) / 100 * TOTAL_MEMORY)} MB`, `System Boot Time: ${new Date(now.bootedAt).toISOString()}`]
    }
    case 'tasklist': return ['Image Name                 PID     Mem Usage', '========================= ===== ============',
      ...now.processes.map(item => `${item.name.padEnd(25)} ${String(item.pid).padStart(5)} ${`${(item.megabytes * 1024).toLocaleString('en-US')} K`.padStart(12)}`)]
    case 'taskkill': {
      const pid = Number(words[words.findIndex(word => word.toLowerCase() === '/pid') + 1])
      const found = now.processes.find(item => item.pid === pid)
      if (!found) return ['Usage: taskkill /pid number', 'ERROR: The process was not found.']
      return refused(orderDevice({ do: 'kill', pid }), `SUCCESS: The process "${found.name}" with PID ${pid} has been terminated.`)
    }
    case 'iotstartup': {
      const app = appOf(words[1])
      if (words[0]?.toLowerCase() === 'list') return startupAppIds.map(id => `${id === now.startup ? 'Headed   *' : 'Headed    '} ${id}`)
      if (words[0]?.toLowerCase() !== 'add' || !app) return ['Usage: iotstartup list', `       iotstartup add ${startupAppIds.join('|')}`]
      orderDevice({ do: 'startup', app, assigned: false })
      return [`Set startup app to ${app}`]
    }
    case 'setcomputername':
      return orderDevice({ do: 'rename', name: words[0] ?? '' }).error ? ['Usage: setcomputername new_name'] : [`Set computer name to ${words[0]}. Success`]
    case 'led': {
      const off = words[0]?.toLowerCase() === 'off'
      if (!words[0]) return ['Usage: led on|off|milliseconds', `The light blinks every ${now.led.interval} ms.`]
      orderDevice({ do: 'led', on: !off, interval: Number(words[0]) || now.led.interval })
      return ['The operation completed successfully.']
    }
    case 'wuauclt': {
      device.checkUpdates()
      return [device.build === UPDATED_BUILD ? 'This device is up to date.' : `Looking for ${availableUpdates(device.batch).length} updates. See Windows Update.`]
    }
    case 'shutdown': {
      const action = words.includes('/r') ? 'restart' : words.includes('/s') ? 'shutdown' : null
      if (!action) return ['Usage: shutdown /r | /s']
      window.setTimeout(() => orderDevice({ do: 'power', action }), 900)
      return [action === 'restart' ? 'Restarting...' : 'Shutting down...']
    }
    default: return [`'${name}' is not recognized as an internal or external command,`, 'operable program or batch file. Type help to see the commands.']
  }
}
