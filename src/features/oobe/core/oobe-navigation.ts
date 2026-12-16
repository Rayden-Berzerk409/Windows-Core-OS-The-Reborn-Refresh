
import type { OOBEScreenId } from './oobe.types'

/* ========================================
   WCOS OOBE Navigation Controller
   ======================================== */

const nextScreenMap: Record<
  OOBEScreenId,
  OOBEScreenId | null
> = {
  region: 'keyboard',
  keyboard: 'additional-keyboard',
  'additional-keyboard': 'regional-complete',
  'regional-complete': null,
}

export function resolveNextOOBEScreen(
  currentScreen: OOBEScreenId,
): OOBEScreenId | null {
  return nextScreenMap[currentScreen]
}
