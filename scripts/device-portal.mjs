/* ========================================
   WCOS Device Portal server
   npm run portal [-- --port 8080] [--local]

   Serves the built simulator to the local network and carries the messages
   between the virtual Kiosk device and its portal:

     http://<address of this computer>:8080        the portal
     http://<address of this computer>:8080/wcos   the simulator

   It only reads the "dist" folder and never touches the computer: the device
   that the portal manages is the fictional one of the simulator.
   ======================================== */
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { randomUUID } from 'node:crypto'
import { networkInterfaces } from 'node:os'
import { extname, join, normalize, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../dist', import.meta.url))
const asked = process.argv[process.argv.indexOf('--port') + 1]
const port = process.argv.includes('--port') ? Number(asked) : 8080
/* "--local" keeps it out of the network. */
const local = process.argv.includes('--local')
const MAX_BODY = 64 * 1024
const PATIENCE = 4000

const types = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.mp4': 'video/mp4', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf',
}

/* Private IPv4 of the computer; virtual adapters go last. */
function localAddress() {
  const found = Object.entries(networkInterfaces()).flatMap(([name, list]) => (list ?? [])
    .filter(item => item.family === 'IPv4' && !item.internal && !item.address.startsWith('169.254.'))
    .map(item => ({ address: item.address, virtual: /virtual|vethernet|wsl|docker|vmware|vbox|hyper-v|tailscale/i.test(name) })))
  return found.sort((a, b) => Number(a.virtual) - Number(b.virtual))[0]?.address ?? '127.0.0.1'
}
const ip = local ? '127.0.0.1' : localAddress()

/* Another website cannot reach the server with a borrowed name. */
function trustedHost(host = '') {
  const name = host.replace(/:\d+$/, '').toLowerCase()
  return name === 'localhost' || /^\d{1,3}(\.\d{1,3}){3}$/.test(name)
}

let device = null
const waiting = new Map()

function send(response, status, body, headers = {}) {
  response.writeHead(status, { 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer', ...headers })
  response.end(body)
}
const json = (response, status, value) =>
  send(response, status, JSON.stringify(value), { 'Content-Type': types['.json'], 'Cache-Control': 'no-store' })

async function readBody(request) {
  const parts = []
  let size = 0
  for await (const part of request) {
    size += part.length
    if (size > MAX_BODY) throw new Error('too large')
    parts.push(part)
  }
  return JSON.parse(Buffer.concat(parts).toString('utf8'))
}

async function messages(request, response, path) {
  if (path === '/__portal/device' && request.method === 'GET') {
    // The last simulator that was opened is the device; only this computer may be it.
    if (!/^(::1|::ffff:127\.|127\.)/.test(request.socket.remoteAddress ?? '') && request.socket.remoteAddress?.replace('::ffff:', '') !== ip) return json(response, 403, null)
    device?.end()
    device = response
    response.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', Connection: 'keep-alive' })
    response.write(': ready\n\n')
    const alive = setInterval(() => response.write(': \n\n'), 20_000)
    request.on('close', () => { clearInterval(alive); if (device === response) device = null })
    return
  }

  const origin = request.headers.origin
  if (request.method !== 'POST' || !/^application\/json/.test(request.headers['content-type'] ?? '') ||
      (origin && origin !== `http://${request.headers.host}`)) return json(response, 403, null)
  const body = await readBody(request)

  if (path === '/__portal/reply') {
    waiting.get(body.id)?.(body.reply ?? null)
    return json(response, 200, true)
  }
  if (path !== '/__portal/request') return json(response, 404, null)
  if (!device) return json(response, 503, null)
  const id = randomUUID()
  const reply = await new Promise(resolve => {
    const timer = setTimeout(() => resolve(null), PATIENCE)
    waiting.set(id, value => { clearTimeout(timer); resolve(value) })
    device.write(`data: ${JSON.stringify({ id, request: body })}\n\n`)
  })
  waiting.delete(id)
  json(response, reply ? 200 : 503, reply)
}

async function files(request, response, path) {
  if (request.method !== 'GET' && request.method !== 'HEAD') return send(response, 405, '')
  const page = path === '/' ? 'device-portal.html' : /^\/wcos\/?$/.test(path) ? 'index.html' : null
  const file = normalize(join(root, page ?? decodeURIComponent(path)))
  if (!file.startsWith(root + sep)) return send(response, 403, '')

  let content = await readFile(file)
  const headers = { 'Content-Type': types[extname(file).toLowerCase()] ?? 'application/octet-stream', 'Cache-Control': page ? 'no-store' : 'max-age=3600' }
  if (page) content = Buffer.from(content.toString('utf8').replace('<head>', `<head>\n    <meta name="wcos-portal" content="${ip}:${port}" />`))

  // Browsers ask for videos in parts.
  const range = request.headers.range?.match(/^bytes=(\d*)-(\d*)$/)
  if (range && (range[1] || range[2])) {
    const start = range[1] ? Number(range[1]) : Math.max(0, content.length - Number(range[2]))
    const end = Math.min(content.length - 1, range[1] && range[2] ? Number(range[2]) : content.length - 1)
    if (start > end) return send(response, 416, '', { 'Content-Range': `bytes */${content.length}` })
    return send(response, 206, content.subarray(start, end + 1), { ...headers, 'Accept-Ranges': 'bytes', 'Content-Range': `bytes ${start}-${end}/${content.length}` })
  }
  send(response, 200, request.method === 'HEAD' ? '' : content, { ...headers, 'Accept-Ranges': 'bytes' })
}

const server = createServer((request, response) => {
  const path = new URL(request.url ?? '/', 'http://localhost').pathname
  if (!trustedHost(request.headers.host)) return send(response, 403, '')
  Promise.resolve(path.startsWith('/__portal/') ? messages(request, response, path) : files(request, response, path))
    .catch(error => { if (!response.headersSent) send(response, error?.code === 'ENOENT' || error?.code === 'EISDIR' ? 404 : 400, '') })
})

server.on('error', error => {
  console.error(error.code === 'EADDRINUSE'
    ? `El puerto ${port} ya está en uso. Prueba con: npm run portal -- --port 8081`
    : error.message)
  process.exit(1)
})

if (!Number.isInteger(port) || port < 1024 || port > 65535) {
  console.error('El puerto tiene que ser un número entre 1024 y 65535.')
  process.exit(1)
}
server.listen(port, local ? '127.0.0.1' : '0.0.0.0', () => {
  console.log(`
  Portal del dispositivo   http://${ip}:${port}
  Simulador                http://localhost:${port}/wcos

  Abre el simulador en este equipo y entra a Kiosk. El portal se puede abrir
  ${local ? 'solo en este equipo' : 'desde cualquier dispositivo de tu red local'}. Todo es simulado.
  Ctrl+C para terminar.
`)
})
