import { useState } from 'react'

interface DisclosureLinkProps {
  label: string
  notice: string
}

/* Windows opens a web page here; the simulation answers in place. */
export function DisclosureLink({ label, notice }: DisclosureLinkProps) {
  const [open, setOpen] = useState(false)

  return (
    <>
      <button
        type="button"
        className="wcos-oobe-link"
        aria-expanded={open}
        onClick={() => setOpen(current => !current)}
      >
        {label}
      </button>
      {open && (
        <span className="wcos-oobe-notice wcos-oobe-disclosure" role="status">
          {notice}
        </span>
      )}
    </>
  )
}
