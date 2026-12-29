export const languages = [
  { code: 'en', label: 'English', prefix: '' },
  { code: 'mr', label: 'मराठी', prefix: '/mr' },
]
export const defaultLanguage = 'en'

export function languageOf(pathname) {
  const match = languages.find((l) => l.prefix && (pathname === l.prefix || pathname.startsWith(`${l.prefix}/`)))
  return match ? match.code : defaultLanguage
}

/** Turns a plain path such as "/about" into the address for one language. */
export function localPath(path, code) {
  const { prefix } = languages.find((l) => l.code === code)
  if (!prefix) return path
  return path === '/' ? prefix : `${prefix}${path}`
}

/** Removes the language prefix, giving the plain path. */
export function plainPath(pathname) {
  const { prefix } = languages.find((l) => l.code === languageOf(pathname))
  const path = (prefix ? pathname.slice(prefix.length) : pathname).replace(/\/+$/, '')
  return path || '/'
}

/** Picks one language from a value stored as { en, mr }. Falls back to English. */
export function pick(value, code) {
  if (value == null || typeof value === 'string') return value ?? ''
  return value[code] || value[defaultLanguage] || ''
}
