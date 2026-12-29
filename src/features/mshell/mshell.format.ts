import { useSystemStore } from '../../core/state/system.store'

/* Megabytes as Windows shows them, in the visitor's format. */
export function useMShellSize() {
  const region = useSystemStore(state => state.preferences.regionalFormat)
  return (megabytes: number) => megabytes < 1000
    ? `${Math.round(megabytes)} MB`
    : `${(megabytes / 1000).toLocaleString(region, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} GB`
}
