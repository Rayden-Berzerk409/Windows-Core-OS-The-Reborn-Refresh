import { useCallback, useEffect, useRef, useState } from 'react'
import { ArrowDownload24Regular, CheckmarkCircle48Regular } from '@fluentui/react-icons'
import { useTranslation } from 'react-i18next'

import { rumble, useGamepadStore } from '../../../../core/gamepad/gamepad'
import { useSystemStore } from '../../../../core/state/system.store'
import { ButtonMapper } from '../../../gamepad/ButtonMapper'
import { ControllerArt } from '../../../gamepad/ControllerArt'
import { Glyph } from '../../../gamepad/Glyph'
import { XboxLogo } from '../../../gamepad/XboxLogo'
import { usePadButtons } from '../../../gamepad/pad.ui'
import { OOBEProgressBar } from '../../components/OOBEProgressBar'
import { useOOBEStore } from '../../core/oobe.store'
import { useOOBETransition } from '../../core/oobe-transition'
import { AccountScreenLayout } from '../account/AccountScreenLayout'
import './console.css'

/* ========================================
   WCOS OOBE Console Steps
   The first setup of Xbox Series X|S inside
   the OOBE of Windows Core OS
   ======================================== */

const leave = () => { useOOBEStore.getState().next() }
const useExpress = () => useSystemStore(state => state.preferences.experienceMode === 'express')

/* From 0 to 1 while the screen is in front. */
function useProgress(running: boolean, duration: number, onDone: () => void) {
  const [value, setValue] = useState(0)
  useEffect(() => {
    if (!running) return
    const start = performance.now()
    const timer = window.setInterval(() => {
      const next = Math.min(1, (performance.now() - start) / duration)
      setValue(next)
      if (next === 1) window.clearInterval(timer)
    }, 120)
    return () => window.clearInterval(timer)
  }, [running, duration])
  useEffect(() => {
    if (value < 1) return
    const timer = window.setTimeout(onDone, 700)
    return () => window.clearTimeout(timer)
  }, [value, onDone])
  return value
}

/* PHONE */

/* Ten letters without the ones that are easily confused. */
function createCode() {
  const letters = 'BCDFGHJKLMNPQRSTVWXZ'
  return Array.from(crypto.getRandomValues(new Uint8Array(10)), value => letters[value % letters.length])
}

export function XboxAppScreen() {
  const { t } = useTranslation(['scarlett', 'oobe'])
  const { loading } = useOOBETransition()
  const [code] = useState(createCode)
  const [connected, setConnected] = useState(false)

  usePadButtons((button, phase) => {
    if (button !== 'menu') return
    if (phase === 'down') leave()
    return true
  }, !loading)

  return (
    <AccountScreenLayout
      visual={
        <div className="wcos-oobe-illustration wcos-console-phone" aria-hidden="true">
          <div>{connected ? <CheckmarkCircle48Regular /> : <>
            <XboxLogo />
            <p>{t('setup.app.code')}</p>
            <ol>{code.map((letter, index) => <li key={index}>{letter}</li>)}</ol>
            <span>{Array.from({ length: 27 }, (_, index) => <i key={index} />)}</span></>}</div>
        </div>
      }
      actions={{
        back: { label: t('oobe:actions.back'), onClick: () => { useOOBEStore.getState().back() } },
        secondary: connected ? undefined : { label: t('setup.app.skip'), onClick: leave },
        primary: connected ? { label: t('oobe:actions.next'), onClick: leave }
          : { label: t('setup.app.connect'), onClick: () => setConnected(true) },
      }}
    >
      <h1>{t(connected ? 'setup.app.connected' : 'setup.app.title')}</h1>
      <p>{t(connected ? 'setup.app.connectedBody' : 'setup.app.body')}</p>
      {!connected && <ol className="wcos-console-steps">
        {(['install', 'open', 'type'] as const).map(id => <li key={id}>{t(`setup.app.${id}`)}</li>)}
      </ol>}
      <p className="wcos-oobe-notice">{t('setup.app.notice')}</p>
      {!connected && <p className="pad-hint"><Glyph button="menu" />{t('setup.app.skip')}</p>}
    </AccountScreenLayout>
  )
}

/* UPDATE OF THE CONSOLE */

const restart = () => {
  useSystemStore.getState().updateConsoleAndRestart(useOOBEStore.getState().configuration)
}

const stages = ['download', 'prepare', 'apply'] as const
const UPDATE_SIZE = 750

export function ConsoleUpdateScreen() {
  const { t } = useTranslation('scarlett')
  const { loading } = useOOBETransition()
  const progress = useProgress(!loading, useExpress() ? 5200 : 27800, restart)
  const stage = Math.min(2, Math.floor(progress * 3))
  const part = Math.min(1, progress * 3 - stage)

  return (
    <AccountScreenLayout busy actions={{}}
      visual={<div className="wcos-oobe-illustration wcos-console-download" aria-hidden="true"><ArrowDownload24Regular /></div>}>
      <h1>{t('setup.update.title')}</h1>
      <p>{t('setup.update.body')}</p>
      <div className="wcos-console-update">
        <p><span>{t(`setup.update.${stages[stage]}`, { percent: Math.floor(part * 100), size: Math.ceil(UPDATE_SIZE * (1 - part)) })}</span>
          <strong>{Math.floor(progress * 100)} %</strong></p>
        <div role="progressbar" aria-label={t('setup.update.title')} aria-valuenow={Math.floor(progress * 100)}>
          {stages.map((id, index) => <i key={id} style={{ '--value': Math.max(0, Math.min(1, progress * 3 - index)) } as React.CSSProperties} />)}
        </div>
        <small>{t('setup.update.restart')}</small>
      </div>
    </AccountScreenLayout>
  )
}

/* CONTROLLER */

const HOLD = 800

export function ControllerScreen() {
  const { t } = useTranslation('scarlett')
  const { loading } = useOOBETransition()
  const name = useSystemStore(state => state.userAccount?.displayName)
  const pad = useGamepadStore(state => state.pads.find(item => item.index === state.active) ?? state.pads[0])
  const [step, setStep] = useState<'guide' | 'a' | 'ready'>('guide')
  const [mapping, setMapping] = useState(false)
  const [holding, setHolding] = useState(false)
  const held = useRef(new Set<string>())
  const timer = useRef(0)
  const moved = useRef(false)

  useEffect(() => () => window.clearTimeout(timer.current), [])

  const mapped = useCallback(() => setMapping(false), [])

  usePadButtons((button, phase) => {
    if (phase === 'down') held.current.add(button)
    if (phase === 'up') held.current.delete(button)
    if (step === 'guide') {
      const both = held.current.has('view') && held.current.has('menu')
      const asked = held.current.has('guide') || both
      window.clearTimeout(timer.current)
      setHolding(asked)
      if (asked) timer.current = window.setTimeout(() => {
        rumble(.4, 220)
        setHolding(false)
        setStep('a')
      }, HOLD)
      // Until then the buttons only light up. A chooses only after moving.
      const direction = ['up', 'down', 'left', 'right'].includes(button)
      if (direction) moved.current = true
      return !direction && !(button === 'a' && moved.current)
    }
    if (button === 'a' && phase === 'down' && step === 'a') {
      rumble(.7, 260)
      setStep('ready')
      window.setTimeout(leave, 900)
    }
    return button !== 'b'
  }, !loading && !mapping)

  const wanted = step === 'guide' ? 'guide' : step === 'a' ? 'a' : null

  return (
    <AccountScreenLayout
      visual={<div className="wcos-oobe-illustration wcos-console-controller" data-holding={holding}>
        {!mapping && <ControllerArt wanted={wanted} />}</div>}
      actions={{ secondary: step === 'ready' || mapping ? undefined : { label: t('setup.controller.skip'), onClick: leave } }}
    >
      <h1>{t('setup.controller.title', { name })}</h1>
      {mapping && pad ? <ButtonMapper pad={pad} onDone={mapped} /> : <>
        <p className="wcos-console-ask" role="status">
          {step === 'ready' ? t('setup.controller.ready') : <>{t(step === 'guide' ? 'setup.controller.hold' : 'setup.controller.press')} <Glyph button={step} /></>}
        </p>
        <p className="wcos-console-found" data-found={!!pad}><i />{pad ? t('pad.connected', { name: pad.name || t('pad.generic') }) : t('setup.controller.waiting')}</p>
        {step === 'guide' && <p className="wcos-oobe-notice">{t('setup.controller.alternative')}</p>}
        {pad && step !== 'ready' && <p><button type="button" className="wcos-oobe-link" onClick={() => setMapping(true)}>{t('mapper.open')}</button></p>}
      </>}
    </AccountScreenLayout>
  )
}

export function ControllerUpdateScreen() {
  const { t } = useTranslation('scarlett')
  const [running, setRunning] = useState(false)
  const progress = useProgress(running, useExpress() ? 2600 : 11_000, leave)

  return (
    <AccountScreenLayout busy={running}
      visual={<div className="wcos-oobe-illustration wcos-console-controller" data-cable={!running}><i /><ControllerArt quiet /></div>}
      actions={running ? {} : {
        secondary: { label: t('setup.firmware.skip'), onClick: leave },
        primary: { label: t('setup.firmware.continue'), onClick: () => setRunning(true) },
      }}
    >
      <h1>{t(running ? 'setup.firmware.running' : 'setup.firmware.title')}</h1>
      <p>{t(running ? 'setup.firmware.runningBody' : 'setup.firmware.body')}</p>
      {running ? <div className="wcos-console-update">
        <p><span>{t('setup.firmware.applying')}</span><strong>{Math.floor(progress * 100)} %</strong></p>
        <div role="progressbar" aria-label={t('setup.firmware.applying')} aria-valuenow={Math.floor(progress * 100)}><i style={{ '--value': progress } as React.CSSProperties} /></div>
      </div> : <p className="wcos-oobe-notice">{t('setup.firmware.notice')}</p>}
    </AccountScreenLayout>
  )
}

/* SETTINGS OF THE ACCOUNT */

export function ConsoleSettingsScreen() {
  const { t } = useTranslation('scarlett')
  const { loading } = useOOBETransition()
  const express = useExpress()

  useEffect(() => {
    if (loading) return
    const timer = window.setTimeout(leave, express ? 2600 : 8000)
    return () => window.clearTimeout(timer)
  }, [express, loading])

  return (
    <AccountScreenLayout busy actions={{}}
      visual={<div className="wcos-oobe-illustration wcos-console-cloud" aria-hidden="true"><i /><i /><i /><XboxLogo /></div>}>
      <h1>{t('setup.settings.title')}</h1>
      <p>{t('setup.settings.body')}</p>
      <OOBEProgressBar label={t('setup.settings.title')} duration={1.8} />
    </AccountScreenLayout>
  )
}

/* READY */

function DoorArt() {
  return <svg viewBox="0 0 400 400" fill="none" aria-hidden="true">
    <defs><linearGradient id="console-door" x2="0" y2="1"><stop stopColor="#8df0a4" /><stop offset="1" stopColor="#0f7a3b" /></linearGradient>
      <linearGradient id="console-stairs" x2="1" y2="1"><stop stopColor="#0d5f3a" /><stop offset="1" stopColor="#062a1d" /></linearGradient></defs>
    <path d="M96 78 214 18v232L96 310Z" fill="#0b1f19" stroke="#2fd07b" strokeWidth="2" />
    <path d="M122 268V160c0-34 16-60 36-66s34 12 34 44v94Z" fill="url(#console-door)" />
    <path d="M122 268 192 232 338 318 268 356Z" fill="#2fd07b" opacity=".28" />
    {Array.from({ length: 7 }, (_, index) => <path key={index} fill="url(#console-stairs)" stroke="#2fd07b" strokeWidth="1.300"
      d={`M${214 + index * 22} ${250 + index * 13}l22 13v13l-70 36v-13l-22-13Z`} />)}
    <path d="m286 112 44-22 44 22-44 22Z" fill="#2fd07b" /><path d="M286 112v44l44 22v-44Z" fill="#0f7a3b" /><path d="M374 112v44l-44 22v-44Z" fill="#0b4d2b" />
    <circle cx="156" cy="146" r="11" fill="#07130f" /><path d="M143 236c-2-44-4-74 13-74s15 30 13 74" fill="#07130f" />
    <path d="M151 145h11" stroke="#8df0a4" strokeWidth="4" strokeLinecap="round" />
    <path d="M56 206h18M65 197v18M244 52h12M250 46v12M352 246l14 8" stroke="#2fd07b" strokeWidth="2.500" strokeLinecap="round" />
    <rect x="50" y="328" width="26" height="26" rx="3" stroke="#0f7a3b" strokeWidth="2.500" transform="rotate(20 63 341)" />
  </svg>
}

export function ConsoleReadyScreen() {
  const { t } = useTranslation('scarlett')
  return (
    <AccountScreenLayout
      visual={<div className="wcos-oobe-illustration wcos-console-door"><DoorArt /></div>}
      actions={{ primary: { label: t('setup.ready.action'), onClick: leave } }}
    >
      <h1>{t('setup.ready.title')}</h1>
      <p>{t('setup.ready.body')}</p>
      <p className="pad-hint"><Glyph button="a" />{t('hint.select')}</p>
    </AccountScreenLayout>
  )
}
