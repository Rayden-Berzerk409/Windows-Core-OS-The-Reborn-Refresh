import type { VirtualFile } from './desktop.types'

export const RECYCLE_BIN = 'recycle'

export const systemFolders = [
  'desktop', 'downloads', 'documents', 'pictures', 'music', 'videos',
] as const

/* The drives and system folders of the virtual computer. */
export function createVirtualFiles(): readonly VirtualFile[] {
  const now = Date.now()
  const folder = (id: string, parent = 'pc'): VirtualFile =>
    ({ id, parent, kind: 'folder', nameKey: `files.${id}`, icon: id, modifiedAt: now })
  const plain = (id: string, parent: string, name: string): VirtualFile =>
    ({ id, parent, kind: 'folder', name, icon: 'folder', modifiedAt: now })

  return [
    ...systemFolders.map(id => folder(id)),
    { id: 'c', parent: 'pc', kind: 'folder', nameKey: 'files.drive', icon: 'os-drive', modifiedAt: now },
    plain('program-files', 'c', 'Program Files'),
    plain('users', 'c', 'Users'),
    plain('windows', 'c', 'Windows'),
    { id: 'welcome', parent: 'documents', kind: 'welcome', name: 'Windows Core OS - The Reborn.docx', icon: 'word', modifiedAt: now },
    { id: 'readme', parent: 'documents', kind: 'text', nameKey: 'files.readme', icon: 'file', modifiedAt: now },
    { id: 'wallpaper', parent: 'pictures', kind: 'image', nameKey: 'files.wallpaper', icon: 'wallpaper', modifiedAt: now },
  ]
}

export function filePath(files: readonly VirtualFile[], id: string): readonly VirtualFile[] {
  const path: VirtualFile[] = []
  let item = files.find(file => file.id === id)
  while (item) {
    path.unshift(item)
    const { parent } = item
    item = files.find(file => file.id === parent)
  }
  return path
}

/* The folder and everything inside it. */
export function fileTree(files: readonly VirtualFile[], id: string): ReadonlySet<string> {
  const ids = new Set([id])
  let size = 0
  while (size !== ids.size) {
    size = ids.size
    for (const file of files) if (ids.has(file.parent)) ids.add(file.id)
  }
  return ids
}
