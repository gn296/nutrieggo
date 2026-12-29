// Facts for search engines, in the schema.org form. Only what the page itself shows: no ratings, no old prices.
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
    '@type': 'Product', name: pick(product.name, lang), description: pick(product.description ?? product.short_description ?? product.name, lang),
    image: product.images.map((x) => absolute(photoUrl(x, 1200))), offers,
  })]
}

export function businessFacts(settings, pathname) {
  const lang = languageOf(pathname)
  return [block({
    '@type': 'LocalBusiness', '@id': `${site}/#business`, name: translate(lang)('brand'), legalName: settings.legal_name, url: site, image: `${site}/images/share.jpg`,
    telephone: settings.phones[0].replaceAll(' ', ''), address: pick(settings.address, lang),
    ...(settings.map && { geo: { '@type': 'GeoCoordinates', latitude: settings.map.lat, longitude: settings.map.lng } }),
    ...(settings.social.length && { sameAs: settings.social.map(([, link]) => link) }),
  })]
}
