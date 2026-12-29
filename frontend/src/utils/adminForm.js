// Turns saved values into form values and back.
import { statusNames } from '../config/admin.js'

const messages = {
  required: 'This is needed.', string_too_short: 'This is needed.', string_too_long: 'This is too long.', taken: 'This is already used by another one.',
  string_pattern_mismatch: 'This is not in the right form.', invalid_phone: 'Enter a 10-digit mobile number.', invalid_address: 'Start the link with https://',
  needs_option: 'Add at least one option that is shown before making this active.', needs_photo: 'Add at least one photo before making this active.',
  needed_before_active: 'Fill this in before making it active.', needed_before_published: 'Fill this in before publishing.',
  must_be_above_price: 'The old price must be higher than the price.', below_minimum: 'This must not be below the smallest order.',
  wrong_folder: 'Please choose the photo again.', not_uploaded: 'The photo did not arrive. Please choose it again.', not_allowed: 'This is not allowed.',
  choose_another_first: 'Choose another main photo first.', value_error: 'This is not in the right form.', too_short: 'Add at least one more.',
}
export const explain = (code) => messages[code]
  ?? (/^(decimal|int|float|greater|less|date)/.test(code) ? (code.startsWith('date') ? 'Choose a date.' : 'Enter a suitable number.') : 'Please check this.')

export const blankOf = (field) => {
  if (field.start !== undefined) return field.start
  if (field.type === 'words' || field.type === 'longwords') return { en: '', mr: '' }
  if (field.type === 'group') return blankForm(field.fields)
  if (field.type === 'list') return Array.from({ length: field.min ?? 0 }, () => blankOf(field.of))
  if (field.type === 'check') return false
  if (field.type === 'photo') return null
  return ''
}
export const blankForm = (fields) => Object.fromEntries(fields.map((f) => [f.name, blankOf(f)]))

const load = (field, value) => {
  if (value == null) return field.type === 'check' ? false : blankOf({ ...field, start: undefined })
  if (field.type === 'words' || field.type === 'longwords') return { en: value.en ?? '', mr: value.mr ?? '' }
  if (field.type === 'group') return toForm(field.fields, value)
  if (field.type === 'list') return value.map((x) => load(field.of, x))
  if (field.type === 'photo') return { ...value, alt_text: { en: value.alt_text.en ?? '', mr: value.alt_text.mr ?? '' } }
  if (field.type === 'number') return String(value).replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '')
  return value
}
export const toForm = (fields, saved) => Object.fromEntries(fields.map((f) => [f.name, load(f, saved[f.name])]))

const wordsOut = ({ en, mr }) => (en.trim() || mr.trim() ? { en: en.trim(), ...(mr.trim() && { mr: mr.trim() }) } : null)
const save = (field, value) => {
  if (field.type === 'words' || field.type === 'longwords') return wordsOut(value)
  if (field.type === 'group') return toApi(field.fields, value)
  if (field.type === 'list') return value.map((x) => save(field.of, x)).filter((x) => x !== null)
  if (field.type === 'photo') return value && { ...value, alt_text: wordsOut(value.alt_text) }
  if (typeof value === 'string') return value.trim() || null
  return value
}
export const toApi = (fields, values) => Object.fromEntries(fields.map((f) => [f.name, save(f, values[f.name])]))

/** Only what was changed, so two people editing different parts do not undo each other. */
export function changes(fields, before, now) {
  const [old, next] = [toApi(fields, before), toApi(fields, now)]
  return Object.fromEntries(Object.entries(next).filter(([name, value]) => JSON.stringify(value) !== JSON.stringify(old[name])))
}

export const suggestSlug = (text) => text.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 100).replace(/-$/, '')
export const missingMarathi = (value) => Boolean(value?.en?.trim() && !value?.mr?.trim())
export const nameOf = (value) => (typeof value === 'string' ? value : value?.en ?? '')
export const statusName = (item) => (item.status ? statusNames[item.status] : item.is_active === false ? 'Hidden' : 'Shown')

const day = new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })
export const when = (time) => day.format(new Date(time))
const thing = { product: 'a product', variant: 'a price or option', product_image: 'a product photo', category: 'a category', service: 'a service', branch: 'a branch', testimonial: 'customer words', faq: 'a question', post: 'a guide', blog_post: 'a guide', gallery_image: 'a gallery photo', gallery_category: 'a gallery group', page_section: 'page text', setting: 'a setting', admin: 'a person', enquiry: 'an enquiry' }
const did = { create: 'added', update: 'changed', delete: 'deleted', archive: 'archived', note: 'wrote a note on', erase: 'erased', export: 'downloaded' }
export const describe = (row) => `${row.admin.display_name} ${did[row.action] ?? row.action} ${row.action === 'export' ? 'the enquiry list' : thing[row.entity] ?? row.entity.replaceAll('_', ' ')}`
