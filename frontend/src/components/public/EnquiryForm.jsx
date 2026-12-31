import { useEffect, useId, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { useLanguage } from '../../hooks/useLanguage.js'
import { enquiriesConnected, sendEnquiry, wakeServer } from '../../services/enquiries.js'
import { enquiryTypes, validateEnquiry } from '../../utils/enquiry.js'
import { enquiryMessage } from '../../utils/whatsapp.js'
import SpamCheck, { spamCheckOn } from './SpamCheck.jsx'
import WhatsAppButton from '../shared/WhatsAppButton.jsx'

const blank = { type: 'general', name: '', phone: '', email: '', city: '', message: '', consent: false }

function Field({ name, label, error, hint, as: Tag = 'input', children, ...rest }) {
  const { t } = useLanguage()
  const id = useId()
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block font-medium">{label}</label>
      <Tag id={id} name={name} className="field" aria-invalid={error ? 'true' : undefined} aria-describedby={error ? `${id}-error` : undefined} {...rest}>{children}</Tag>
      {error && <p id={`${id}-error`} className="mt-1.5 font-medium text-brick">{t(`error.${error}`)}</p>}
    </div>
  )
}

export default function EnquiryForm({ type: startType, product, service }) {
  const { lang, t, p, to } = useLanguage()
  const [params] = useSearchParams()
  const [values, setValues] = useState({ ...blank, type: startType ?? 'general' })
  const [errors, setErrors] = useState({})
  const [state, setState] = useState('editing') // editing, sending, slow, sent, failed, preview
  const [reference, setReference] = useState('')
  const form = useRef(null)
  const status = useRef(null)
  const awake = useRef(false)
  const trap = useRef(null)
  const [token, setToken] = useState('')
  const [touched, setTouched] = useState(false)
  const about = product ?? service
  const sending = state === 'sending' || state === 'slow'

  // A link such as /contact?type=training opens the form with that choice made.
  // Read after loading, because the ready-made page is the same for every link.
  useEffect(() => {
    const asked = params.get('type')
    if (enquiryTypes.includes(asked)) setValues((v) => ({ ...v, type: asked }))
  }, [params])

  const change = (e) => {
    const { name, value, checked, type } = e.target
    setValues((v) => ({ ...v, [name]: type === 'checkbox' ? checked : value }))
    if (errors[name]) setErrors(({ [name]: _, ...rest }) => rest)
  }
  const wake = () => { setTouched(true); if (!awake.current) { awake.current = true; wakeServer() } }

  async function submit(e) {
    e.preventDefault()
    if (sending) return
    const found = validateEnquiry(values)
    setErrors(found)
    if (Object.keys(found).length) {
      form.current.elements[Object.keys(found)[0]]?.focus()
      return
    }
    if (!enquiriesConnected) { setState('preview'); return }
    setState('sending')
    const slow = setTimeout(() => setState('slow'), 5000)
    try {
      setReference(await sendEnquiry(values, lang, {
        product_slug: product?.slug, service_slug: service?.slug, turnstile_token: token, website: trap.current?.value,
      }))
      setState('sent')
    } catch (error) {
      const wrong = error.fields ?? {}
      setErrors(wrong)
      setState(Object.keys(wrong).length ? 'editing' : error.busy ? 'busy' : 'failed')
      form.current.elements[Object.keys(wrong)[0]]?.focus()
    } finally {
      clearTimeout(slow)
    }
  }
  useEffect(() => { if (['sent', 'failed', 'busy', 'preview'].includes(state)) status.current?.focus() }, [state])

  if (state === 'sent') {
    return (
      <div ref={status} tabIndex={-1} className="outline-none">
        <p className="item-title">{t('form.sent')}</p>
        <p className="mt-2">{t('form.reference', { reference })}</p>
        <button type="button" className="text-link tap mt-4" onClick={() => { setValues({ ...blank, type: startType ?? 'general' }); setState('editing') }}>{t('form.another')}</button>
      </div>
    )
  }

  const field = (name) => ({ name, label: t(`form.${name}`), value: values[name], onChange: change, error: errors[name] })
  return (
    <form ref={form} noValidate onSubmit={submit} onFocus={wake} className="grid gap-5 text-charcoal">
      {about && <p className="font-medium">{p(about.name)}</p>}
      <Field as="select" {...field('type')}>
        {enquiryTypes.map((x) => <option key={x} value={x}>{t(`enquiry.${x}`)}</option>)}
      </Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field {...field('name')} autoComplete="name" />
        <Field {...field('phone')} type="tel" inputMode="tel" autoComplete="tel" />
        <Field {...field('email')} type="email" autoComplete="email" />
        <Field {...field('city')} autoComplete="address-level2" />
      </div>
      <Field as="textarea" rows={4} {...field('message')} />
      <div>
        <label className="flex items-start gap-3">
          <input type="checkbox" name="consent" checked={values.consent} onChange={change} aria-invalid={errors.consent ? 'true' : undefined}
            aria-describedby={errors.consent ? 'consent-error' : undefined} className="mt-1 size-5 shrink-0 accent-peacock" />
          <span>{t('form.consent')}</span>
        </label>
        <Link className="text-link tap pl-8" to={to('/privacy')}>{t('form.privacy')}</Link>
        {errors.consent && <p id="consent-error" className="font-medium text-brick">{t('error.consent')}</p>}
      </div>
      {/* People never see this. Robots fill it in, and the server then ignores them. */}
      <div hidden><input ref={trap} name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" /></div>
      {spamCheckOn && touched && <SpamCheck lang={lang} onToken={setToken} attempt={state} />}
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <button type="submit" className="button" disabled={sending || (spamCheckOn && touched && !token)}>{sending ? t('form.sending') : state === 'failed' ? t('form.retry') : t('form.send')}</button>
        <p role="status">{state === 'slow' && t('form.slow')}{Object.keys(errors).length > 0 && t('form.fix')}</p>
      </div>
      {['failed', 'busy', 'preview'].includes(state) && (
        <div ref={status} tabIndex={-1} className="border-t border-outline/50 pt-5 outline-none">
          <p className="mb-4 font-medium">{t(`form.${state}`)}</p>
          <WhatsAppButton label={t('form.viaWhatsapp')} message={enquiryMessage({ t, values })} />
        </div>
      )}
    </form>
  )
}
