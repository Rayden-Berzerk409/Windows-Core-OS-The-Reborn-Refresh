import type { ReactNode } from 'react'
export interface SetupDialogProps { open: boolean; title: string; description?: string; children?: ReactNode; actions: ReactNode; reducedMotion?: boolean; dismissible?: boolean; onDismiss: () => void }
