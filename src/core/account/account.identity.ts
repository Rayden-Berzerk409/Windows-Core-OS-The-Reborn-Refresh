import type { OnlineAccountKind } from './account.types'

/* ========================================
   WCOS Fictional Identities
   ".example" is reserved, so these addresses
   can never belong to a real person.
   ======================================== */

const domains: Record<OnlineAccountKind, string> = {
  microsoft: 'outlook.example',
  work: 'contoso.example',
}

export interface AccountIdentity {
  readonly displayName: string
  readonly alias: string
}

export const defaultIdentity: AccountIdentity = {
  displayName: 'Phantom Shadow77',
  alias: 'phantomshadow77',
}

export function accountDomain(kind: OnlineAccountKind): string {
  return `@${domains[kind]}`
}

export function accountEmail(
  kind: OnlineAccountKind,
  alias: string,
): string {
  return `${alias.toLowerCase()}${accountDomain(kind)}`
}
