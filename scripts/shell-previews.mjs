// Takes the pictures of the "Change your Windows experience" panel from the real
// shells: node scripts/shell-previews.mjs [shell ...]
// It needs the development server (npm run dev) and Google Chrome.
import { spawn } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const LAB = process.env.WCOS_LAB ?? 'http://localhost:5173/oobe-lab.html'
const CHROME = process.env.CHROME_PATH ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const OUT = 'src/assets/mshell'
const languages = ['es', 'en', 'pt-BR']

/* What tells that each shell is there, and what is opened to recognize it. */
const shells = {
  'windows-10x': { ready: '.x10-taskbar', wait: 3500, open: "document.querySelector('.x10-taskbar button').click()" },
  aruba: { ready: '.aruba-taskbar', wait: 3000 },
  scarlett: { ready: '.sc-home', wait: 11000 },
  oasis: { ready: '.oa-dock', wait: 1500, open: "document.querySelector('.oa-dock p button')?.click();await sleep(300);document.querySelector('[data-start]').click()" },
  kiosk: { ready: '.ki-desktop', wait: 2500, open: "document.querySelector('.ki-notice > button')?.click()" },
}
const wanted = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(shells)
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))

// The same hour in every picture, and nobody's name.
const clock = `{const Real=Date,start=Real.now(),at=new Real();at.setHours(10,8,0,0);const shift=at.getTime()-start;
window.Date=class extends Real{constructor(...a){a.length?super(...a):super(Real.now()+shift)}static now(){return Real.now()+shift}};performance.setResourceTimingBufferSize(5000)}`

async function open() {
  const profile = mkdtempSync(join(tmpdir(), 'wcos-previews-'))
  const child = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--mute-audio', '--hide-scrollbars', 'about:blank'], { stdio: 'ignore' })
  for (let i = 0; i < 100 && !existsSync(join(profile, 'DevToolsActivePort')); i++) await sleep(100)
  await sleep(200)
  const port = readFileSync(join(profile, 'DevToolsActivePort'), 'utf8').split('\n')[0]
  const page = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(item => item.type === 'page')
  const socket = new WebSocket(page.webSocketDebuggerUrl)
  await new Promise(resolve => { socket.onopen = resolve })
  let id = 0
  const waiting = new Map()
  socket.onmessage = message => {
    const data = JSON.parse(message.data)
    waiting.get(data.id)?.(data)
    waiting.delete(data.id)
  }
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    waiting.set(++id, data => data.error ? reject(new Error(data.error.message)) : resolve(data.result))
    socket.send(JSON.stringify({ id, method, params }))
  })
  const run = async body => {
    const { result, exceptionDetails } = await send('Runtime.evaluate', { expression: `(async()=>{const sleep=ms=>new Promise(r=>setTimeout(r,ms));const until=async f=>{for(let i=0;i<400;i++){if(f())return;await sleep(100)}throw new Error('timeout: '+f)};${body}})()`, awaitPromise: true, returnByValue: true })
    if (exceptionDetails) throw new Error(exceptionDetails.exception?.description)
    return result.value
  }
  const close = async () => {
    await send('Browser.close').catch(() => undefined)
    child.kill()
    await sleep(500)
    try { rmSync(profile, { recursive: true, force: true }) } catch { /* Windows may still hold it. */ }
  }
  return { send, run, close }
}

async function take(language) {
  mkdirSync(join(OUT, language), { recursive: true })
  const { send, run, close } = await open()
  try {
    await send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 900, deviceScaleFactor: 1, mobile: false })
    await send('Emulation.setFocusEmulationEnabled', { enabled: true })
    await send('Page.enable')
    await send('Page.addScriptToEvaluateOnNewDocument', { source: clock })
    for (const shell of wanted) {
      await send('Page.navigate', { url: LAB })
      await sleep(1500)
      await run(`await until(()=>document.querySelector('.wcos-lab select'));
        const pick=value=>{const s=[...document.querySelectorAll('.wcos-lab select')].find(s=>[...s.options].some(o=>o.value===value));Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,'value').set.call(s,value);s.dispatchEvent(new Event('change',{bubbles:true}))};
        pick('${language}');pick('${shell}');await sleep(700);
        const url=performance.getEntriesByType('resource').map(e=>e.name).find(name=>/system\\.store/.test(name));const store=(await import(url)).useSystemStore;
        [...document.querySelectorAll('.wcos-lab button')].find(b=>b.textContent.trim()==='Ir al shell').click();document.querySelector('.wcos-lab').style.display='none';
        await until(()=>['lockscreen','signin','desktop'].includes(store.getState().phase));
        store.setState(s=>({userAccount:{...s.userAccount,displayName:'Windows'}}));
        if(store.getState().phase!=='desktop'){store.getState().showShellSignIn();const a=store.getState().userAccount;store.getState().authenticateShell(a.kind==='local'?a.password:a.pin)}
        await until(()=>store.getState().phase==='desktop'&&document.querySelector('${shells[shell].ready}'));await sleep(${shells[shell].wait})`)
      const shoot = async (name, scale, quality) => {
        const { data } = await send('Page.captureScreenshot', { format: 'webp', quality, clip: { x: 0, y: 0, width: 1600, height: 900, scale } })
        writeFileSync(join(OUT, language, `${name}.webp`), Buffer.from(data, 'base64'))
      }
      if (shell === 'windows-10x') await shoot('windows-10x-desktop', .3, 82)
      if (shells[shell].open) { await run(shells[shell].open); await sleep(1500); await run('document.activeElement?.blur()'); await sleep(200) }
      await shoot(shell, 1, 84)
      await shoot(`${shell}-small`, .3, 82)
      console.log(language, shell)
    }
  } finally { await close() }
}

const results = await Promise.allSettled(languages.map(take))
for (const { reason } of results) if (reason) { console.error(reason); process.exitCode = 1 }
