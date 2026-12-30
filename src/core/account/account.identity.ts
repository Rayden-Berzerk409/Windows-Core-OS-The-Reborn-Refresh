import type { WCOSLanguage } from '../i18n'
import type { OnlineAccountKind } from './account.types'
import { aliasMaxLength, displayNameMaxLength, localNameMaxLength } from './account.validation'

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

/* The name of whoever has not chosen one. */
const neutralNames: Record<WCOSLanguage, string> = {
  en: 'User',
  es: 'Usuario',
  'pt-BR': 'Usuário',
}

export function neutralName(language: WCOSLanguage): string {
  return neutralNames[language]
}

/* The visitor may choose the name that the whole simulator uses. The address
   comes from it, and names without Latin letters get a neutral one. */
export function identityOf(chosenName: string, language: WCOSLanguage): AccountIdentity {
  const displayName = chosenName.trim().slice(0, displayNameMaxLength).trim()
    || neutralName(language)
  const alias = displayName.normalize('NFD').toLowerCase()
    .replace(/[^a-z0-9._-]/g, '')
    .slice(0, aliasMaxLength)
    .replace(/^[._-]+|[._-]+$/g, '')
  return { displayName, alias: alias || 'user' }
}

/* Local accounts accept fewer characters. Without a chosen name, it is empty. */
export function localNameOf(chosenName: string): string {
  return chosenName.replace(/["/\\[\]:;|=,+*?<>@]/g, '').trim().slice(0, localNameMaxLength).trim()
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
