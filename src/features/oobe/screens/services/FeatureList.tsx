import type { ReactNode } from 'react'

interface Feature {
  id: string
  icon: ReactNode
  title: string
  description: string
}

/* Icon, bold line and explanation, as in the Windows 11 offers. */
export function FeatureList({ features }: { features: readonly Feature[] }) {
  return (
    <ul className="wcos-oobe-features">
      {features.map(({ id, icon, title, description }) => (
        <li key={id}>
          <span aria-hidden="true">{icon}</span>
          <div>
            <strong>{title}</strong>
            <p>{description}</p>
          </div>
        </li>
      ))}
    </ul>
  )
}
