import { useEffect, useState } from 'react'

import { useKioskStore } from '../core/kiosk.store'

/* Own drawing: a small red board over a blue circle, as Windows 10 IoT Core
   showed while it started. Its light follows the program of the device. */
export function BoardArt({ live = true }: { live?: boolean }) {
  const { on, interval } = useKioskStore(state => state.led)
  const [lit, setLit] = useState(true)

  useEffect(() => {
    if (!live || !on) return
    const timer = window.setInterval(() => setLit(value => !value), interval)
    return () => window.clearInterval(timer)
  }, [interval, live, on])

  const shining = on && (lit || !live)
  return (
    <svg className="ki-board" viewBox="0 0 480 400" aria-hidden="true">
      <defs>
        <radialGradient id="ki-circle" cx=".35" cy=".25" r=".9"><stop stopColor="#3aa0ff" /><stop offset="1" stopColor="#0a5fc4" /></radialGradient>
        <linearGradient id="ki-pcb" x2="1" y2="1"><stop stopColor="#f0545c" /><stop offset="1" stopColor="#b11734" /></linearGradient>
        <linearGradient id="ki-metal" x2="0" y2="1"><stop stopColor="#f4f7fb" /><stop offset="1" stopColor="#aab4c3" /></linearGradient>
        <linearGradient id="ki-chip" x2="1" y2="1"><stop stopColor="#3a4150" /><stop offset="1" stopColor="#1b1f28" /></linearGradient>
      </defs>
      <circle cx="240" cy="200" r="186" fill="url(#ki-circle)" />
      <circle cx="240" cy="200" r="186" fill="none" stroke="#fff" strokeOpacity=".22" strokeWidth="2" />
      <rect x="88" y="104" width="312" height="208" rx="18" fill="#04214a" opacity=".32" />
      <rect x="84" y="94" width="312" height="208" rx="18" fill="url(#ki-pcb)" /><rect x="85.5" y="95.5" width="309" height="205" rx="16.5" fill="none" stroke="#fff" strokeOpacity=".32" />
      {[[101, 111], [336, 111], [101, 285], [336, 285]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="7" fill="#0a5fc4" stroke="#ffd9a0" strokeWidth="3" />)}
      <g fill="none" stroke="#ffb3b3" strokeOpacity=".5" strokeWidth="2">
        <path d="M150 196h-24l-18 18v34M150 210h-16l-12 12v30M246 170h24l16-16h26M246 184h34l14-14h20M246 226h22l18 18h22M190 246v14l14 14h40M206 246v8l10 10h30" />
      </g>
      <rect x="120" y="103" width="200" height="18" rx="3" fill="#20252f" />
      {Array.from({ length: 40 }, (_, index) => <rect key={index} x={124.5 + (index % 20) * 9.7} y={index < 20 ? 106 : 113.5} width="4.5" height="4.5" rx="1" fill="#ffd38a" />)}
      <rect x="150" y="152" width="96" height="94" rx="9" fill="url(#ki-chip)" /><rect x="151" y="153" width="94" height="92" rx="8" fill="none" stroke="#fff" strokeOpacity=".16" />
      <g fill="#fff">{[[180, 181], [200, 181], [180, 201], [200, 201]].map(([x, y]) => <rect key={`${x}-${y}`} x={x} y={y} width="17.5" height="17.5" rx="1.5" />)}</g>
      <rect x="268" y="196" width="46" height="38" rx="5" fill="url(#ki-chip)" /><rect x="262" y="136" width="34" height="24" rx="4" fill="url(#ki-metal)" />
      <rect x="352" y="118" width="56" height="44" rx="4" fill="url(#ki-metal)" /><rect x="352" y="172" width="56" height="44" rx="4" fill="url(#ki-metal)" />
      <rect x="350" y="228" width="58" height="48" rx="4" fill="url(#ki-metal)" /><path d="M396 126h7v28h-7M396 180h7v28h-7M392 238h11v28h-11" fill="#5b6678" />
      <rect x="130" y="286" width="44" height="22" rx="4" fill="url(#ki-metal)" /><rect x="206" y="282" width="62" height="26" rx="4" fill="url(#ki-metal)" />
      <rect x="76" y="176" width="26" height="54" rx="4" fill="url(#ki-metal)" />
      <circle cx="118" cy="142" r="22" fill="#7dffb0" opacity={shining ? .34 : 0} /><circle cx="118" cy="142" r="6.5" fill={shining ? '#7dffb0' : '#1d6b43'} />
      <circle cx="118" cy="162" r="4.5" fill="#ff8a8a" />
    </svg>
  )
}
