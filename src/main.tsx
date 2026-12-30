import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { SimulationGuard } from './features/simulation/SimulationGuard'
import { startSimulation } from './features/simulation/resume'
import './core/i18n'
import { loadPrivateBootFont } from './features/boot/components/boot-font.service'
import {
  initializeRegionalServices,
} from './core/services/initializeRegionalServices'
startSimulation()
initializeRegionalServices()
if (import.meta.env.DEV) await loadPrivateBootFont()
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <SimulationGuard><App /></SimulationGuard>
  </StrictMode>,
)
