import { useCloud } from './aruba.hooks'
import { nextId, useArubaStore } from './aruba.store'
import type { ArubaDocument, DocumentAppId, DocumentOf } from './aruba.types'

/* Documents of this session first, then the ones kept in the account. */
export function useDocuments(): readonly ArubaDocument[] {
  const documents = useArubaStore(state => state.documents)
  const cloud = useArubaStore(state => state.cloud)
  const { available } = useCloud()
  return [...documents, ...(available ? cloud.filter(item => !documents.some(other => other.id === item.id)) : [])]
}

export function useOpened<A extends DocumentAppId>(app: A): DocumentOf<A> | null {
  return useArubaStore(state => state.documents.find(item => item.id === state.opened[app]) ?? null) as DocumentOf<A> | null
}

export function createDocument<A extends DocumentAppId>(app: A, name: string, content: DocumentOf<A>['content']) {
  useArubaStore.getState().addDocument(
    { id: nextId(app), app, name, content, updatedAt: Date.now(), savedAt: null } as unknown as ArubaDocument)
}
