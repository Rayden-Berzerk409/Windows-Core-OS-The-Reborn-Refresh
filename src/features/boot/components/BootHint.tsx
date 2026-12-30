import type { OEMProfileId } from '../../../core/boot/boot.types'
import { oemKeys } from '../../../core/boot/oem.keys'

/* Only what the maker writes on its own logo screen. */
export function BootHint({ oem }: { oem: OEMProfileId }) {
  const { hint } = oemKeys[oem]
  return hint ? <p className="wcos-boot-hint" lang="en" data-place={hint.place}>{hint.lines.map(line => <span key={line}>{line}</span>)}</p> : null
}
