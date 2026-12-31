// Facts for search engines, in the schema.org form. Only what the page itself shows: no ratings, no old prices.
import logo from '../assets/images/logo.webp'
import { translate } from '../hooks/useLanguage.js'
import { photoUrl } from '../components/shared/ResponsiveImage.jsx'
import { languageOf, localPath, pick } from '../config/languages.js'
import { site } from './meta.js'

const stock = { in_stock: 'InStock', limited: 'LimitedAvailability', out_of_stock: 'OutOfStock' }
const absolute = (path) => (path.startsWith('http') ? path : site + path)
const block = (data) => ({ 'script:ld+json': { '@context': 'https://schema.org', ...data } })

export function productFacts(product, pathname) {
  const lang = languageOf(pathname)
  const url = site + localPath(`/products/${product.slug}`, lang)
  const offers = product.variants.filter((v) => v.price != null).map((v) => ({
    '@type': 'Offer', name: pick(v.label, lang), price: Number(v.price).toFixed(2), priceCurrency: 'INR', url,
    ...(stock[v.availability] && { availability: `https://schema.org/${stock[v.availability]}` }),
  }))
  if (!offers.length) return [] // "Ask for price" cannot be shown as a price
  return [block({
    '@type': 'Product', brand: { '@type': 'Brand', name: translate(lang)('brand') }, name: pick(product.name, lang), description: pick(product.description ?? product.short_description ?? product.name, lang),
    image: product.images.map((x) => absolute(photoUrl(x, 1200))), offers,
  })]
}

/** The address in parts. The village comes first and the PIN code last, as the farm writes it. */
function postalAddress(address, lang) {
  const text = pick(address, lang)
  const pin = text.match(/\b\d{6}\b/)?.[0]
  return { '@type': 'PostalAddress', streetAddress: text.replace(/\s*\b\d{6}\b/, ''), addressLocality: text.split(',')[0].trim(), ...(pin && { postalCode: pin }), addressCountry: 'IN' }
}

/** Where a page sits: home, then each [name, path]. */
export function pathFacts(steps, pathname) {
  const lang = languageOf(pathname)
  const all = [[translate(lang)('nav.home'), '/'], ...steps]
  return [block({
    '@type': 'BreadcrumbList',
    itemListElement: all.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name: pick(name, lang), item: site + localPath(path, lang) })),
  })]
}

export function faqFacts(faqs, pathname) {
  const lang = languageOf(pathname)
  return faqs.length ? [block({
    '@type': 'FAQPage', inLanguage: lang,
    mainEntity: faqs.map((f) => ({ '@type': 'Question', name: pick(f.question, lang), acceptedAnswer: { '@type': 'Answer', text: pick(f.answer, lang) } })),
  })] : []
}

export function guideFacts(post, pathname) {
  const lang = languageOf(pathname)
  const farm = { '@type': 'Organization', name: translate(lang)('brand'), url: site }
  return [block({
    '@type': 'Article', headline: pick(post.title, lang), inLanguage: lang, author: farm, publisher: farm, mainEntityOfPage: site + localPath(`/training/${post.slug}`, lang),
    ...(post.excerpt && { description: pick(post.excerpt, lang) }), ...(post.cover && { image: absolute(photoUrl(post.cover, 1200)) }),
    ...(post.published_at && { datePublished: post.published_at }),
  })]
}

export function siteFacts(pathname) {
  const lang = languageOf(pathname)
  return [block({ '@type': 'WebSite', '@id': `${site}/#website`, name: translate(lang)('brand'), url: site, inLanguage: ['en', 'mr'], publisher: { '@id': `${site}/#business` } })]
}

export function businessFacts(settings, pathname) {
  const lang = languageOf(pathname)
  return [block({
    '@type': 'LocalBusiness', '@id': `${site}/#business`, name: translate(lang)('brand'), legalName: settings.legal_name, url: site, image: `${site}/images/share.jpg`, logo: absolute(logo),
    telephone: settings.phones[0].replaceAll(' ', ''), ...(settings.email && { email: settings.email }), address: postalAddress(settings.address, lang),
    ...(settings.map && { geo: { '@type': 'GeoCoordinates', latitude: settings.map.lat, longitude: settings.map.lng } }),
    ...(settings.social.length && { sameAs: settings.social.map(([, link]) => link) }),
  })]
}
