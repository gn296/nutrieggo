import { languageOf, languages, localPath, pick, plainPath } from '../config/languages.js'
import { photoUrl } from '../components/shared/ResponsiveImage.jsx'
import { translate } from '../hooks/useLanguage.js'

export const site = import.meta.env.VITE_SITE_URL || 'https://nutrieggo.com'

/** One search text in every language, with its blanks filled in. */
export const inEachLanguage = (key, values) => Object.fromEntries(languages.map(({ code }) => [code, translate(code)(key, values(code))]))

/** Title, description, language links and sharing picture for one page. */
export function pageMeta({ location, title, description, image, extra = [] }) {
  const lang = languageOf(location.pathname)
  const t = translate(lang)
  const path = plainPath(location.pathname)
  const text = (v) => (typeof v === 'string' ? t(v) : pick(v, lang))
  const fullTitle = path === '/' ? text(title) : `${text(title)} | ${t('brand')}`
  // Stand-in photos are not used in shared links. Real ones come from Cloudinary, in a form every app can read.
  const picture = image && !image.public_id.startsWith('stand-in/') ? photoUrl(image, 1200) : null
  const url = (code) => site + localPath(path, code)
  return [
    { title: fullTitle },
    { name: 'description', content: text(description) },
    { property: 'og:title', content: fullTitle },
    { property: 'og:description', content: text(description) },
    { property: 'og:type', content: 'website' },
    { property: 'og:url', content: url(lang) },
    { property: 'og:site_name', content: t('brand') },
    { property: 'og:locale', content: `${lang}_IN` },
    ...languages.filter((l) => l.code !== lang).map((l) => ({ property: 'og:locale:alternate', content: `${l.code}_IN` })),
    { property: 'og:image', content: picture ?? `${site}/images/share.jpg` },
    ...(picture ? [] : [{ property: 'og:image:width', content: '1200' }, { property: 'og:image:height', content: '630' }]),
    { name: 'twitter:card', content: 'summary_large_image' },
    { tagName: 'link', rel: 'canonical', href: url(lang) },
    ...languages.map((l) => ({ tagName: 'link', rel: 'alternate', hrefLang: l.code, href: url(l.code) })),
    { tagName: 'link', rel: 'alternate', hrefLang: 'x-default', href: url('en') },
    // Preview builds must stay out of search engines.
    ...(import.meta.env.VITE_ALLOW_INDEXING === 'true' ? [{ name: 'robots', content: 'max-image-preview:large' }] : [{ name: 'robots', content: 'noindex' }]),
    ...extra,
  ]
}
