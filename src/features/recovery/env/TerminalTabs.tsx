import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Add16Regular, ChevronDown16Regular, Dismiss12Regular } from '@fluentui/react-icons'

import { windowsIcon } from '../core/recovery.assets'
import { fontSizes, profiles, schemeNames, useTerminalStore } from '../core/terminal.store'
import { Menu } from './MenuBar'

/* The title bar of Windows Terminal: its tabs, a new one and its menu. */
export function TerminalTabs() {
  const { t } = useTranslation('recovery')
  const { tabs, active, scheme, size } = useTerminalStore()
  const { add, close, zoom } = useTerminalStore.getState()
  const [open, setOpen] = useState(false)
  const nameOf = (profile: typeof profiles[number]) => profile === 'cmd' ? t('tools.console.title') : 'DiskPart'

  return <div className="rc-tabs">
    <div role="tablist" aria-label={t('terminal.tabs')}>{tabs.map(tab => {
      const name = `${nameOf(tab.profile)}${tab.running ? ` - ${tab.running}` : ''}`
      return <span key={tab.id} data-active={tab.id === active} onAuxClick={event => { if (event.button === 1) close(tab.id) }}>
        <button type="button" role="tab" aria-selected={tab.id === active} title={name} onClick={() => useTerminalStore.setState({ active: tab.id })}>
          <img src={windowsIcon(tab.profile === 'cmd' ? 'console' : 'disks')} alt="" /><b>{name}</b></button>
        <button type="button" aria-label={t('terminal.close')} title={t('terminal.close')} onClick={() => close(tab.id)}><Dismiss12Regular /></button></span>
    })}</div>
    <button type="button" aria-label={t('terminal.new')} title={t('terminal.new')} onClick={() => add('cmd')}><Add16Regular /></button>
    <span className="rc-tabs-menu"><button type="button" aria-label={t('terminal.options')} title={t('terminal.options')} aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(!open)}><ChevronDown16Regular /></button>
      {open && <Menu label={t('terminal.options')} onClose={() => setOpen(false)} items={[
        ...profiles.map(profile => ({ id: profile, label: nameOf(profile), act: () => add(profile) })), null,
        ...schemeNames.map(id => ({ id, label: id, checked: id === scheme, act: () => useTerminalStore.setState({ scheme: id }) })), null,
        { id: 'larger', label: t('terminal.larger'), act: () => zoom(2), disabled: size >= fontSizes.max },
        { id: 'smaller', label: t('terminal.smaller'), act: () => zoom(-2), disabled: size <= fontSizes.min },
        { id: 'usual', label: t('terminal.usual'), act: () => zoom(0), disabled: size === fontSizes.usual },
      ]} />}</span>
  </div>
}
