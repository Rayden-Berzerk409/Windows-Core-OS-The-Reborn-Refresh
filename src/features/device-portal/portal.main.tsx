import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

import '../../index.css'
import { i18nReady } from '../../core/i18n'
import { DevicePortal } from './DevicePortal'
import { createPortalLink } from './portal.link'

const link = createPortalLink()

void i18nReady.then(() => createRoot(document.getElementById('root')!).render(
  <StrictMode><DevicePortal link={link} /></StrictMode>,
))
