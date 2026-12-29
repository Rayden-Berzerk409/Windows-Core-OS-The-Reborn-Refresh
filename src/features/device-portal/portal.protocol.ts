import type { DeviceOrder, DeviceSnapshot, OrderResult } from '../kiosk/core/device'

/* Conversation between the portal and the device. Both may live in the same
   page, in two tabs, or in two devices joined by the portal server. */
export const PORTAL_CHANNEL = 'wcos-device-portal'
export const SERVER_PATH = '/__portal'

export type PortalRequest =
  | { readonly ask: 'hello' }
  | { readonly ask: 'sign-in'; readonly user: string; readonly password: string }
  | { readonly ask: 'state'; readonly token: string }
  | { readonly ask: 'order'; readonly token: string; readonly order: DeviceOrder }

export type PortalReply =
  | { readonly reply: 'hello'; readonly name: string; readonly model: string; readonly language: string; readonly open: boolean }
  | { readonly reply: 'signed-in'; readonly token: string }
  | { readonly reply: 'refused' }
  | { readonly reply: 'state'; readonly device: DeviceSnapshot }
  | { readonly reply: 'done'; readonly result: OrderResult }

/* Null: no device answered. */
export type PortalLink = (request: PortalRequest) => Promise<PortalReply | null>
