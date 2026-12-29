import { useEffect, useState, type CSSProperties, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import {
  Call24Regular, CalendarLtr24Regular, CallEnd24Regular, Chat24Regular, ClosedCaption24Regular, HandRight24Regular,
  Mic24Regular, MicOff20Regular, MicOff24Regular, Send24Regular, Video24Regular, VideoOff24Regular, Whiteboard24Regular,
} from '@fluentui/react-icons'

import { useSystemStore } from '../../../core/state/system.store'
import { arubaWallpaper } from '../core/aruba.assets'
import { useAgenda, useFormat, useKeepAwake, useNow } from '../core/aruba.hooks'
import { useArubaStore, type ArubaWindow } from '../core/aruba.store'
import { Frame } from '../desktop/Frame'

/* Fictional people. */
const people = [
  { name: 'Aura Medina', color: '#0b8f8a' }, { name: 'Tomás Rey', color: '#7a43b6' },
  { name: 'Lin Park', color: '#c4314b' }, { name: 'Noa Silva', color: '#ca5010' },
] as const
const initials = (name: string) => name.split(' ').map(part => part[0]).join('')

function Avatar({ name }: { name: string }) {
  return <i className="aruba-avatar" style={{ background: people.find(person => person.name === name)?.color ?? '#0a64ad' }}>{initials(name)}</i>
}

function Meeting({ title, others, onLeave }: { title: string; others: readonly string[]; onLeave: () => void }) {
  const { t } = useTranslation('aruba')
  const room = useSystemStore(state => state.deviceName ?? 'Aruba')
  const wallpaper = useArubaStore(state => state.wallpaper)
  const { split, open } = useArubaStore.getState()
  const [start] = useState(() => Date.now())
  const [mic, setMic] = useState(true)
  const [camera, setCamera] = useState(true)
  const [hand, setHand] = useState(false)
  const [captions, setCaptions] = useState(true)
  const now = useNow()
  const seconds = Math.max(0, Math.floor((now - start) / 1000))
  const joined = others.slice(0, Math.min(others.length, Math.floor(seconds / 1.5)))
  const turn = joined.length === others.length ? Math.floor(seconds / 5) : -1
  const speaker = turn < 0 ? null : joined[turn % joined.length]
  useKeepAwake(true)

  return <div className="aruba-meeting">
    <header><strong>{title}</strong><time>{`${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`}</time>
      <span>{t('teams.simulated')}</span></header>
    <div className="aruba-meeting-grid" data-count={joined.length + 1}>
      {joined.map(name => <figure key={name} data-speaking={speaker === name}
        style={{ '--person': people.find(person => person.name === name)?.color } as CSSProperties}><Avatar name={name} /><figcaption>{name}</figcaption></figure>)}
      <figure data-self style={camera ? { backgroundImage: `url("${arubaWallpaper(wallpaper, '-thumbnail')}")` } : undefined}>
        <Avatar name={room} />{hand && <HandRight24Regular className="aruba-hand" />}
        <figcaption>{!mic && <MicOff20Regular />}{room}</figcaption></figure>
    </div>
    {captions && <p className="aruba-captions" role="status">{speaker ? <><b>{speaker}</b>{t(`teams.lines.${turn % 4}`)}</> : t('teams.waiting')}</p>}
    <footer>
      <button type="button" aria-pressed={mic} onClick={() => setMic(!mic)}>{mic ? <Mic24Regular /> : <MicOff24Regular />}{t('teams.mic')}</button>
      <button type="button" aria-pressed={camera} onClick={() => setCamera(!camera)}>{camera ? <Video24Regular /> : <VideoOff24Regular />}{t('teams.camera')}</button>
      <button type="button" aria-pressed={hand} onClick={() => setHand(!hand)}><HandRight24Regular />{t('teams.hand')}</button>
      <button type="button" aria-pressed={captions} onClick={() => setCaptions(!captions)}><ClosedCaption24Regular />{t('teams.captions')}</button>
      <button type="button" onClick={() => { split('teams'); open('whiteboard') }}><Whiteboard24Regular />{t('apps.whiteboard')}</button>
      <button type="button" data-leave onClick={onLeave}><CallEnd24Regular />{t('teams.leave')}</button>
    </footer>
  </div>
}

export function TeamsApp({ request }: { request: ArubaWindow['request'] }) {
  const { t } = useTranslation('aruba')
  const account = useSystemStore(state => state.userAccount?.displayName ?? '')
  const { meetings } = useAgenda()
  const format = useFormat()
  const [page, setPage] = useState<'calendar' | 'chat' | 'calls'>('calendar')
  const [meeting, setMeeting] = useState<{ title: string; others: readonly string[] } | null>(null)
  const [handled, setHandled] = useState<number | undefined>()
  const [chat, setChat] = useState<string>(people[0].name)
  const [messages, setMessages] = useState<Readonly<Record<string, readonly { own: boolean; text: string }[]>>>({})
  const [waiting, setWaiting] = useState<string | null>(null)
  const [code, setCode] = useState('')
  const everyone = people.map(person => person.name)
  const thread = [{ own: false, text: t(`teams.first.${everyone.indexOf(chat as typeof everyone[number])}`) }, ...messages[chat] ?? []]

  if (request && request.id !== handled) {
    setHandled(request.id)
    const id = meetings.find(item => request.value === `join:${item.id}`)?.id ?? 'daily'
    setMeeting({ title: t(`meetings.${id}`), others: everyone })
  }

  useEffect(() => {
    if (!waiting) return
    const timer = window.setTimeout(() => {
      setMessages(current => ({ ...current, [waiting]: [...current[waiting] ?? [], { own: false, text: t('teams.reply') }] }))
      setWaiting(null)
    }, 1800)
    return () => window.clearTimeout(timer)
  }, [t, waiting])

  function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const input = event.currentTarget.elements.namedItem('text') as HTMLInputElement
    const text = input.value.trim()
    if (!text) return
    setMessages({ ...messages, [chat]: [...messages[chat] ?? [], { own: true, text }] })
    setWaiting(chat)
    input.value = ''
  }

  return <Frame app="teams">
    {meeting ? <Meeting {...meeting} onLeave={() => setMeeting(null)} /> : <div className="aruba-teams">
      <nav>{([['calendar', <CalendarLtr24Regular key="i" />], ['chat', <Chat24Regular key="i" />], ['calls', <Call24Regular key="i" />]] as const)
        .map(([id, icon]) => <button key={id} type="button" data-selected={page === id} onClick={() => setPage(id)}>{icon}{t(`teams.${id}`)}</button>)}</nav>

      {page === 'calendar' && <section>
        <header><h1>{t('teams.today')}</h1>
          <button type="button" data-primary onClick={() => setMeeting({ title: t('teams.instant', { name: account }), others: everyone.slice(0, 2) })}><Video24Regular />{t('teams.now')}</button></header>
        {meetings.map(item => <article key={item.id}><time>{format.range(item.from, item.to)}</time>
          <span><strong>{t(`meetings.${item.id}`)}</strong>{item.host}</span>
          <button type="button" onClick={() => setMeeting({ title: t(`meetings.${item.id}`), others: everyone })}>{t('meet.join')}</button></article>)}
        <form onSubmit={event => { event.preventDefault(); if (code.replace(/\D/g, '').length >= 6) setMeeting({ title: t('teams.byId', { id: code.trim() }), others: everyone.slice(1, 3) }) }}>
          <h2>{t('teams.joinId')}</h2>
          <input value={code} inputMode="numeric" maxLength={19} placeholder="123 456 789" aria-label={t('teams.joinId')} onChange={event => setCode(event.target.value.replace(/[^\d ]/g, ''))} />
          <button type="submit" disabled={code.replace(/\D/g, '').length < 6}>{t('meet.join')}</button></form>
      </section>}

      {page === 'chat' && <section className="aruba-chat">
        <div>{everyone.map(name => <button key={name} type="button" data-selected={chat === name} onClick={() => setChat(name)}><Avatar name={name} />{name}</button>)}</div>
        <div><div>{thread.map((message, index) => <p key={index} data-own={message.own}>{message.text}</p>)}
          {waiting === chat && <small>{t('teams.typing', { name: chat })}</small>}</div>
          <form onSubmit={send}><input name="text" autoComplete="off" placeholder={t('teams.write')} aria-label={t('teams.write')} />
            <button type="submit" aria-label={t('teams.send')}><Send24Regular /></button></form></div>
      </section>}

      {page === 'calls' && <section><header><h1>{t('teams.calls')}</h1></header>
        {everyone.map(name => <article key={name}><Avatar name={name} /><span><strong>{name}</strong>{t('teams.available')}</span>
          <button type="button" onClick={() => setMeeting({ title: name, others: [name] })}>{t('teams.call')}</button></article>)}
      </section>}
    </div>}
  </Frame>
}
