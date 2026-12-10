import { useTranslation } from 'react-i18next'
import { Checkmark24Regular } from '@fluentui/react-icons'
import type { getInstallationProgress } from '../../../../core/installation/installation-progress'
import './InstallationProgressScreen.css'

export type InstallationProgressSnapshot = ReturnType<typeof getInstallationProgress>
export function InstallationProgressScreen({ progress, reducedMotion = false }: {
  progress: InstallationProgressSnapshot; reducedMotion?: boolean
}) {
  const { t } = useTranslation('setup')
  const active = progress.stages.find(stage => stage.status === 'active')
  return <section className="wcos-installation-progress" data-reduced-motion={reducedMotion} aria-label={t('installationProgress.title')}>
    <ol>{progress.stages.map(stage => <li key={stage.id} data-status={stage.status} aria-current={stage.status === 'active' ? 'step' : undefined}>
      <span className="wcos-installation-indicator" aria-hidden="true">{stage.status === 'completed' ? <Checkmark24Regular /> : stage.status === 'active' ? <span className="wcos-installation-spinner" /> : null}</span>
      <span>{t(`installationProgress.stages.${stage.id}`)}<span className="wcos-installation-sr"> — {t(`installationProgress.status.${stage.status}`)}</span></span>
    </li>)}</ol>
    <span className="wcos-installation-sr" role="status">{active ? t(`installationProgress.stages.${active.id}`) : t('installationProgress.restart')}</span>
  </section>
}
export function InstallationRestartNotice({ reducedMotion = false }: { reducedMotion?: boolean }) {
  const { t } = useTranslation('setup')
  return <div className="wcos-installation-restart" data-reduced-motion={reducedMotion}><span>{t('installationProgress.restart')}</span><span className="wcos-installation-spinner" aria-hidden="true" /></div>
}
