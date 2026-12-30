/* Drawn for this project in the style of Fluent UI 2, after the ones that
   Windows uses for each tool. Only `restore` and `updates` come from Windows 11. */
const files = import.meta.glob<string>('../../../assets/recovery/icons/*', { eager: true, query: '?url', import: 'default' })
const icons: Readonly<Record<string, string>> = Object.fromEntries(
  Object.entries(files).map(([path, url]) => [path.slice(path.lastIndexOf('/') + 1, path.lastIndexOf('.')), url]))

export const windowsIcon = (name: string): string => icons[name]
