
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

import '../../index.css'
import '../../core/i18n'

import {
  initializeRegionalServices,
} from '../../core/services/initializeRegionalServices'

import {
  OOBELaboratory,
} from './OOBELaboratory'

import { loadPrivateBootFont } from '../../features/boot/components/boot-font.service'
import { openLaboratoryScreen } from './oobe-lab.session'

/* ========================================
   WCOS OOBE Development Laboratory
   Development-Only Entry Point
   ======================================== */

if (import.meta.env.DEV) {
  await loadPrivateBootFont()
  initializeRegionalServices()
  openLaboratoryScreen('region', 'online')

  const root = document.getElementById('root')

  if (!root) {
    throw new Error(
      '[WCOS OOBE Laboratory] Root element not found.',
    )
  }

  createRoot(root).render(
    <StrictMode>
      <OOBELaboratory />
    </StrictMode>,
  )
}
