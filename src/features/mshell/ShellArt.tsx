import type { ShellId } from '../../core/types/system.types'
import { shellAssets } from '../shell/core/shell.assets'

/* Each shell drawn as its own screen, not as a logo. */
function Scene({ shell }: { shell: ShellId }) {
  switch (shell) {
    case 'windows-10x': return <>
      <rect x="55" y="12" width="50" height="62" rx="2" fill="#f4f6fa" />
      <path d="M57 12h46a2 2 0 0 1 2 2v9H55v-9a2 2 0 0 1 2-2Z" fill="#dfe5ee" />
      <rect x="61" y="15" width="38" height="4.5" rx="1" fill="#fff" />
      {Array.from({ length: 12 }, (_, i) => <rect key={i} x={62 + i % 4 * 10} y={29 + Math.floor(i / 4) * 11}
        width="6.5" height="6.5" rx="1.4" fill={['#0078d4', '#2ba3e8', '#f2b90c', '#4d5b6e'][(i * 7 + (i >> 2)) % 4]} />)}
      <rect y="81" width="160" height="9" fill="#f7f8fa" />
      {[68, 77, 86].map((x, i) => <rect key={x} x={x} y="83.5" width="4" height="4" rx=".8" fill={i ? '#8a94a3' : '#0078d4'} />)}
    </>
    case 'aruba': return <>
      <rect x="12" y="10" width="136" height="64" rx="3" fill="#f7fbfb" />
      <path d="M22 58c10-26 18-30 23-18s7 14 13 2 12-14 17-2" fill="none" stroke="#0f8d95" strokeWidth="1.8" strokeLinecap="round" />
      <path d="m84 27 18-2.5 1 14-18 1.500Z" fill="#ffd76a" /><path d="m107 30 17 1-1 14-17-1Z" fill="#8fd6c9" />
      <path d="m92 47 17-1 1 14-17 1Z" fill="#f3a6b4" /><path d="M128 20v40" stroke="#6659b5" strokeWidth="1.5" strokeDasharray="2 2.5" />
      <circle cx="137" cy="24" r="4" fill="#6659b5" /><circle cx="137" cy="36" r="4" fill="#0f8d95" /><circle cx="137" cy="48" r="4" fill="#d9822b" />
      <rect x="58" y="78" width="44" height="7" rx="3.5" fill="#ffffffd9" />
      {[66, 76, 86, 95].map((x, i) => <circle key={x} cx={x} cy="81.5" r="1.7" fill={['#1d3b44', '#0f8d95', '#d64545', '#6659b5'][i]} />)}
    </>
    case 'scarlett': return <>
      <circle cx="15" cy="12" r="3.5" fill="#fff" /><rect x="22" y="10.5" width="22" height="3" rx="1.5" fill="#ffffffa6" />
      <rect x="11" y="21" width="42" height="42" rx="2.5" fill="#9bf00b" stroke="#fff" strokeWidth="1.4" />
      <path d="M24 47c0-7 3-10 8-10s8 3 8 10c0 3-3 3-4.5 0h-7C27 50 24 50 24 47Z" fill="#0d3b0d" />
      {[57, 82, 107, 132].map((x, i) => <rect key={x} x={x} y="30" width="22" height="33" rx="2" fill={['#1f8a3b', '#2f6f8f', '#8b5a2b', '#5b3f8f'][i]} />)}
      {[11, 48, 85, 122].map(x => <rect key={x} x={x} y="69" width="33" height="13" rx="2" fill="#ffffff26" />)}
    </>
    case 'oasis': return <>
      <path d="M0 0 44 24v34L0 90M160 0l-44 24v34l44 32M44 24h72M44 58h72" fill="none" stroke="#ffffff52" />
      <path d="m16 30 34 5v23l-34 7Z" fill="#ffffffd9" /><path d="m20 36 26 3.500v2.500l-26-3ZM20 45l20 1v2l-20-.5Z" fill="#7f62c9" />
      <rect x="57" y="22" width="46" height="28" rx="2.5" fill="#fff" /><rect x="61" y="26" width="38" height="16" rx="1.5" fill="#a58be8" />
      <path d="m61 42 12-10 9 7 6-4 11 7Z" fill="#5b3fa8" /><path d="m144 30-34 5v23l34 7Z" fill="#ffffffa6" />
      <ellipse cx="80" cy="73" rx="22" ry="5" fill="none" stroke="#fff" /><circle cx="80" cy="73" r="2" fill="#fff" />
    </>
    case 'kiosk': return <>
      <rect x="10" y="9" width="28" height="72" rx="3" fill="#ffffffe6" /><circle cx="24" cy="21" r="5" fill="#3c709c" />
      {[33, 43, 53].map((y, i) => <rect key={y} x="15" y={y} width="18" height="5" rx="2.5" fill={i ? '#c3d3e2' : '#3c709c'} />)}
      <rect x="43" y="9" width="107" height="38" rx="3" fill="#ffffffd9" /><rect x="50" y="17" width="44" height="6" rx="2" fill="#24496b" />
      <rect x="50" y="27" width="32" height="3" rx="1.5" fill="#7f9bb5" /><rect x="50" y="36" width="24" height="6" rx="3" fill="#3c709c" />
      <circle cx="126" cy="28" r="12" fill="#a9c4da" /><path d="m122 28 3.5 3.5 6-7" fill="none" stroke="#fff" strokeWidth="2.4" />
      {[43, 80, 117].map(x => <rect key={x} x={x} y="52" width="33" height="29" rx="3" fill="#ffffffa6" />)}
    </>
  }
}

export function ShellArt({ shell }: { shell: ShellId }) {
  return (
    <div className="mshell-art" data-shell={shell} aria-hidden="true"
      style={shell === 'windows-10x' ? { backgroundImage: `url("${shellAssets.wallpaperThumbnail}")` } : undefined}>
      <svg viewBox="0 0 160 90" preserveAspectRatio="xMidYMid slice"><Scene shell={shell} /></svg>
    </div>
  )
}
