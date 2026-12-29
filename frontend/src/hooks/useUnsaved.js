import { useEffect, useId } from 'react'
import { useBlocker } from 'react-router'
import { useAsk } from '../context/AdminContext.jsx'

const unsaved = new Set() // forms on the screen with typing that is not saved

export function useUnsaved(dirty) {
  const id = useId()
  useEffect(() => {
    if (dirty) unsaved.add(id)
    else unsaved.delete(id)
    return () => { unsaved.delete(id) }
  }, [dirty, id])
}

/** Asks before unsaved typing is lost, inside the dashboard and when closing the page. Used once, in the layout. */
export function useUnsavedGuard() {
  const ask = useAsk()
  const blocker = useBlocker(() => unsaved.size > 0)
  useEffect(() => {
    if (blocker.state !== 'blocked') return
    ask({ title: 'Leave without saving?', text: 'Your changes on this screen will be lost.', action: 'Leave', cancel: 'Stay here', danger: true })
      .then((yes) => (yes ? blocker.proceed() : blocker.reset()))
  }, [blocker, ask])
  useEffect(() => {
    const warn = (e) => { if (unsaved.size) e.preventDefault() }
    addEventListener('beforeunload', warn)
    return () => removeEventListener('beforeunload', warn)
  }, [])
}
