
import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
} from 'react'

import {
  ChevronDown16Regular,
} from '@fluentui/react-icons'

import './SetupComboBox.css'

export interface SetupComboBoxOption {
  value: string
  label: string
}

interface SetupComboBoxProps {
  label: string
  value: string
  options: readonly SetupComboBoxOption[]
  onChange: (value: string) => void
  placeholder?: string
  disabled?: boolean
}

export default function SetupComboBox({
  label,
  value,
  options,
  onChange,
  placeholder = 'Selecciona una opción',
  disabled = false,
}: SetupComboBoxProps) {
  const [open, setOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(-1)

  const rootRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)

  const id = useId()
  const labelId = `${id}-label`
  const valueId = `${id}-value`
  const listboxId = `${id}-listbox`

  const selectedIndex = options.findIndex(
    (option) => option.value === value
  )

  const selectedOption = options[selectedIndex]

  const isDisabled = disabled || options.length === 0
  const expanded = open && !isDisabled

  function openFlyout() {
    if (isDisabled) return

    setActiveIndex(
      selectedIndex >= 0 ? selectedIndex : 0
    )

    setOpen(true)
  }

  function closeFlyout() {
    setOpen(false)
  }

  function selectOption(index: number) {
    const option = options[index]

    if (!option || isDisabled) return

    onChange(option.value)
    closeFlyout()

    triggerRef.current?.focus()
  }

  useEffect(() => {
    if (!expanded) return

    function handleOutsideClick(event: PointerEvent) {
      if (
        event.target instanceof Node &&
        !rootRef.current?.contains(event.target)
      ) {
        setOpen(false)
      }
    }

    document.addEventListener(
      'pointerdown',
      handleOutsideClick
    )

    return () => {
      document.removeEventListener(
        'pointerdown',
        handleOutsideClick
      )
    }
  }, [expanded])

  useEffect(() => {
    if (!expanded || activeIndex < 0) return

    document
      .getElementById(`${id}-option-${activeIndex}`)
      ?.scrollIntoView({
        block: 'nearest',
      })
  }, [expanded, activeIndex, id])

  function handleKeyDown(
    event: KeyboardEvent<HTMLButtonElement>
  ) {
    if (isDisabled) return

    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault()

        if (!expanded) {
          openFlyout()
        } else {
          setActiveIndex((current) =>
            Math.min(current + 1, options.length - 1)
          )
        }

        break

      case 'ArrowUp':
        event.preventDefault()

        if (!expanded) {
          openFlyout()
        } else {
          setActiveIndex((current) =>
            Math.max(current - 1, 0)
          )
        }

        break

      case 'Home':
        if (expanded) {
          event.preventDefault()
          setActiveIndex(0)
        }

        break

      case 'End':
        if (expanded) {
          event.preventDefault()
          setActiveIndex(options.length - 1)
        }

        break

      case 'Enter':
      case ' ':
        event.preventDefault()

        if (expanded) {
          selectOption(activeIndex)
        } else {
          openFlyout()
        }

        break

      case 'Escape':
        if (expanded) {
          event.preventDefault()
          event.stopPropagation()
          closeFlyout()
        }

        break

      case 'Tab':
        closeFlyout()
        break
    }
  }

  return (
    <div
      ref={rootRef}
      className="wcos-setup-field wcos-setup-combobox"
      data-open={expanded}
    >
      <span
        id={labelId}
        className="wcos-setup-field-label"
      >
        {label}
      </span>

      <div className="wcos-setup-combobox-container">
        <button
          ref={triggerRef}
          type="button"
          role="combobox"
          className="
            wcos-setup-control
            wcos-setup-combobox-trigger
          "
          aria-labelledby={`${labelId} ${valueId}`}
          aria-expanded={expanded}
          aria-haspopup="listbox"
          aria-controls={
            expanded ? listboxId : undefined
          }
          aria-activedescendant={
            expanded && activeIndex >= 0
              ? `${id}-option-${activeIndex}`
              : undefined
          }
          disabled={isDisabled}
          onKeyDown={handleKeyDown}
          onBlur={closeFlyout}
          onClick={() =>
            expanded ? closeFlyout() : openFlyout()
          }
        >
          <span
            id={valueId}
            className="wcos-setup-combobox-value"
          >
            {selectedOption?.label ?? placeholder}
          </span>

          <ChevronDown16Regular
            className="wcos-setup-combobox-chevron"
            aria-hidden="true"
          />
        </button>

        {expanded && (
          <div
            id={listboxId}
            role="listbox"
            aria-labelledby={labelId}
            className="wcos-setup-combobox-flyout"
          >
            {options.map((option, index) => (
              <div
                key={option.value}
                id={`${id}-option-${index}`}
                role="option"
                aria-selected={option.value === value}
                data-active={index === activeIndex}
                className="wcos-setup-combobox-option"
                onPointerDown={(event) =>
                  event.preventDefault()
                }
                onClick={() => selectOption(index)}
              >
                <span
                  className="wcos-setup-combobox-indicator"
                  aria-hidden="true"
                />

                <span>{option.label}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
