import { useLayoutEffect, useId, useRef } from 'react'
import type { SetupDialogProps } from './setup-dialog.types'
import './SetupDialog.css'
export function SetupDialog({open,title,description,children,actions,reducedMotion=false,dismissible=true,onDismiss}: SetupDialogProps) {
 const ref=useRef<HTMLDialogElement>(null); const id=useId()
 useLayoutEffect(()=>{
  const el=ref.current; if(!el || !open) return
  const previous=document.activeElement
  if(!el.open) el.showModal()
  el.querySelector<HTMLElement>('[data-dialog-initial]')?.focus()
  return ()=>{ if(el.open) el.close(); if(previous instanceof HTMLElement && previous.isConnected) previous.focus() }
 },[open])
 return <dialog ref={ref} className="wcos-native-dialog" data-reduced-motion={reducedMotion} aria-labelledby={id} aria-describedby={description?`${id}-desc`:undefined} onCancel={e=>{e.preventDefault(); if(dismissible) onDismiss()}}>
  <div className="wcos-dialog-body"><h2 id={id}>{title}</h2>{description&&<p id={`${id}-desc`}>{description}</p>}{children}</div>
  <div className="wcos-dialog-actions">{actions}</div>
 </dialog>
}
