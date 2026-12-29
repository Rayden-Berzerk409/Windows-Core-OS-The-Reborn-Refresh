import { useSystemStore } from '../../core/state/system.store'
import { orderDevice, readDevice } from '../kiosk/core/device'
import { deviceModel } from '../kiosk/core/device'
import { defaultPortalAccount } from '../kiosk/core/kiosk.setup'
import { useKioskStore } from '../kiosk/core/kiosk.store'
import { PORTAL_CHANNEL, SERVER_PATH, type PortalLink, type PortalReply, type PortalRequest } from './portal.protocol'

/* ========================================
   WCOS Device Portal, side of the device
   ======================================== */

const tokens = new Set<string>()

const available = () => {
  const { activeShell, phase } = useSystemStore.getState()
  return activeShell === 'kiosk' && ['lockscreen', 'signin', 'shell-welcome', 'desktop'].includes(phase)
}

export function answerPortal(request: PortalRequest): PortalReply | null {
  // Turned off, restarting or using another shell, the device does not answer.
  if (!available()) return null
  const device = useKioskStore.getState()

  if (request.ask === 'hello') return {
    reply: 'hello', name: useSystemStore.getState().deviceName ?? '', model: deviceModel,
    language: useSystemStore.getState().preferences.displayLanguage, open: device.portalOpen,
  }
  if (!device.portalOpen) return { reply: 'refused' }
  if (request.ask === 'sign-in') {
    if (String(request.user).trim().toLowerCase() !== defaultPortalAccount.user || request.password !== device.portalPassword) {
      device.log('warning', 'WebManagement', 'Sign-in refused')
      return { reply: 'refused' }
    }
    const token = crypto.getRandomValues(new Uint32Array(4)).join('-')
    tokens.add(token)
    device.log('info', 'WebManagement', 'Administrator signed in')
    return { reply: 'signed-in', token }
  }
  if (!tokens.has(request.token)) return { reply: 'refused' }
  if (request.ask === 'state') return { reply: 'state', device: readDevice() }
  if (request.ask === 'order' && request.order) return { reply: 'done', result: orderDevice(request.order) }
  return { reply: 'refused' }
}

/* The portal inside the browser of the device itself. */
export const localLink: PortalLink = async request => answerPortal(request)

/* A new password or closing the portal signs everyone out. */
useKioskStore.subscribe((state, previous) => {
  if (state.portalPassword !== previous.portalPassword || (previous.portalOpen && !state.portalOpen)) tokens.clear()
})

interface Envelope { readonly id: string; readonly request: PortalRequest }

/* Answers other tabs of this browser and, if the portal server delivered this
   page, whoever opens the address of the computer from another device. */
export function servePortal(): () => void {
  const channel = typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel(PORTAL_CHANNEL)
  if (channel) channel.onmessage = (event: MessageEvent<Envelope & { reply?: PortalReply }>) => {
    const { id, request } = event.data ?? {}
    if (typeof id !== 'string' || !request) return
    const reply = answerPortal(request)
    if (reply) channel.postMessage({ id, reply })
  }

  const { address } = useKioskStore.getState()
  const source = address.real ? new EventSource(`${SERVER_PATH}/device`) : null
  if (source) source.onmessage = event => {
    const { id, request } = JSON.parse(event.data as string) as Envelope
    void fetch(`${SERVER_PATH}/reply`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, reply: answerPortal(request) }),
    }).catch(() => undefined)
  }

  return () => { channel?.close(); source?.close() }
}
