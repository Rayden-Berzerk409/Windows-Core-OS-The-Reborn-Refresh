import type { ReactNode } from 'react'
import {
  Library24Regular, Trophy24Filled, WindowMultipleSwap20Regular,
} from '@fluentui/react-icons'

import { shellIcon } from '../../shell/core/shell.assets'
import type { AppId, GameId } from '../core/scarlett.catalog'

/* Covers of fictional games, drawn for this concept. */
const covers: Record<GameId, ReactNode> = {
  circuit: <>
    <defs><linearGradient id="c1" x2="0" y2="1"><stop stopColor="#170a3a" /><stop offset=".55" stopColor="#8c1d6b" /><stop offset="1" stopColor="#ff8a3c" /></linearGradient>
      <linearGradient id="c1b" x2="0" y2="1"><stop stopColor="#fff2a8" /><stop offset="1" stopColor="#ff5e7e" /></linearGradient></defs>
    <path fill="url(#c1)" d="M0 0h300v190H0z" /><circle cx="150" cy="132" r="62" fill="url(#c1b)" />
    <path d="M88 150h124M92 162h116M100 174h100" stroke="#8c1d6b" strokeWidth="5" />
    <path d="M0 190 46 150l30 24 36-38 32 54ZM300 190l-40-52-34 30-26-20-30 42Z" fill="#1a0b33" />
    <path d="M0 188h300v112H0z" fill="#0b1d17" /><path d="M136 188h28l96 112H40Z" fill="#262a33" /><path d="M136 188 40 300h14l86-112ZM164 188l96 112h-14l-86-112Z" fill="#2ee07a" />
    <path d="M148 196h4l2 14h-8ZM145 220h10l3 20h-16Z" fill="#f4f6f8" />
    <path d="M92 262c2-16 12-30 26-34 20-5 44-5 64 0 14 4 24 18 26 34l2 22H90Z" fill="#12c25c" /><path d="M112 252c4-12 8-16 16-18 14-3 30-3 44 0 8 2 12 6 16 18Z" fill="#0c2a1c" />
    <path d="M94 268h30v9H94ZM176 268h30v9h-30Z" fill="#ff3d55" /><path d="M96 284h24v12H96ZM180 284h24v12h-24Z" fill="#0a0c10" /><path d="M84 238h132v7H84Z" fill="#0a7a3a" />
  </>,
  orbit: <>
    <defs><radialGradient id="o1" cx=".7" cy=".25"><stop stopColor="#1c3f8f" /><stop offset="1" stopColor="#050817" /></radialGradient>
      <radialGradient id="o2" cx=".3" cy=".3"><stop stopColor="#ffd08a" /><stop offset=".6" stopColor="#e2643f" /><stop offset="1" stopColor="#59142d" /></radialGradient></defs>
    <path fill="url(#o1)" d="M0 0h300v300H0z" />
    {Array.from({ length: 34 }, (_, i) => <circle key={i} cx={i * 83 % 300} cy={i * 47 % 300} r={.8 + i % 3 * .6} fill="#fff" opacity={.4 + i % 4 * .15} />)}
    <circle cx="214" cy="92" r="58" fill="url(#o2)" /><path d="M132 116c30 26 130-8 164-54" fill="none" stroke="#ffe0b0" strokeWidth="6" opacity=".8" />
    <g transform="rotate(38 120 200)"><path d="M120 128c20 22 26 58 22 96H98c-4-38 2-74 22-96Z" fill="#f2f5fb" /><circle cx="120" cy="176" r="11" fill="#2b8bff" stroke="#9db4d6" strokeWidth="4" />
      <path d="M98 196 72 232l28-6ZM142 196l26 36-28-6Z" fill="#e2643f" /><path d="M108 226h24l-12 44Z" fill="#ffc83d" /></g>
    <path d="m44 74 22-8 16 14-6 22-24 4-14-14Z" fill="#6f7b95" /><path d="m242 226 18-10 18 12-2 20-20 8-16-14Z" fill="#56617a" />
  </>,
  tide: <>
    <defs><linearGradient id="t1" x2="0" y2="1"><stop stopColor="#1fb6c9" /><stop offset="1" stopColor="#042036" /></linearGradient></defs>
    <path fill="url(#t1)" d="M0 0h300v300H0z" /><path d="M60 0h36l-50 300H-20ZM150 0h28l40 300h-74ZM230 0h40l70 300h-60Z" fill="#fff" opacity=".09" />
    <path d="M40 176c44-56 124-60 176-14l44-32-8 46 8 46-44-30c-52 46-132 42-176-16Z" fill="#062a44" /><circle cx="84" cy="168" r="6" fill="#aef4ff" />
    <path d="M110 192c20 8 44 8 60 0" stroke="#1fb6c9" strokeWidth="4" fill="none" /><circle cx="150" cy="86" r="13" fill="#ffd166" /><path d="M141 98h18l10 26h-38Z" fill="#ffd166" />
    <path d="M0 268c50-30 90 10 150-10s100-10 150 10v32H0Z" fill="#021322" />
  </>,
  forest: <>
    <defs><linearGradient id="f1" x2="0" y2="1"><stop stopColor="#f0b26b" /><stop offset=".6" stopColor="#7e4a63" /><stop offset="1" stopColor="#1c1630" /></linearGradient></defs>
    <path fill="url(#f1)" d="M0 0h300v300H0z" /><circle cx="150" cy="108" r="44" fill="#ffe6b3" />
    <path d="M20 300V70l-20 40V0h70L48 40l10 260ZM280 300V60l24 40V0h-80l30 46-14 254Z" fill="#231634" /><path d="M0 250c60-30 100 0 150-6s100-28 150 6v50H0Z" fill="#160e24" />
    <path d="M132 246c0-34 4-54 18-54s18 20 18 54Z" fill="#c7403d" /><circle cx="150" cy="184" r="12" fill="#f5dcc3" /><path d="M136 182c2-16 26-16 28 0l-14-8Z" fill="#c7403d" /><path d="M176 190v56" stroke="#5e3b27" strokeWidth="4" /><circle cx="176" cy="186" r="7" fill="#ffe27a" />
  </>,
  blocks: <>
    <path fill="#79c9f2" d="M0 0h300v300H0z" /><path d="M20 60h70v18H20zM190 34h80v18h-80z" fill="#fff" opacity=".85" />
    {([[150, 150, '#5bb450', '#3d8a37', '#2e6b2b'], [96, 178, '#e0a94a', '#b9832f', '#946523'], [204, 178, '#d9595b', '#ad3d42', '#8a2c33'], [150, 206, '#8f6bd8', '#6b49b0', '#523590']] as const).map(([x, y, a, b, c]) => <g key={a}>
      <path d={`m${x} ${y - 28} 54 28-54 28-54-28Z`} fill={a} /><path d={`m${x - 54} ${y} 54 28v60l-54-28Z`} fill={b} /><path d={`m${x + 54} ${y}-54 28v60l54-28Z`} fill={c} /></g>)}
    <path d="M132 82h36v40h-36z" fill="#f4d3b0" /><path d="M132 82h36v12h-36z" fill="#5b3a26" /><path d="M140 104h6v6h-6zM154 104h6v6h-6z" fill="#23334a" />
  </>,
  signal: <>
    <defs><linearGradient id="s1" x2="1" y2="1"><stop stopColor="#1d2733" /><stop offset="1" stopColor="#030507" /></linearGradient></defs>
    <path fill="url(#s1)" d="M0 0h300v300H0z" /><path d="M150 40 96 262h16l18-72h40l18 72h16Zm0 44 14 60h-28Zm-18 76h36l4 16h-44Z" fill="#8fa3b5" />
    {[24, 44, 64].map(r => <circle key={r} cx="150" cy="44" r={r} fill="none" stroke="#ff4d3d" strokeWidth="3" opacity={1.2 - r / 70} />)}<circle cx="150" cy="44" r="8" fill="#ff4d3d" />
    <path d="M0 262c70-16 230-16 300 0v38H0Z" fill="#0b1118" /><path d="M222 262v-34c0-14 18-14 18 0v34Z" fill="#dce6ee" /><path d="M240 238 300 214v52Z" fill="#fff6c8" opacity=".3" />
  </>,
  skate: <>
    <path fill="#ff7a59" d="M0 0h300v300H0z" /><circle cx="226" cy="76" r="40" fill="#ffd9a8" /><path d="M0 120h44V70h40v70h30V96h46v60h34v-40h36v50h70v134H0Z" fill="#6a2c70" />
    <path d="M0 300c90 0 120-20 150-70s80-60 150-60v130Z" fill="#2b1540" /><g transform="rotate(-24 150 170)"><path d="M92 196h112c10 0 10 9 0 9H92c-10 0-10-9 0-9Z" fill="#ffd166" /><circle cx="112" cy="212" r="7" fill="#fff" /><circle cx="184" cy="212" r="7" fill="#fff" />
      <path d="M124 194l14-34-8-34 34-10 18 22 22-8" fill="none" stroke="#1c0f2b" strokeWidth="14" strokeLinecap="round" strokeLinejoin="round" /><path d="m140 160 26 8 6 26" fill="none" stroke="#1c0f2b" strokeWidth="14" strokeLinecap="round" /><circle cx="150" cy="100" r="15" fill="#1c0f2b" /></g>
  </>,
}

export function Cover({ game }: { game: GameId }) {
  return <svg className="sc-cover" viewBox="0 0 300 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">{covers[game]}</svg>
}

const icons: Record<AppId, ReactNode> = {
  library: <Library24Regular />, gamepass: <span className="sc-gamepass" />, store: <img src={shellIcon('store')} alt="" />, settings: <img src={shellIcon('settings')} alt="" />,
  achievements: <Trophy24Filled />, edge: <img src={shellIcon('edge')} alt="" />, experiences: <WindowMultipleSwap20Regular />,
}

export function AppArt({ app }: { app: AppId }) {
  return <span className="sc-app" data-app={app}>{icons[app]}</span>
}

