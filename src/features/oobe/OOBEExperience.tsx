
import { useState } from 'react'
import { useSystemStore } from '../../core/state/system.store'
import { FirstExperienceCinematic } from './components/FirstExperienceCinematic'
import './OOBEExperience.css'

type OOBEStage = 'cinematic' | 'interactive'

export function OOBEExperience() {
  const [stage, setStage] = useState<OOBEStage>('cinematic')

  return (
    <main
      className="wcos-oobe-experience"
      data-stage={stage}
    >
      {stage === 'cinematic' ? (
        <FirstExperienceCinematic
          onComplete={() => setStage('interactive')}
        />
      ) : (
        <section className="wcos-oobe-handover">
          <h1>OOBE — Handover</h1>
          <p>First Experience Engine initialized.</p>

          <button
            onClick={() => useSystemStore.getState().resetSystem()}
          >
            Reset virtual session
          </button>
        </section>
      )}
    </main>
  )
}
