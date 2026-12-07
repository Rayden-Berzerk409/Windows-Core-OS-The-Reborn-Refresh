import { useTranslation } from 'react-i18next'
import { shellMetadataList, isShellId } from '../../../../core/shells'
import type { ShellId } from '../../../../core/types/system.types'
import { SetupSelectionList } from '../../components/SetupControls'
import { EditionIcon } from './EditionIcon'
import './EditionScreen.css'

export interface EditionScreenProps {
  availableShells: readonly ShellId[]
  selectedShell: ShellId
  onShellChange: (shell: ShellId) => void
  disabled?: boolean
}

export function EditionScreen({ availableShells, selectedShell, onShellChange, disabled = false }: EditionScreenProps) {
  const { t } = useTranslation(['setup', 'shells'])
  const editions = shellMetadataList.filter(shell => availableShells.includes(shell.id))
  const selected = editions.find(shell => shell.id === selectedShell)

  return (
    <div className="wcos-edition-screen">
      <SetupSelectionList
        label={t('setup:edition.available')}
        columns={[
          { key: 'name', label: t('setup:edition.operatingSystem'), width: 'minmax(0, 1fr)' },
          { key: 'architecture', label: t('setup:edition.architecture'), width: 'auto', align: 'right' },
        ]}
        items={editions.map(shell => ({
          id: shell.id,
          cells: {
            name: <span className="wcos-edition-row-name"><EditionIcon icon={shell.icon} /><span>{shell.name}</span></span>,
            architecture: shell.architecture,
          },
        }))}
        value={selected?.id ?? ''}
        onChange={value => {
          if (!disabled && isShellId(value) && availableShells.includes(value)) onShellChange(value)
        }}
        showDescription={false}
        maxHeight={240}
        emptyMessage={t('setup:controls.empty')}
        disabled={disabled}
      />
      <div className="wcos-edition-details" aria-live="polite" aria-atomic="true">
        {selected && <>
          <EditionIcon icon={selected.icon} size={32} />
          <div className="wcos-edition-details-text">
            <span className="wcos-edition-details-name">{selected.name}</span>
            <span className="wcos-edition-details-category">{t(`shells:categories.${selected.category}`)}</span>
            <span className="wcos-edition-details-description">{t(selected.descriptionKey)}</span>
          </div>
        </>}
      </div>
    </div>
  )
}
