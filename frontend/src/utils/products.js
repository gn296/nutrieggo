import { pick } from '../config/languages.js'

export const canOrder = (variant) => variant.availability !== 'out_of_stock'
export const isInStock = (product) => product.variants.some((v) => ['in_stock', 'limited'].includes(v.availability))

export function lowestPrice(product) {
  const prices = product.variants.filter((v) => v.price != null).map((v) => Number(v.price))
  return prices.length ? Math.min(...prices) : null
}

export function filterProducts(products, { category, inStock, query } = {}) {
  const words = (query ?? '').trim().toLowerCase().split(/\s+/).filter(Boolean)
  return products.filter((p) => {
    if (category && p.category !== category) return false
    if (inStock && !isInStock(p)) return false
    // Search looks at every language, so either spelling works on either site.
    const text = [p.name, p.short_description, ...p.variants.map((v) => v.label)]
      .flatMap((v) => [pick(v, 'en'), pick(v, 'mr')]).join(' ').toLowerCase()
    return words.every((w) => text.includes(w))
  })
}

export function clampQuantity(value, variant) {
  const min = variant.min_quantity ?? 1
  const n = Math.floor(Number(value))
  if (!Number.isFinite(n) || n < min) return min
  return variant.max_quantity ? Math.min(n, variant.max_quantity) : n
}
