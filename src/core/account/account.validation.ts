/* ========================================
   WCOS Account Rules
   ======================================== */

export const displayNameMaxLength = 40
export const aliasMaxLength = 30
export const localNameMaxLength = 20
export const pinMinLength = 4
export const pinMaxLength = 32

export function isValidDisplayName(name: string): boolean {
  const trimmed = name.trim()
  return trimmed.length > 0 && trimmed.length <= displayNameMaxLength
}

export function isValidAlias(alias: string): boolean {
  return (
    alias.length <= aliasMaxLength &&
    /^[A-Za-z0-9](?:[A-Za-z0-9._-]*[A-Za-z0-9])?$/.test(alias)
  )
}

/* LOCAL USER NAMES */

export type LocalNameError =
  | 'too-long'
  | 'invalid-characters'
  | 'same-as-device'

export function validateLocalName(
  name: string,
  deviceName: string | null,
): LocalNameError | null {
  const trimmed = name.trim()
  if (trimmed.length > localNameMaxLength) return 'too-long'
  if (/["/\\[\]:;|=,+*?<>@]/.test(trimmed) || /^\.+$/.test(trimmed)) {
    return 'invalid-characters'
  }
  if (
    trimmed.length > 0 &&
    trimmed.toLowerCase() === deviceName?.toLowerCase()
  ) {
    return 'same-as-device'
  }
  return null
}

/* PIN */

export type PinError =
  | 'too-short'
  | 'too-long'
  | 'digits-only'
  | 'too-simple'
  | 'mismatch'

/* Windows rejects PINs with a constant step: 1111, 1234, 1357, 9753... */
function isSimplePattern(pin: string): boolean {
  const digits = [...pin].map(Number)
  const step = (digits[1] - digits[0] + 10) % 10
  return digits.every(
    (digit, index) =>
      index === 0 || (digit - digits[index - 1] + 10) % 10 === step,
  )
}

export function validatePin(
  pin: string,
  confirmation: string,
  lettersAndSymbols: boolean,
): PinError | null {
  const numeric = /^[0-9]*$/.test(pin)
  if (!lettersAndSymbols && !numeric) return 'digits-only'
  if (pin.length < pinMinLength) return 'too-short'
  if (pin.length > pinMaxLength) return 'too-long'
  if (numeric && isSimplePattern(pin)) return 'too-simple'
  if (pin !== confirmation) return 'mismatch'
  return null
}
