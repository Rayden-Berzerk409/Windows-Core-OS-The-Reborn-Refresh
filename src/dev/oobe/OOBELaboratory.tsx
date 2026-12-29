import { useEffect, useState } from 'react'

import { useSystemEnvironment } from '../../core/services/useSystemEnvironment'
import { useSystemStore } from '../../core/state/system.store'

import { PostInstallationExperience } from '../../features/boot/PostInstallationExperience'
import { RestartTransition } from '../../features/lifecycle/RestartTransition'
import { loadLocalBootFont } from '../../features/boot/components/boot-font.service'
import { handoverCompletedOOBE } from '../../features/oobe/core/oobe-handover'
import { MShellHost } from '../../features/mshell/MShellHost'
import { isShellPhase } from '../../core/shell-session/shell-session.policy'
import { OOBEExperience } from '../../features/oobe/OOBEExperience'
import {
  initializeOOBESessionLifecycle,
} from '../../features/oobe/core/oobe-session-lifecycle'
import { useOOBEStore } from '../../features/oobe/core/oobe.store'
import type { ShellId } from '../../core/types/system.types'
import type { OOBEScreenId } from '../../features/oobe/core/oobe.types'

import {
  laboratoryScreens,
  openLaboratoryScreen,
  screenAfterNaming,
  type LaboratoryRoute,
} from './oobe-lab.session'

import './oobe-lab.css'

/* ========================================
   WCOS OOBE Development Laboratory — V2
   Development only, never part of the build
   ======================================== */

const screenNames: Record<OOBEScreenId, string> = {
  region: 'País o región',
  keyboard: 'Teclado',
  'additional-keyboard': 'Segundo teclado',
  network: 'Red',
  'xbox-app': 'Aplicación Xbox',
  updates: 'Actualizaciones',
  'device-name': 'Nombre del dispositivo',
  'usage-type': 'Tipo de uso',
  'feature-updates': 'Actualizaciones (tras tipo de uso)',
  'account-benefits': 'Beneficios de la cuenta',
  'account-email': 'Cuenta: correo',
  'account-password': 'Cuenta: contraseña',
  'local-account': 'Cuenta local: nombre',
  'local-password': 'Cuenta local: contraseña',
  'pin-intro': 'PIN: introducción',
  'pin-setup': 'PIN: configuración',
  controller: 'Mando',
  'controller-update': 'Actualización del mando',
  diagnostics: 'Datos de diagnóstico (Kiosk)',
  privacy: 'Privacidad',
  'portal-access': 'Acceso al portal (Kiosk)',
  'device-role': 'Función del dispositivo (Kiosk)',
  'headset-fit': 'Ajuste de las gafas (Oasis)',
  'eye-calibration': 'Calibración de los ojos (Oasis)',
  gestures: 'Gestos (Oasis)',
  'space-scan': 'Reconocer el espacio (Oasis)',
  'optional-steps': 'Pasos opcionales',
  'restore-welcome': 'Restauración: bienvenida',
  'restore-device': 'Restauración: elegir equipo',
  'restore-confirm': 'Restauración: equipo nuevo',
  'personalization': 'Personalización',
  'phone-link': 'Teléfono Android',
  'onedrive': 'OneDrive',
  'edge-data': 'Datos de Edge',
  'microsoft-365': 'Microsoft 365',
  'game-pass': 'Xbox Game Pass',
  'final-updates': 'Actualizaciones finales',
  'console-ready': '¡Vamos!',
  checkpoint: 'Cinemática post-OOBE',
}

export function OOBELaboratory() {
  useSystemEnvironment()

  const [chosenRoute, setRoute] = useState<LaboratoryRoute>('online')
  const [shell, setShell] = useState<ShellId>('windows-10x')
  const [visit, setVisit] = useState(0)
  const [collapsed, setCollapsed] = useState(false)

  const phase = useSystemStore(state => state.phase)
  const bootSession = useSystemStore(state => state.bootSession)
  const preferences = useSystemStore(state => state.preferences)
  const { setPreference, setDisplayLanguage } = useSystemStore.getState()
  const screen = useOOBEStore(state => state.currentScreen)

  // After BypassNRO the visitor may still continue online.
  const route: LaboratoryRoute =
    laboratoryScreens(chosenRoute, shell).includes(screen)
      ? chosenRoute
      : chosenRoute === 'online' ? 'offline' : 'online'
  const screens = laboratoryScreens(route, shell)
  const position = screens.indexOf(screen)

  function open(target: OOBEScreenId, nextRoute = route, nextShell = shell) {
    openLaboratoryScreen(target, nextRoute, nextShell)
    setVisit(current => current + 1)
  }

  useEffect(() => initializeOOBESessionLifecycle(), [])

  // After BypassNRO the OOBE begins again without Internet.
  useEffect(() => useSystemStore.subscribe((state, previous) => {
    if (previous.phase !== 'oobe' || state.phase !== 'restart') return
    setRoute(state.oobeResume?.point === 'start' ? 'offline' : 'online')
  }), [])

  return (
    <>
      {phase === 'oobe' && <OOBEExperience key={visit} />}
      {phase === 'restart' && <RestartTransition />}
      {phase === 'boot' && bootSession && <PostInstallationExperience session={bootSession} />}
      {isShellPhase(phase) && <MShellHost key={visit} />}

      <aside className="wcos-lab" aria-label="Laboratorio del OOBE">
        <button
          type="button"
          aria-expanded={!collapsed}
          onClick={() => setCollapsed(current => !current)}
        >
          {collapsed ? 'Laboratorio ▸' : '◂'}
        </button>

        {!collapsed && (
          <>
            <button
              type="button"
              aria-label="Pantalla anterior"
              disabled={position <= 0}
              onClick={() => open(screens[position - 1])}
            >
              ←
            </button>

            <label>
              Pantalla
              <select
                value={screen}
                onChange={event =>
                  open(event.target.value as OOBEScreenId)}
              >
                {screens.map((id, index) => (
                  <option key={id} value={id}>
                    {index + 1}. {screenNames[id]}
                  </option>
                ))}
              </select>
            </label>

            <button
              type="button"
              aria-label="Pantalla siguiente"
              disabled={position === screens.length - 1}
              onClick={() => open(screens[position + 1])}
            >
              →
            </button>

            <button type="button" onClick={() => {
              open('checkpoint', route)
              handoverCompletedOOBE()
            }}>
              Ir al shell
            </button>

            <button type="button" onClick={() => open(screen)}>
              Repetir
            </button>

            <label>
              Ruta
              <select
                value={route}
                onChange={event => {
                  const next = event.target.value as LaboratoryRoute
                  setRoute(next)
                  open(
                    laboratoryScreens(next, shell).includes(screen)
                      ? screen
                      : next === 'offline'
                        ? 'local-account'
                        : screenAfterNaming(shell),
                    next,
                  )
                }}
              >
                <option value="online">En línea</option>
                <option value="offline">Local</option>
              </select>
            </label>

            <label>
              Shell
              <select
                value={shell}
                onChange={event => {
                  const next = event.target.value as ShellId
                  setShell(next)
                  open(laboratoryScreens(route, next).includes(screen) ? screen : 'privacy', route, next)
                }}
              >
                <option value="windows-10x">Windows 10X</option>
                <option value="aruba">Aruba</option>
                <option value="scarlett">Scarlett</option>
                <option value="kiosk">Kiosk</option>
                <option value="oasis">Oasis</option>
              </select>
            </label>

            <label>
              Modo
              <select
                value={preferences.experienceMode}
                onChange={event => setPreference(
                  'experienceMode',
                  event.target.value === 'express'
                    ? 'express'
                    : 'authentic',
                )}
              >
                <option value="authentic">Auténtico</option>
                <option value="express">Exprés</option>
              </select>
            </label>

            <label>
              Idioma
              <select
                value={preferences.displayLanguage}
                onChange={event => setDisplayLanguage(
                  event.target.value === 'en' ||
                  event.target.value === 'pt-BR'
                    ? event.target.value
                    : 'es',
                )}
              >
                <option value="es">Español</option>
                <option value="en">English</option>
                <option value="pt-BR">Português</option>
              </select>
            </label>

            <label title="segoe_slboot.ttf: rueda de carga de Windows 11">
              Fuente de arranque
              <input
                type="file"
                accept=".ttf"
                onChange={async event => {
                  const file = event.target.files?.[0]
                  if (!file) return
                  try {
                    await loadLocalBootFont(file)
                    open(screen)
                  } catch {
                    event.target.value = ''
                  }
                }}
              />
            </label>
          </>
        )}
      </aside>
    </>
  )
}
