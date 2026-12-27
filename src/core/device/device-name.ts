/* ========================================
   WCOS Device Identity
   Name rules follow Windows computer names
   ======================================== */

export const deviceNameMaxLength = 15

export type DeviceNameError =
  | 'too-long'
  | 'invalid-characters'
  | 'only-numbers'

export function validateDeviceName(
  name: string,
): DeviceNameError | null {
  if (name.length > deviceNameMaxLength) return 'too-long'
  if (!/^[A-Za-z0-9_-]*$/.test(name)) return 'invalid-characters'
  if (/^[0-9]+$/.test(name)) return 'only-numbers'
  return null
}

export function isValidDeviceName(name: string): boolean {
  return name.length > 0 && validateDeviceName(name) === null
}

/* Same shape as the names Windows assigns when this step is skipped. */
export function generateDeviceName(): string {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
  let suffix = ''
  for (let index = 0; index < 7; index++) {
    suffix += alphabet[Math.floor(Math.random() * alphabet.length)]
  }
  return `DESKTOP-${suffix}`
}
