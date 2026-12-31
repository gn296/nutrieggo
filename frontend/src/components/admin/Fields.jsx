import { useId, useRef, useState } from 'react'
import { useAsk } from '../../context/AdminContext.jsx'
import { uploadPhoto } from '../../services/admin.js'
import { blankOf, explain, missingMarathi } from '../../utils/adminForm.js'
import RichText from '../shared/RichText.jsx'
import { photoUrl } from '../shared/ResponsiveImage.jsx'

const Problem = ({ id, code }) => (code ? <p id={id} className="mt-1 font-medium text-brick">{explain(code)}</p> : null)

function Box({ field, label, value, onChange, error, lang, multiline }) {
  const id = useId()
  const shared = {
    id, lang, value, className: 'field', onChange: (e) => onChange(e.target.value),
    'aria-invalid': error ? true : undefined, 'aria-describedby': [error && `${id}-error`, field.hint && `${id}-hint`].filter(Boolean).join(' ') || undefined,
  }
  return (
    <div>
      <label htmlFor={id} className="mb-1 block font-medium">{label}</label>
      {multiline ? <textarea rows={field.rows ?? 4} {...shared} />
        : <input type={field.type === 'date' ? 'date' : 'text'} inputMode={field.type === 'number' ? 'decimal' : undefined} autoComplete="off" {...shared} />}
      {field.hint && <p id={`${id}-hint`} className="mt-1 text-sm text-stone">{field.hint}</p>}
      <Problem id={`${id}-error`} code={error} />
    </div>
  )
}

/** English and Marathi next to each other. A missing Marathi text is marked, not refused. */
function Bilingual({ field, value, onChange, errors, path }) {
  const [look, setLook] = useState(false)
  const multiline = field.type === 'longwords'
  return (
    <fieldset>
      <legend className="mb-2 font-bold">{field.label}</legend>
      <div className="grid gap-4 lg:grid-cols-2">
        <Box field={field} label="English" lang="en" multiline={multiline} value={value.en} onChange={(en) => onChange({ ...value, en })} error={errors[`${path}.en`] ?? errors[path]} />
        <Box field={{ ...field, hint: undefined }} label={missingMarathi(value) ? 'Marathi (missing)' : 'Marathi'} lang="mr" multiline={multiline} value={value.mr} onChange={(mr) => onChange({ ...value, mr })} error={errors[`${path}.mr`]} />
      </div>
      {field.rich && <button type="button" className="text-link tap" aria-expanded={look} onClick={() => setLook(!look)}>{look ? 'Close the preview' : 'Show how it will look'}</button>}
      {look && <div className="grid gap-4 lg:grid-cols-2">{['en', 'mr'].map((l) => <div key={l} lang={l} className="prose bg-shell p-5"><RichText text={value[l]} /></div>)}</div>}
    </fieldset>
  )
}

function Choice({ field, value, onChange, error, options }) {
  const id = useId()
  const choices = typeof field.options === 'string' ? options?.[field.options] ?? {} : field.options
  return (
    <div>
      <label htmlFor={id} className="mb-1 block font-bold">{field.label}</label>
      <select id={id} className="field" value={value} onChange={(e) => onChange(e.target.value)} aria-invalid={error ? true : undefined} aria-describedby={error ? `${id}-error` : undefined}>
        {(!field.required || !value) && !field.onlyEdit && <option value="">Choose</option>}
        {Object.entries(choices).map(([key, name]) => <option key={key} value={key}>{name}</option>)}
      </select>
      {field.hint && <p className="mt-1 text-sm text-stone">{field.hint}</p>}
      <Problem id={`${id}-error`} code={error} />
    </div>
  )
}

/** A button that chooses photos, sends them, and hands over the result. */
export function UploadButton({ kind, onDone, label, many = false }) {
  const input = useRef(null)
  const [state, setState] = useState({})
  async function send(files) {
    const problems = []
    for (const [i, file] of [...files].entries()) {
      setState({ busy: files.length > 1 ? `Sending ${i + 1} of ${files.length}` : 'Sending the photo' })
      try { await onDone(await uploadPhoto(file, kind), file) } catch (e) { problems.push(files.length > 1 ? `${file.name}: ${e.message}` : e.message) }
    }
    input.current.value = ''
    setState({ problems })
  }
  return (
    <div>
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp,image/avif,image/heic" multiple={many} className="sr-only" tabIndex={-1} aria-label={label} onChange={(e) => e.target.files.length && send(e.target.files)} />
      <button type="button" className="button-quiet" disabled={Boolean(state.busy)} onClick={() => input.current.click()}>{state.busy ?? label}</button>
      <div role="status">{state.problems?.map((x) => <p key={x} className="mt-1 font-medium text-brick">{x}</p>)}</div>
    </div>
  )
}

export const Thumb = ({ image, className = 'size-20' }) => <img src={photoUrl(image, 400)} alt="" className={`shrink-0 bg-mist object-cover ${className}`} />

function PhotoField({ field, value, onChange, errors, path }) {
  return (
    <fieldset>
      <legend className="mb-2 font-bold">{field.label}</legend>
      <div className="flex flex-wrap items-center gap-4">
        {value && <Thumb image={value} className="h-24 w-32" />}
        <UploadButton kind="content" label={value ? 'Replace the photo' : 'Choose a photo'}
          onDone={(sent) => onChange({ ...sent, alt_text: { en: '', mr: '' }, is_stand_in: false })} />
        {value && !field.required && <button type="button" className="text-link tap" onClick={() => onChange(null)}>Remove</button>}
      </div>
      <Problem code={errors[path] ?? errors[`${path}.public_id`]} />
      {value && <div className="mt-4 grid gap-4">
        <Bilingual field={{ type: 'words', label: 'Description for people who cannot see the photo' }} value={value.alt_text} onChange={(alt_text) => onChange({ ...value, alt_text })} errors={errors} path={`${path}.alt_text`} />
        <Tick field={{ label: 'Temporary photo, not from this farm' }} value={value.is_stand_in} onChange={(is_stand_in) => onChange({ ...value, is_stand_in })} />
      </div>}
    </fieldset>
  )
}

function Tick({ field, value, onChange, error }) {
  return (
    <div>
      <label className="tap gap-3 font-medium"><input type="checkbox" className="size-5 shrink-0 accent-peacock" checked={value} onChange={(e) => onChange(e.target.checked)} />{field.label}</label>
      {field.hint && <p className="text-sm text-stone">{field.hint}</p>}
      <Problem code={error} />
    </div>
  )
}

function List({ field, value, onChange, errors, path, ...rest }) {
  const ask = useAsk()
  const move = (i, by) => { const next = [...value]; next.splice(i + by, 0, ...next.splice(i, 1)); onChange(next) }
  const remove = async (i) => { if (await ask({ title: 'Remove this entry?', action: 'Remove' })) onChange(value.filter((_, n) => n !== i)) }
  return (
    <fieldset>
      <legend className="mb-2 font-bold">{field.label}</legend>
      <Problem code={errors[path]} />
      <ol className="grid gap-4">
        {value.map((item, i) => (
          <li key={i} className="border-l-2 border-outline/50 pl-4">
            <Field field={{ label: `${i + 1}`, ...field.of }} value={item} onChange={(x) => onChange(value.map((old, n) => (n === i ? x : old)))} errors={errors} path={`${path}.${i}`} {...rest} />
            <div className="flex flex-wrap gap-x-5">
              {i > 0 && <button type="button" className="text-link tap" onClick={() => move(i, -1)}>Move up</button>}
              {i < value.length - 1 && <button type="button" className="text-link tap" onClick={() => move(i, 1)}>Move down</button>}
              {value.length > (field.min ?? 0) && <button type="button" className="text-link tap" onClick={() => remove(i)}>Remove</button>}
            </div>
          </li>
        ))}
      </ol>
      {value.length < (field.max ?? 30) && <button type="button" className="button-quiet mt-3" onClick={() => onChange([...value, blankOf(field.of)])}>{field.add}</button>}
    </fieldset>
  )
}

export function Fields({ fields, value, onChange, errors, path, ...rest }) {
  return (
    <div className="grid gap-6">
      {fields.map((f) => (
        <Field key={f.name} field={f} value={value[f.name]} onChange={(x) => onChange({ ...value, [f.name]: x }, f.name)} errors={errors} path={path ? `${path}.${f.name}` : f.name} {...rest} />
      ))}
    </div>
  )
}

export default function Field({ field, value, onChange, errors, path, options }) {
  const all = { field, value, onChange, errors, path, options, error: errors[path] }
  if (field.type === 'words' || field.type === 'longwords') return <Bilingual {...all} />
  if (field.type === 'select') return <Choice {...all} />
  if (field.type === 'check') return <Tick {...all} />
  if (field.type === 'photo') return <PhotoField {...all} />
  if (field.type === 'list') return <List {...all} />
  if (field.type === 'group') return <Fields fields={field.fields} value={value} onChange={onChange} errors={errors} path={path} options={options} />
  return <Box {...all} label={field.label} />
}
