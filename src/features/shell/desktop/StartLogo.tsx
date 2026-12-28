/* Panes, colours and order of the Windows 10X boot animation: the logo lights
   up in cyan and each pane then settles into its own gradient. */
const panes = [
  { id: 'tl', path: 'M2.4 12.6 38.6 7v40H0V15.4q0-2.4 2.4-2.8Z', glow: '#05c2f3', from: '#17a6ea', to: '#0581ce' },
  { id: 'tr', path: 'M43.4 6.3 96.8.1q2.8-.3 2.8 2.5V47H43.4Z', glow: '#7ee9fe', from: '#00d3fc', to: '#0cb4e9' },
  { id: 'bl', path: 'M0 51h38.6v39.4L2.4 85.2Q0 84.8 0 82.4Z', glow: '#00afed', from: '#005eae', to: '#004699' },
  { id: 'br', path: 'M43.4 51h56.2v44.4q0 2.8-2.8 2.500L43.4 91.200Z', glow: '#00c5f8', from: '#00a6f0', to: '#0681c9' },
] as const

export function StartLogo({ active }: { active: boolean }) {
  return (
    <svg className="x10-start-logo" data-active={active} viewBox="0 0 99.6 98" aria-hidden="true">
      <defs>{panes.map(pane => (
        <linearGradient key={pane.id} id={`x10-logo-${pane.id}`} x1="0" y1="0" x2="1" y2="1">
          <stop stopColor={pane.from} /><stop offset="1" stopColor={pane.to} />
        </linearGradient>
      ))}</defs>
      {panes.map(pane => <g key={pane.id} data-pane={pane.id}>
        <path d={pane.path} />
        <path d={pane.path} fill={pane.glow} />
        <path d={pane.path} fill={`url(#x10-logo-${pane.id})`} />
      </g>)}
    </svg>
  )
}
