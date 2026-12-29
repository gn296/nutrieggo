import { languageOf, languages, localPath, pick, plainPath } from '../config/languages.js'
import { translate } from '../hooks/useLanguage.js'

export const site = import.meta.env.VITE_SITE_URL || 'https://sandipnaturalfarms.com'

/** Title, description, language links and sharing picture for one page. */
export function pageMeta({ location, title, description, extra = [] }) {
  const lang = languageOf(location.pathname)
  const t = translate(lang)
  const path = plainPath(location.pathname)
  const text = (v) => (typeof v === 'string' ? t(v) : pick(v, lang))
  const fullTitle = path === '/' ? text(title) : `${text(title)} | ${t('brand')}`
  const url = (code) => site + localPath(path, code)
  return [
    { title: fullTitle },
    { name: 'description', content: text(description) },
    { property: 'og:title', content: fullTitle },
    { property: 'og:description', content: text(description) },
    { property: 'og:type', content: 'website' },
    { property: 'og:url', content: url(lang) },
    { property: 'og:image', content: `${site}/images/share.jpg` },
    { tagName: 'link', rel: 'canonical', href: url(lang) },
    ...languages.map((l) => ({ tagName: 'link', rel: 'alternate', hrefLang: l.code, href: url(l.code) })),
    // Preview builds must stay out of search engines.
    ...(import.meta.env.VITE_ALLOW_INDEXING === 'true' ? [] : [{ name: 'robots', content: 'noindex' }]),
    ...extra,
  ]
}
