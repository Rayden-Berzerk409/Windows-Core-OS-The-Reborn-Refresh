
import {
  useId,
  useRef,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
} from 'react'

import './SetupSelectionList.css'

export interface SetupSelectionListColumn {
  key: string
  label: string
  width?: string
  align?: 'left' | 'center' | 'right'
}

export interface SetupSelectionListItem {
  id: string
  cells: Record<string, ReactNode>
  description?: string
  disabled?: boolean
}

interface SetupSelectionListProps {
  label: string
  columns: readonly SetupSelectionListColumn[]
  items: readonly SetupSelectionListItem[]
  value: string
  onChange: (value: string) => void
  showDescription?: boolean
  maxHeight?: number
  emptyMessage?: string
  disabled?: boolean
}

export default function SetupSelectionList({
  label,
  columns,
  items,
  value,
  onChange,
  showDescription = true,
  maxHeight = 240,
  emptyMessage = 'No hay elementos disponibles.',
  disabled = false,
}: SetupSelectionListProps) {
  const id = useId()
  const listRef = useRef<HTMLDivElement>(null)

  const labelId = `${id}-label`
  const descriptionId = `${id}-description`

  const selectedIndex = items.findIndex(
    (item) => item.id === value
  )

  const selectedItem = items[selectedIndex]

  const activeIndex =
    selectedItem && !selectedItem.disabled
      ? selectedIndex
      : items.findIndex((item) => !item.disabled)

  const gridTemplateColumns = columns
    .map((column) => column.width ?? 'minmax(0, 1fr)')
    .join(' ')

  const listStyle = {
    '--setup-list-columns': gridTemplateColumns,
    '--setup-list-max-height': `${maxHeight}px`,
  } as CSSProperties

  function selectItem(index: number) {
    const item = items[index]

    if (!item || item.disabled || disabled) return

    onChange(item.id)

    document
      .getElementById(`${id}-option-${index}`)
      ?.scrollIntoView({
        block: 'nearest',
      })
  }

  function handleKeyDown(
    event: KeyboardEvent<HTMLDivElement>
  ) {
    if (disabled || items.length === 0) return

    const availableIndices = items
      .map((item, index) =>
        item.disabled ? -1 : index
      )
      .filter((index) => index >= 0)

    if (availableIndices.length === 0) return

    const currentPosition =
      availableIndices.indexOf(activeIndex)

    let nextIndex: number | undefined

    switch (event.key) {
      case 'ArrowDown':
        nextIndex = availableIndices[
          Math.min(
            currentPosition + 1,
            availableIndices.length - 1
          )
        ]
        break

      case 'ArrowUp':
        nextIndex = availableIndices[
          Math.max(currentPosition - 1, 0)
        ]
        break

      case 'Home':
        nextIndex = availableIndices[0]
        break

      case 'End':
        nextIndex =
          availableIndices[availableIndices.length - 1]
        break

      case 'Enter':
      case ' ':
        nextIndex = activeIndex
        break

      default:
        return
    }

    event.preventDefault()

    if (nextIndex !== undefined) {
      selectItem(nextIndex)
    }
  }

  return (
    <div
      className="wcos-setup-selection-list"
      data-disabled={disabled}
      style={listStyle}
    >
      <span
        id={labelId}
        className="wcos-setup-field-label"
      >
        {label}
      </span>

      <div className="wcos-setup-list-surface">
        <div
          className="wcos-setup-list-header"
          aria-hidden="true"
        >
          {columns.map((column) => (
            <span
              key={column.key}
              style={{
                textAlign: column.align ?? 'left',
              }}
            >
              {column.label}
            </span>
          ))}
        </div>

        <div
          ref={listRef}
          className="wcos-setup-list-body"
          role="listbox"
          tabIndex={disabled ? -1 : 0}
          aria-labelledby={labelId}
          aria-disabled={disabled || undefined}
          aria-describedby={
            showDescription && selectedItem?.description
              ? descriptionId
              : undefined
          }
          aria-activedescendant={
            activeIndex >= 0
              ? `${id}-option-${activeIndex}`
              : undefined
          }
          onKeyDown={handleKeyDown}
        >
          {items.length === 0 ? (
            <div className="wcos-setup-list-empty">
              {emptyMessage}
            </div>
          ) : (
            items.map((item, index) => (
              <div
                key={item.id}
                id={`${id}-option-${index}`}
                role="option"
                aria-selected={item.id === value}
                aria-disabled={
                  item.disabled || disabled || undefined
                }
                className="wcos-setup-list-row"
                onClick={() => {
                  if (item.disabled || disabled) return

                  listRef.current?.focus({
                    preventScroll: true,
                  })

                  selectItem(index)
                }}
              >
                <span
                  className="wcos-setup-list-indicator"
                  aria-hidden="true"
                />

                {columns.map((column) => (
                  <span
                    key={column.key}
                    className="wcos-setup-list-cell"
                    style={{
                      textAlign: column.align ?? 'left',
                    }}
                  >
                    {column.label && (
                      <span className="wcos-setup-list-sr-only">
                        {column.label}:{' '}
                      </span>
                    )}

                    {item.cells[column.key] ?? '—'}
                  </span>
                ))}
              </div>
            ))
          )}
        </div>
      </div>

      {showDescription && (
        <div
          id={descriptionId}
          className="wcos-setup-list-description"
        >
          {selectedItem?.description ?? ''}
        </div>
      )}
    </div>
  )
}
