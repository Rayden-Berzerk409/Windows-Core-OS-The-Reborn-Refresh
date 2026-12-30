import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { Checkmark16Regular } from '@fluentui/react-icons'

export interface MenuItem { readonly id: string; readonly label: string; readonly act: () => void; readonly disabled?: boolean; readonly checked?: boolean }
/* `null` draws a line. */
export type MenuItems = readonly (MenuItem | null)[]

export function Menu({ items, label, style, onClose }: { items: MenuItems; label: string; style?: CSSProperties; onClose: () => void }) {
  const list = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const opener = document.activeElement
    list.current?.querySelector<HTMLElement>('button:not(:disabled)')?.focus({ preventScroll: true })
    return () => { if (opener instanceof HTMLElement) opener.focus({ preventScroll: true }) }
  }, [])
  return <><button type="button" className="rc-menu-veil" tabIndex={-1} aria-hidden="true" onClick={onClose} onContextMenu={event => { event.preventDefault(); onClose() }} />
    <div ref={list} className="rc-menu" role="menu" aria-label={label} style={style} onKeyDown={event => {
      if (event.key === 'Escape' || event.key === 'Tab') { event.preventDefault(); event.stopPropagation(); onClose(); return }
      const move = event.key === 'ArrowDown' ? 1 : event.key === 'ArrowUp' ? -1 : 0
      if (!move) return
      event.preventDefault(); event.stopPropagation()
      const buttons = [...event.currentTarget.querySelectorAll<HTMLElement>('button:not(:disabled)')]
      buttons[(buttons.findIndex(item => item === document.activeElement) + move + buttons.length) % buttons.length]?.focus()
    }}>{items.map((item, index) => item
      ? <button key={item.id} type="button" role={item.checked === undefined ? 'menuitem' : 'menuitemcheckbox'} aria-checked={item.checked} disabled={item.disabled}
        onClick={() => { onClose(); item.act() }}><i>{item.checked && <Checkmark16Regular />}</i>{item.label}</button>
      : <hr key={index} />)}</div></>
}

export interface ToolButton { readonly id: string; readonly label: string; readonly icon: ReactNode; readonly act: () => void; readonly disabled?: boolean; readonly pressed?: boolean }

/* The menus and the buttons of the classic consoles of Windows. */
export function MenuBar({ menus, buttons, label }: {
  menus: readonly { readonly id: string; readonly label: string; readonly items: MenuItems }[]; buttons: readonly (ToolButton | null)[]; label: string
}) {
  const [open, setOpen] = useState<string | null>(null)
  return <div className="rc-mmc-bars">
    <div className="rc-menubar" role="menubar" aria-label={label}>{menus.map(menu => <span key={menu.id}>
      <button type="button" role="menuitem" aria-haspopup="menu" aria-expanded={open === menu.id} onClick={() => setOpen(open === menu.id ? null : menu.id)}
        onPointerEnter={() => { if (open) setOpen(menu.id) }}>{menu.label}</button>
      {open === menu.id && <Menu items={menu.items} label={menu.label} onClose={() => setOpen(null)} />}</span>)}</div>
    <div className="rc-mmc-tools" role="toolbar" aria-label={label}>{buttons.map((button, index) => button
      ? <button key={button.id} type="button" title={button.label} aria-label={button.label} aria-pressed={button.pressed} disabled={button.disabled} onClick={button.act}>{button.icon}</button>
      : <i key={index} />)}</div>
  </div>
}
