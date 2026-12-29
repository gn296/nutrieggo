import { useMemo } from 'react'
import { useLocation } from 'react-router'
import { languageOf, localPath, pick } from '../config/languages.js'
import { fill } from '../utils/format.js'
import en from '../locales/en.json'
import mr from '../locales/mr.json'

const texts = { en, mr }
export const translate = (lang) => (key, values) => fill(texts[lang][key] ?? en[key] ?? key, { brand: texts[lang].brand, ...values })

/** Everything a component needs to speak the visitor's language. */
export function useLanguage() {
  const { pathname } = useLocation()
  const lang = languageOf(pathname)
  return useMemo(() => ({
    lang,
    t: translate(lang),
    p: (value) => pick(value, lang),
    to: (path) => localPath(path, lang),
  }), [lang])
}
