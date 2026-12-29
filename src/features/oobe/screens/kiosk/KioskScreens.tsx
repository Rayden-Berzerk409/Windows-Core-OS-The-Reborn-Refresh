import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { useSystemStore } from '../../../../core/state/system.store'
import { kioskIcon } from '../../../kiosk/core/kiosk.assets'
import { defaultPortalAccount, useKioskSetup } from '../../../kiosk/core/kiosk.setup'
import { startupAppIds } from '../../../kiosk/core/kiosk.types'
import { useOOBEStore } from '../../core/oobe.store'
import { AccountScreenLayout } from '../account/AccountScreenLayout'
import './kiosk-setup.css'

/* ========================================
   WCOS OOBE Dedicated Device Steps
   The first start of Windows 10 IoT Core
   inside the OOBE of Windows Core OS
   ======================================== */

function useSteps() {
  const { t } = useTranslation(['kiosk', 'oobe'])
  const canGoBack = useOOBEStore(state => state.history.length > 0)
  const { next, back } = useOOBEStore.getState()
  return {
    t, leave: () => { next() },
    back: canGoBack ? { label: t('oobe:actions.back'), onClick: () => { back() } } : undefined,
  }
}

/* DIAGNOSTIC DATA */

export function DiagnosticsScreen() {
  const { t, leave, back } = useSteps()
  const level = useKioskSetup(state => state.diagnostics)
  const { choose } = useKioskSetup.getState()

  function confirm() {
    useSystemStore.getState().setPrivacySetting('diagnostics', level === 'full')
    leave()
  }

  return (
    <AccountScreenLayout
      visual={<div className="wcos-oobe-illustration wcos-device-art" aria-hidden="true"><svg viewBox="0 0 400 320">
        <defs><linearGradient id="kd-screen" x2="1" y2="1"><stop stopColor="#e9f4ff" /><stop offset="1" stopColor="#bcdcff" /></linearGradient></defs>
        <rect x="40" y="36" width="320" height="214" rx="18" fill="#0b5cad" /><rect x="52" y="48" width="296" height="190" rx="9" fill="url(#kd-screen)" />
        <path d="M168 250h64l10 34h-84z" fill="#0a4a8c" /><rect x="132" y="282" width="136" height="12" rx="6" fill="#0b5cad" />
        <path className="wcos-device-pulse" pathLength="100" d="M66 150h58l16-34 26 78 30-112 24 92 14-24h100" fill="none" stroke="#e8464f" strokeWidth="8" strokeLinejoin="round" strokeLinecap="round" />
        {[76, 100, 124].map((x, index) => <rect key={x} x={x} y={210 - index * 6} width="14" height={16 + index * 6} rx="3" fill="#0b5cad" opacity=".55" />)}
        <circle cx="320" cy="72" r="9" fill="#19a463" /></svg></div>}
      actions={{ back, primary: { label: t('oobe:actions.next'), onClick: confirm } }}
    >
      <h1>{t('setup.diagnostics.title')}</h1>
      <p>{t('setup.diagnostics.body')}</p>
      <div className="wcos-device-options" role="radiogroup" aria-label={t('setup.diagnostics.title')}>
        {(['basic', 'full'] as const).map(id => <label key={id} data-selected={level === id}>
          <input type="radio" name="wcos-diagnostics" checked={level === id} onChange={() => choose({ diagnostics: id })} />
          <span><strong>{t(`settings.level.${id}`)}</strong>{t(`settings.level.${id}Body`)}</span></label>)}
      </div>
      <p className="wcos-oobe-notice">{t('setup.diagnostics.notice')}</p>
    </AccountScreenLayout>
  )
}

/* ADMINISTRATION FROM ANOTHER DEVICE */

export function PortalAccessScreen() {
  const { t, leave, back } = useSteps()
  const remote = useKioskSetup(state => state.remote)
  const { choose } = useKioskSetup.getState()
  // The password of the factory is known by everyone: a new one is asked for.
  const [password, setPassword] = useState(() => {
    const { password: chosen } = useKioskSetup.getState()
    return chosen === defaultPortalAccount.password ? '' : chosen
  })
  const [shown, setShown] = useState(false)
  const valid = password.length >= 4

  function confirm() {
    if (remote && !valid) return
    choose({ password: remote ? password : defaultPortalAccount.password })
    leave()
  }

  return (
    <AccountScreenLayout
      visual={<div className="wcos-oobe-illustration wcos-device-art" aria-hidden="true"><svg viewBox="0 0 400 320">
        <rect x="26" y="52" width="250" height="176" rx="14" fill="#fff" stroke="#0b5cad" strokeWidth="5" /><path d="M26 88h250" stroke="#0b5cad" strokeWidth="5" />
        {['#e8464f', '#f0a13a', '#19a463'].map((color, index) => <circle key={color} cx={48 + index * 18} cy="70" r="6" fill={color} />)}
        <rect x="46" y="106" width="62" height="102" rx="6" fill="#cfe5fb" />{[0, 1, 2].map(index => <rect key={index} x="122" y={108 + index * 36} width={[132, 96, 118][index]} height="22" rx="6" fill={index ? '#e3effb' : '#5aa5ee'} />)}
        <path className="wcos-device-signal" d="M284 128c26 4 42 20 46 44M286 100c42 4 68 32 72 72" fill="none" stroke="#1b8bf0" strokeWidth="7" strokeLinecap="round" />
        <rect x="262" y="186" width="116" height="84" rx="12" fill="#c5283f" /><rect x="292" y="206" width="44" height="44" rx="6" fill="#23262e" /><rect x="350" y="200" width="36" height="22" rx="3" fill="#cbd3de" /><rect x="350" y="232" width="36" height="22" rx="3" fill="#cbd3de" />
        <g fill="none" stroke="#f0a13a" strokeWidth="10"><circle cx="96" cy="268" r="17" /><path d="M113 268h62M156 268v17M172 268v12" strokeLinecap="round" /></g></svg></div>}
      actions={{ back, primary: { label: t('oobe:actions.next'), disabled: remote && !valid, onClick: confirm } }}
    >
      <h1>{t('setup.portal.title')}</h1>
      <p>{t('setup.portal.body')}</p>
      <label className="wcos-device-check"><input type="checkbox" checked={remote} onChange={event => choose({ remote: event.target.checked })} />{t('setup.portal.allow')}</label>
      <div className="wcos-device-fields" inert={!remote} data-off={!remote}>
        <label>{t('portal.user')}<input type="text" value={defaultPortalAccount.user} readOnly /></label>
        <label>{t('portal.password')}<input type={shown ? 'text' : 'password'} value={password} maxLength={64} placeholder={t('setup.portal.short')} autoComplete="off" spellCheck={false} aria-invalid={password !== '' && !valid}
          onChange={event => setPassword(event.target.value)} onKeyDown={event => { if (event.key === 'Enter') confirm() }} /></label>
        <label className="wcos-device-check"><input type="checkbox" checked={shown} onChange={event => setShown(event.target.checked)} />{t('setup.portal.show')}</label>
        {password !== '' && !valid && <p role="alert">{t('setup.portal.short')}</p>}
      </div>
      <p className="wcos-oobe-notice">{t('setup.portal.notice')}</p>
    </AccountScreenLayout>
  )
}

/* PURPOSE OF THE DEVICE */

export function DeviceRoleScreen() {
  const { t, leave, back } = useSteps()
  const { startup, assigned, choose } = useKioskSetup()

  return (
    <AccountScreenLayout
      visual={<div className="wcos-oobe-illustration wcos-device-art" aria-hidden="true"><svg viewBox="0 0 400 320">
        <path d="M170 210h60l16 76h-92z" fill="#0a4a8c" /><rect x="112" y="282" width="176" height="14" rx="7" fill="#0b5cad" />
        <rect x="92" y="22" width="216" height="206" rx="20" fill="#0b5cad" /><rect x="106" y="36" width="188" height="178" rx="10" fill="#dfeffe" />
        <g className="wcos-device-tiles">{[[122, 52, '#1b8bf0'], [206, 52, '#8250df'], [122, 130, '#19a463'], [206, 130, '#e8464f']].map(([x, y, color]) =>
          <rect key={`${x}${y}`} x={x} y={y} width="72" height="66" rx="10" fill={String(color)} />)}</g>
        <path d="M238 176v52l13-11 10 22 14-7-10-21 17-2z" fill="#fff" stroke="#0a2c55" strokeWidth="5" strokeLinejoin="round" /></svg></div>}
      actions={{ back, primary: { label: t('oobe:actions.next'), onClick: leave } }}
    >
      <h1>{t('setup.role.title')}</h1>
      <p>{t('setup.role.body')}</p>
      <div className="wcos-device-options" role="radiogroup" aria-label={t('setup.role.title')}>
        {startupAppIds.map(id => <label key={id} data-selected={startup === id}>
          <input type="radio" name="wcos-role" checked={startup === id} onChange={() => choose({ startup: id, ...(id === 'device' && { assigned: false }) })} />
          <img src={kioskIcon(id)} alt="" /><span><strong>{t(`apps.${id}`)}</strong>{t(`setup.role.${id}`)}</span></label>)}
      </div>
      <label className="wcos-device-check"><input type="checkbox" checked={assigned} disabled={startup === 'device'} onChange={event => choose({ assigned: event.target.checked })} />{t('setup.role.assigned')}</label>
    </AccountScreenLayout>
  )
}
