import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import './core/i18n'
import {
  initializeRegionalServices,
} from './core/services/initializeRegionalServices'
initializeRegionalServices()
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
