import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { useUnsaved } from '../../hooks/useUnsaved.js'
import { blankForm, changes, suggestSlug, toApi, toForm } from '../../utils/adminForm.js'
import { Fields } from './Fields.jsx'

/**
 * One form for one saved thing. `saved` is null for something new.
 * onSave gets only the changed values, and returns the saved version.
 */
export default function RecordForm({ fields: allFields, saved, onSave, onReload, options, check, readOnly = false, action = 'Save', children }) {
  const fields = useMemo(() => allFields.filter((f) => saved || !f.onlyEdit), [allFields, saved])
  const start = useMemo(() => (saved ? toForm(fields, saved) : blankForm(fields)), [fields, saved])
  const [values, setValues] = useState(start)
  const [errors, setErrors] = useState({})
  const [state, setState] = useState({})
  const slugTouched = useRef(Boolean(saved))
  const summary = useRef(null)
  const form = useRef(null)
  const id = useId()
  const shown = useRef({ start, version: saved?.updated_at })
  const replace = useRef(false) // true while the form should take over the saved version as it is
  useEffect(() => {
    const before = shown.current
    if (before.start === start) return
    shown.current = { start, version: saved?.updated_at }
    if (replace.current && before.version !== saved?.updated_at) {
      replace.current = false
      setValues(start)
      setErrors({})
      return
    }
    // Something else on the screen was refreshed, such as the photos. Typing that is not saved yet stays.
    setValues((now) => ({ ...start, ...Object.fromEntries(Object.keys(changes(fields, before.start, now)).map((name) => [name, now[name]])) }))
  }, [start, fields, saved])
  const changed = useMemo(() => changes(fields, start, values), [fields, start, values])
  const dirty = Object.keys(changed).length > 0
  useUnsaved(dirty && !state.saving)

  function change(next, name) {
    const field = fields.find((f) => f.name === name)
    if (field?.type === 'slug') slugTouched.current = true
    const slug = fields.find((f) => f.type === 'slug')
    if (slug && !slugTouched.current && name === slug.from) next = { ...next, slug: suggestSlug(next[name].en) }
    setErrors((old) => Object.fromEntries(Object.entries(old).filter(([key]) => key !== name && !key.startsWith(`${name}.`))))
    setState({})
    setValues(next)
  }
  async function submit(e) {
    e.preventDefault()
    if (state.saving) return
    if (check && !(await check(changed, values))) return
    setState({ saving: true })
    try {
      // For something new, empty boxes are left out, so that the API can say which ones are needed.
      const body = saved ? changed : Object.fromEntries(Object.entries(toApi(fields, values)).filter(([, v]) => v !== null))
      replace.current = true
      await onSave(body)
      setErrors({})
      setState({ done: true })
    } catch (error) {
      replace.current = false
      setErrors(error.fields ?? {})
      setState({ error })
      requestAnimationFrame(() => (form.current?.querySelector('[aria-invalid=true]') ?? summary.current)?.focus())
    }
  }
  const outdated = state.error?.code === 'conflict' && !Object.keys(errors).length && saved
  return (
    <form ref={form} id={id} noValidate onSubmit={submit}>
      <fieldset disabled={readOnly || state.saving} className="min-w-0">
        <Fields fields={fields} value={values} onChange={change} errors={errors} options={options} />
      </fieldset>
      {state.error && <div ref={summary} role="alert" tabIndex={-1} className="mt-6 border-l-4 border-brick bg-white py-2 pl-4 outline-none">
        <p className="font-medium">{Object.keys(errors).length && state.error.code === 'conflict' ? 'Please check the marked boxes.' : state.error.message}</p>
        {outdated && onReload && <button type="button" className="text-link tap" onClick={() => { setState({}); replace.current = true; onReload() }}>Load their version (your typing here is lost)</button>}
      </div>}
      {!readOnly && <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2">
        <button type="submit" className="button" disabled={state.saving || (saved && !dirty)}>{state.saving ? 'Saving' : action}</button>
        {children}
        <p role="status" className="text-stone">{dirty ? 'Not saved yet' : state.done ? 'Saved' : ''}</p>
      </div>}
    </form>
  )
}
