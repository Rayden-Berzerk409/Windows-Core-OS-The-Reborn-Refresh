
import { useState } from 'react'

import {
  Globe24Regular,
  Clock24Regular,
  Keyboard24Regular,
  WeatherSunny20Regular,
  WeatherMoon20Regular,
  Dismiss16Regular,
  ChevronDown16Regular,
  CheckmarkCircle24Filled,
} from '@fluentui/react-icons'

import {
  setupAssets,
  type SetupRenderingProfile,
  type SetupShellIdentity,
} from '../../../assets/setup.assets'

import './SetupAssetLaboratory.css'

const shells: Record<SetupShellIdentity, string> = {
  windows10x: 'Windows 10X',
  aruba: 'Aruba',
  scarlett: 'Scarlett',
  oasis: 'Oasis',
  kiosk: 'Kiosk',
}

export default function SetupAssetLaboratory() {
  const [profile, setProfile] =
    useState<SetupRenderingProfile>('full')

  const [shell, setShell] =
    useState<SetupShellIdentity>('windows10x')

  const [theme, setTheme] =
    useState<'light' | 'dark'>('dark')

  return (
    <main
      className="setup-asset-lab"
      data-lab-theme={theme}
      style={{
        backgroundImage:
          `url("${setupAssets.wallpapers[profile]}")`,
      }}
    >
      <section className="setup-preview-window">

        <header className="setup-preview-titlebar">
          <div className="setup-preview-title">
            <img
              src={setupAssets.icons.setup}
              alt=""
            />

            <span>
              Programa de instalación de Windows
            </span>
          </div>

          <div className="setup-preview-caption-buttons">
            <button
              type="button"
              aria-label="Cambiar tema"
              onClick={() =>
                setTheme(theme === 'dark' ? 'light' : 'dark')
              }
            >
              {theme === 'dark'
                ? <WeatherSunny20Regular />
                : <WeatherMoon20Regular />}
            </button>

            <button
              type="button"
              aria-label="Cerrar"
              disabled
            >
              <Dismiss16Regular />
            </button>
          </div>
        </header>

        <aside className="setup-preview-branding">

          {Object.keys(shells).map((id) => (
            <div
              key={id}
              className="setup-preview-shell-background"
              style={{
                backgroundImage:
                  setupAssets.shellBackgrounds[
                    id as SetupShellIdentity
                  ],
                opacity: shell === id ? 1 : 0,
              }}
            />
          ))}

          <div className="setup-preview-branding-shade" />

          <img
            className="setup-preview-logo"
            src={setupAssets.branding.logoWhite}
            alt="Windows Core OS — The Reborn"
          />

        </aside>

        <section className="setup-preview-content">

          <div>
            <h1>Instalar Windows</h1>

            <p className="setup-preview-subtitle">
              Una nueva experiencia en tu PC
              te está esperando.
            </p>
          </div>

          <div className="setup-preview-fields">

            <p>
              Comencemos configurando el idioma
              y tu región para instalar Windows.
            </p>

            <div className="setup-preview-field">
              <Globe24Regular aria-hidden="true" />

              <div className="setup-preview-combobox">
                <span>Español (Colombia)</span>
                <ChevronDown16Regular />
              </div>
            </div>

            <div className="setup-preview-field">
              <Clock24Regular aria-hidden="true" />

              <div className="setup-preview-combobox">
                <span>Español (Colombia)</span>
                <ChevronDown16Regular />
              </div>
            </div>

            <div className="setup-preview-field">
              <Keyboard24Regular aria-hidden="true" />

              <div className="setup-preview-combobox">
                <span>Latinoamérica</span>
                <ChevronDown16Regular />
              </div>
            </div>

          </div>

          <footer className="setup-preview-footer">
            <button disabled>
              Reparar el equipo
            </button>

            <button
              className="setup-preview-primary"
              disabled
            >
              Instalar
            </button>
          </footer>

        </section>
      </section>

      <section className="setup-lab-controls">

        <div className="setup-lab-heading">
          <CheckmarkCircle24Filled />
          <div>
            <strong>WCOS Asset Laboratory</strong>
            <small>Development Preview — 03.02.08</small>
          </div>
        </div>

        <label>
          Rendering Profile

          <select
            value={profile}
            onChange={(event) =>
              setProfile(
                event.target.value as SetupRenderingProfile
              )
            }
          >
            <option value="full">Full Fidelity</option>
            <option value="balanced">Balanced</option>
            <option value="performance">Performance</option>
          </select>
        </label>

        <label>
          Shell Identity

          <select
            value={shell}
            onChange={(event) =>
              setShell(
                event.target.value as SetupShellIdentity
              )
            }
          >
            {Object.entries(shells).map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        </label>

        <label>
          Theme

          <select
            value={theme}
            onChange={(event) =>
              setTheme(
                event.target.value as 'light' | 'dark'
              )
            }
          >
            <option value="dark">Dark</option>
            <option value="light">Light</option>
          </select>
        </label>

        <div className="setup-lab-branding-samples">

          <div className="setup-lab-dark-sample">
            <img
              src={setupAssets.branding.logoWhite}
              alt="Branding blanco"
            />
          </div>

          <div className="setup-lab-light-sample">
            <img
              src={setupAssets.branding.logoBlack}
              alt="Branding negro"
            />
          </div>

          <div className="setup-lab-symbol-samples">
            <img
              src={setupAssets.branding.symbolBlue}
              alt="Símbolo azul"
            />

            <img
              src={setupAssets.branding.symbolWhite}
              alt="Símbolo blanco"
            />

            <img
              src={setupAssets.branding.symbolBlack}
              alt="Símbolo negro"
            />
          </div>

        </div>
      </section>
    </main>
  )
}
