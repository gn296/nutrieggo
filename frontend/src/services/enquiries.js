import { cleanPhone } from '../utils/enquiry.js'
import { apiBase as base } from './apiBase.js'

export const enquiriesConnected = Boolean(base)

// Axios is loaded only when someone uses the form, so other pages stay light.
const client = async () => (await import('axios')).default.create({ baseURL: base, timeout: 90_000 })

export const wakeServer = async () => {
  if (base) (await client()).get('/health/live').catch(() => {})
}

const known = ['name', 'phone', 'email', 'message', 'consent']

/** Sends the enquiry. On refusal the error says which fields are wrong, or that the visitor must wait. */
export async function sendEnquiry(values, language, about = {}) {
  const reply = await (await client()).post('/api/v1/enquiries', {
    ...values,
    name: values.name.trim(),
    message: values.message.trim(),
    phone: cleanPhone(values.phone),
    email: values.email.trim() || null,
    city: values.city.trim() || null,
    language,
    ...Object.fromEntries(Object.entries(about).filter(([, value]) => value)),
  }).catch((error) => {
    const wrong = Object.keys(error.response?.data?.error?.fields ?? {}).filter((name) => known.includes(name))
    throw Object.assign(new Error('not sent'), {
      fields: Object.fromEntries(wrong.map((name) => [name, name])), busy: error.response?.status === 429,
    })
  })
  return reply.data.reference
}
