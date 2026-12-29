import { useCallback, useEffect, useState } from 'react'
import { useAsk } from '../../context/AdminContext.jsx'
import { api, onSaved } from '../../services/admin.js'
import { describe, when } from '../../utils/adminForm.js'

/** Saved changes reach the public site only when someone publishes them. */
export default function PublishBar() {
  const ask = useAsk()
  const [state, setState] = useState(null)
  const [problem, setProblem] = useState('')
  const [open, setOpen] = useState(false)
  const [justSent, setJustSent] = useState(false)
  const read = useCallback(() => api.get('/publish').then(setState, () => {}), [])
  useEffect(() => {
    read()
    let soon // many saves in a row, such as moving a photo, need only one refresh
    const stop = onSaved(() => { clearTimeout(soon); soon = setTimeout(read, 400) })
    return () => { stop(); clearTimeout(soon) }
  }, [read])
  const last = state?.items[0]
  const busy = last?.status === 'requested'
  useEffect(() => {
    if (!busy) return undefined
    const timer = setInterval(read, 10_000)
    return () => clearInterval(timer)
  }, [busy, read])

  async function publish() {
    if (!(await ask({ title: 'Publish to the public website?', text: `${count(state.unpublished)} will be visible to everyone in a few minutes.`, action: 'Publish' }))) return
    setProblem('')
    try { await api.post('/publish'); setJustSent(true); setOpen(false) } catch (e) { setProblem(e.message); read() }
  }
  if (!state) return null
  const count = (n) => `${n} ${n === 1 ? 'change' : 'changes'}`
  const failed = last?.status === 'failed' && state.unpublished > 0
  const live = justSent && last?.status === 'live' && !state.unpublished
  if (!state.unpublished && !busy && !live && !problem) return null
  return (
    <section aria-label="Publishing" className="sticky top-0 z-20 border-b border-outline/50 bg-white px-4 py-2 sm:px-8">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-5 gap-y-1">
        <p role="status" className="font-medium">
          {busy ? 'Publishing. This usually takes a few minutes.'
            : live ? 'Live. The website now shows your changes.'
              : failed ? `Publishing failed. The current site is unchanged. ${count(state.unpublished)} waiting.` : `${count(state.unpublished)} not yet live`}
        </p>
        {!busy && state.unpublished > 0 && <>
          <button type="button" className="text-link tap" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? 'Hide list' : 'Show list'}</button>
          <button type="button" className="button ml-auto !min-h-11" onClick={publish}>{failed ? 'Try again' : 'Publish'}</button>
        </>}
      </div>
      {problem && <p role="alert" className="mx-auto max-w-5xl font-medium text-brick">{problem}</p>}
      {open && !busy && <ul className="mx-auto max-h-60 max-w-5xl overflow-y-auto pb-2">
        {state.changes.map((row) => <li key={row.id} className="border-t border-outline/30 py-1.5">{describe(row)} <span className="text-stone">{when(row.created_at)}</span></li>)}
      </ul>}
    </section>
  )
}
