import { useSystemStore } from '../../../core/state/system.store'
import { takePhoto, toggleVideo } from '../xr/capture'
import { summon } from '../world/holograms'
import { hologramIds } from '../world/models'
import { stage } from '../world/stage'
import { oasisAppIds, useOasisStore } from './oasis.store'
import { openApp } from './open'

interface Heard { readonly results: ArrayLike<ArrayLike<{ readonly transcript: string }> & { readonly isFinal: boolean }>; readonly resultIndex: number }
interface Recognition {
  lang: string; continuous: boolean; interimResults: boolean
  start: () => void; stop: () => void
  onresult: ((event: Heard) => void) | null; onend: (() => void) | null; onerror: ((event: { readonly error: string }) => void) | null
}
type Kind = new () => Recognition
const kind = (): Kind | undefined => {
  const owner = window as unknown as { SpeechRecognition?: Kind; webkitSpeechRecognition?: Kind }
  return owner.SpeechRecognition ?? owner.webkitSpeechRecognition
}
export const canListen = () => kind() !== undefined

const plain = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

/* What can be said. The names of the apps come in the language of the visitor. */
export function obey(said: string, name: (key: string) => string): boolean {
  const text = plain(said), store = useOasisStore.getState(), has = (pattern: RegExp) => pattern.test(text)
  const top = [...store.slates].sort((a, b) => b.order - a.order)[0]
  if (has(/\b(foto|photo|picture)\b/) && has(/\b(toma|tomar|take|tire|tirar)\b/)) void takePhoto()
  else if (has(/\b(video|grabar|record|gravar)\b/) && !has(/\b(abre|abrir|open)\b/)) toggleVideo()
  else if (has(/\b(sigueme|follow me|siga-me|me siga)\b/)) { if (top) store.move(top.app, { follow: !top.follow }) }
  else if (has(/\b(bloquea|bloquear|lock)\b/)) useSystemStore.getState().lockShell()
  else if (has(/\b(cierra|cerrar|close|feche|fechar)\b/)) { if (top) store.close(top.app) }
  else if (has(/\b(inicio|start|iniciar)\b/)) store.set({ start: store.start === 'closed' ? 'pinned' : 'closed' })
  else {
    const app = oasisAppIds.find(id => text.includes(plain(name(`apps.${id}`))))
    const model = hologramIds.find(id => text.includes(plain(name(`holograms.names.${id}`))))
    if (app) openApp(app)
    else if (model) summon(model)
    else if (has(/\b(escanea|scan|escanear)\b/)) stage.scan()
    else return false
  }
  return true
}

let recognition: Recognition | null = null
export function stopListening() { recognition?.stop(); recognition = null; useOasisStore.getState().set({ listening: false }) }
/* The browser asks for the microphone; the visitor decides. */
export function listen(language: string, name: (key: string) => string) {
  const Kind = kind()
  if (recognition || !Kind) { stopListening(); return }
  const own = recognition = new Kind()
  own.lang = language === 'es' ? 'es-CO' : language === 'en' ? 'en-US' : language
  own.continuous = true
  own.interimResults = false
  own.onresult = event => {
    const said = event.results[event.resultIndex][0].transcript.trim()
    if (said) useOasisStore.getState().tell(obey(said, name) ? `“${said}”` : 'voice.unknown')
  }
  own.onerror = event => { if (event.error === 'not-allowed') useOasisStore.getState().tell('voice.denied') }
  own.onend = () => { if (recognition === own) stopListening() }
  own.start()
  useOasisStore.getState().set({ listening: true })
}
