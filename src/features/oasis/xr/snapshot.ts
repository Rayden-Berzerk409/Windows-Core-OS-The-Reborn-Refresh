import { boundsOf } from '../world/stage'

/* Draws a piece of the interface as a picture. The glasses and the photos only
   understand pictures, so the same window that React keeps alive is copied
   into an SVG with its styles. Nothing leaves the browser. */
const SVG = 'http://www.w3.org/2000/svg'
const XHTML = 'http://www.w3.org/1999/xhtml'

const known = new Map<string, Promise<string>>()
function inline(url: string): Promise<string> {
  if (url.startsWith('data:')) return Promise.resolve(url)
  let ready = known.get(url)
  if (!ready) {
    ready = fetch(url).then(response => response.ok ? response.blob() : Promise.reject(new Error(url))).then(blob => new Promise<string>((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(String(reader.result))
      reader.onerror = () => reject(new Error(url))
      reader.readAsDataURL(blob)
    })).catch(() => '')
    known.set(url, ready)
  }
  return ready
}
async function inlineUrls(css: string): Promise<string> {
  const urls = [...new Set([...css.matchAll(/url\(["']?([^"')]+)["']?\)/g)].map(match => match[1]))].filter(url => !url.startsWith('data:') && !url.startsWith('#'))
  const data = await Promise.all(urls.map(url => inline(new URL(url, document.baseURI).href)))
  return urls.reduce((text, url, i) => text.split(url).join(data[i] || 'data:,'), css)
}

let sheet: { readonly count: number; readonly css: string } | null = null
/* Rules of the page that may reach a window of Oasis. */
async function styles(): Promise<string> {
  const sheets = [...document.styleSheets]
  const count = sheets.reduce((sum, item) => { try { return sum + item.cssRules.length } catch { return sum } }, 0)
  if (sheet?.count === count) return sheet.css
  const text = sheets.flatMap(item => { try { return [...item.cssRules] } catch { return [] } })
    .filter(rule => !(rule instanceof CSSFontFaceRule) && !(rule instanceof CSSKeyframesRule))
    // The picture is its own screen: the questions about size are answered here.
    .flatMap(rule => !(rule instanceof CSSMediaRule) ? [rule] : matchMedia(rule.conditionText).matches ? [...rule.cssRules] : [])
    .map(rule => rule.cssText)
    .filter(rule => !/^\.(wcos-(setup|lab)|aruba|ar-|sc-|scarlett|kiosk|ki-|pad-|winre|recovery)/.test(rule)).join('\n')
  const css = await inlineUrls(text)
  sheet = { count, css }
  return css
}

export async function snapshot(element: HTMLElement, density = 1.5): Promise<HTMLImageElement | null> {
  const { left, top, width, height } = boundsOf(element)
  if (!width || !height) return null
  const copy = element.cloneNode(true) as HTMLElement
  const from = [element, ...element.querySelectorAll<HTMLElement>('*')], to = [copy, ...copy.querySelectorAll<HTMLElement>('*')]
  const pending: Promise<void>[] = []
  from.forEach((source, i) => {
    const target = to[i]
    if (source.scrollTop || source.scrollLeft) {
      for (const child of target.children) (child as HTMLElement).style.transform = `translate(${-source.scrollLeft}px, ${-source.scrollTop}px)`
    }
    if (source instanceof HTMLInputElement) {
      if (source.checked) target.setAttribute('checked', '')
      target.setAttribute('value', source.value)
    } else if (source instanceof HTMLTextAreaElement) target.textContent = source.value
    else if (source instanceof HTMLSelectElement) target.querySelectorAll('option').forEach((option, k) => option.toggleAttribute('selected', k === source.selectedIndex))
    else if (source instanceof HTMLImageElement && source.src) pending.push(inline(source.currentSrc || source.src).then(data => { target.removeAttribute('loading'); target.setAttribute('src', data) }))
    else if (source instanceof HTMLCanvasElement) {
      const image = document.createElement('img')
      try { image.src = source.toDataURL() } catch { /* A canvas with foreign pictures stays empty. */ }
      image.className = source.className
      image.style.cssText = source.style.cssText
      target.replaceWith(image)
    } else if (source instanceof HTMLIFrameElement || source instanceof HTMLVideoElement) {
      const note = document.createElement('div')
      note.setAttribute('style', 'display:grid;place-items:center;width:100%;height:100%;background:#20233c;color:#fff')
      note.textContent = source.title
      target.replaceWith(note)
    }
    if (source === document.activeElement) target.setAttribute('data-focused', '')
    const style = target.getAttribute('style')
    if (style?.includes('url(')) pending.push(inlineUrls(style).then(text => target.setAttribute('style', text)))
  })
  const [css] = await Promise.all([styles(), ...pending])
  copy.style.transform = 'none'
  copy.style.translate = 'none'
  copy.style.position = 'absolute'
  copy.style.left = `${-left}px`
  copy.style.top = `${-top}px`
  copy.style.visibility = 'visible'
  /* The rules look at the ancestors, so they come along, empty. */
  let whole: HTMLElement = copy
  for (let parent = element.parentElement; parent && parent !== document.body; parent = parent.parentElement) {
    const shell = parent.cloneNode(false) as HTMLElement
    shell.style.cssText += ';position:static;transform:none;perspective:none;width:auto;height:auto;inset:auto;margin:0;padding:0;border:0;overflow:visible;opacity:1;background:none;display:block'
    shell.append(whole)
    whole = shell
  }
  const base = getComputedStyle(document.body), root = document.createElement('div')
  root.setAttribute('xmlns', XHTML)
  for (const [name, value] of Object.entries(document.documentElement.dataset)) root.dataset[name] = value
  root.style.cssText = `position:relative;width:${width}px;height:${height}px;font-family:${base.fontFamily.replaceAll('"', "'")};line-height:normal`
  root.append(whole)
  const svg = document.createElementNS(SVG, 'svg')
  svg.setAttribute('width', String(Math.round(width * density)))
  svg.setAttribute('height', String(Math.round(height * density)))
  svg.setAttribute('viewBox', `0 0 ${width} ${height}`)
  const style = document.createElementNS(SVG, 'style'), frame = document.createElementNS(SVG, 'foreignObject')
  style.textContent = `${css}\n*,*::before,*::after{animation:none!important;transition:none!important;scrollbar-width:none!important}`
  frame.setAttribute('width', '100%')
  frame.setAttribute('height', '100%')
  frame.append(root)
  svg.append(style, frame)
  const image = new Image()
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(svg))}`
  try { await image.decode() } catch { return null }
  return image
}
