export const enquiryTypes = ['general', 'product', 'bulk_order', 'chicks', 'service', 'training', 'partnership']

/** Returns the ten digits of an Indian mobile number, or null. */
export function cleanPhone(value) {
  const digits = value.replace(/[\s()-]/g, '').replace(/^(\+91|0091|91(?=\d{10}$)|0)/, '')
  return /^[6-9]\d{9}$/.test(digits) ? digits : null
}

export function validateEnquiry(v) {
  const errors = {}
  const name = v.name.trim()
  const message = v.message.trim()
  if (name.length < 2 || name.length > 100) errors.name = 'name'
  if (!cleanPhone(v.phone)) errors.phone = 'phone'
  if (v.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email.trim())) errors.email = 'email'
  if (message.length < 5 || message.length > 2000) errors.message = 'message'
  if (!v.consent) errors.consent = 'consent'
  return errors
}
