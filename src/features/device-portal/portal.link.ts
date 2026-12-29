import { PORTAL_CHANNEL, SERVER_PATH, type PortalLink, type PortalReply } from './portal.protocol'

const PATIENCE = 1200

/* Another tab of this browser. */
function createTabLink(): PortalLink {
  const channel = new BroadcastChannel(PORTAL_CHANNEL)
  const waiting = new Map<string, (reply: PortalReply) => void>()
  channel.onmessage = (event: MessageEvent<{ id: string; reply?: PortalReply }>) => {
    const { id, reply } = event.data
    if (reply) waiting.get(id)?.(reply)
  }
  return request => new Promise(resolve => {
    const id = crypto.getRandomValues(new Uint32Array(3)).join('-')
    const finish = (reply: PortalReply | null) => { window.clearTimeout(timer); waiting.delete(id); resolve(reply) }
    const timer = window.setTimeout(() => finish(null), PATIENCE)
    waiting.set(id, finish)
    channel.postMessage({ id, request })
  })
}

/* Another device of the network, through "npm run portal". */
const serverLink: PortalLink = async request => {
  try {
    const response = await fetch(`${SERVER_PATH}/request`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(request),
    })
    return response.ok ? await response.json() as PortalReply | null : null
  } catch { return null }
}

export function createPortalLink(): PortalLink {
  return document.querySelector('meta[name="wcos-portal"]') ? serverLink : createTabLink()
}
