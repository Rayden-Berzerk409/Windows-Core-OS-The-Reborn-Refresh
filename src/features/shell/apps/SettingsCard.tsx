import type { ReactNode } from 'react'
import { ChevronRight16Regular } from '@fluentui/react-icons'

export function Card({ icon, title, body, children, onClick }: {
  icon?: ReactNode; title: string; body?: ReactNode; children?: ReactNode; onClick?: () => void
}) {
  const content = <>{icon}<span>{title}{body && <small>{body}</small>}</span>{children}{onClick && <ChevronRight16Regular />}</>
  return onClick
    ? <button type="button" className="x10-card" onClick={onClick}>{content}</button>
    : <div className="x10-card">{content}</div>
}
