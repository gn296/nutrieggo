import { describe, expect, test } from 'vitest'
import { languageOf, localPath, pick, plainPath } from '../src/config/languages.js'
import { translate } from '../src/hooks/useLanguage.js'
import en from '../src/locales/en.json'
import mr from '../src/locales/mr.json'
import raw from '../content/sample.json'
import { makeContent } from '../src/services/shape.js'
import { cleanPhone, validateEnquiry } from '../src/utils/enquiry.js'
import { rupees } from '../src/utils/format.js'
import { clampQuantity, filterProducts, lowestPrice } from '../src/utils/products.js'
import { orderMessage, whatsappLink } from '../src/utils/whatsapp.js'

const sample = makeContent(raw)
const eggs = sample.products.find((p) => p.slug === 'gavran-eggs')
const order = (over = {}) => ({ t: translate('en'), lang: 'en', product: eggs, variant: eggs.variants[1], quantity: 2, url: 'https://example.test/products/gavran-eggs', ...over })

describe('WhatsApp order', () => {
  test('has product, option, quantity, price and the right total', () => {
    const m = orderMessage(order())
    for (const line of ['Product: Gavran eggs', 'Option: Pack of 12', 'Quantity: 2', 'Price shown: ₹200 per pack', 'Estimated total: ₹400', 'https://example.test/products/gavran-eggs']) expect(m.split('\n')).toContain(line)
  })
  test('Marathi, symbols and new lines survive the link', () => {
    const m = orderMessage(order({ t: translate('mr'), lang: 'mr' })) + '\n& # ? % + ₹'
    const url = new URL(whatsappLink('+91 95793-82332', m))
    expect(url.pathname).toBe('/919579382332')
    expect(url.searchParams.get('text')).toBe(m)
    expect(m).toContain('उत्पादन: गावरान अंडी')
  })
  test('a missing price asks, and shows no total', () => {
    const m = orderMessage(order({ variant: { ...eggs.variants[0], price: null } }))
    expect(m).toContain('Price shown: Ask for price')
    expect(m).not.toContain('Estimated total')
  })
})

describe('products', () => {
  test('filters by category, stock and search in either language', () => {
    expect(filterProducts(sample.products, { category: 'gavran-chicks' })).toHaveLength(3)
    expect(filterProducts(sample.products, { query: 'अंडी' })).toEqual([eggs])
    expect(filterProducts(sample.products, { query: '  EGGS ' })).toEqual([eggs])
    expect(filterProducts(sample.products, { query: 'zzz' })).toEqual([])
    const gone = { ...eggs, variants: eggs.variants.map((v) => ({ ...v, availability: 'out_of_stock' })) }
    expect(filterProducts([gone], { inStock: true })).toEqual([])
  })
  test('quantity stays inside the limits', () => {
    const v = { min_quantity: 10, max_quantity: 50 }
    expect(['', 'abc', -3, 3, 20.9, 99].map((x) => clampQuantity(x, v))).toEqual([10, 10, 10, 10, 20, 50])
  })
  test('prices', () => {
    expect(lowestPrice(eggs)).toBe(100)
    expect(rupees('1299')).toBe('₹1,299')
    expect(rupees('150000')).toBe('₹1,50,000')
  })
})

describe('languages', () => {
  test('addresses convert both ways', () => {
    for (const p of ['/', '/products', '/products/gavran-eggs']) for (const l of ['en', 'mr']) {
      expect(plainPath(localPath(p, l))).toBe(p)
      expect(languageOf(localPath(p, l))).toBe(l)
    }
    expect(languageOf('/mrs')).toBe('en')
  })
  test('missing Marathi falls back to English', () => expect(pick({ en: 'Eggs' }, 'mr')).toBe('Eggs'))
  test('both label files have the same keys and gaps', () => {
    expect(Object.keys(mr).sort()).toEqual(Object.keys(en).sort())
    const gaps = (s) => (s.match(/\{\w+\}/g) ?? []).sort()
    for (const k of Object.keys(en)) expect(gaps(mr[k]), k).toEqual(gaps(en[k]))
  })
  test('all sample text has both languages', () => {
    const walk = (v, path) => {
      if (!v || typeof v !== 'object') return
      if ('en' in v) { expect(v.en, path).toBeTruthy(); expect(v.mr, path).toBeTruthy(); return }
      for (const [k, x] of Object.entries(v)) walk(x, `${path}.${k}`)
    }
    walk({ ...sample }, 'sample')
  })
})

describe('content rules', () => {
  test('nothing invented is present', () => {
    expect(sample.testimonials).toEqual([])
    for (const b of sample.branches) expect(`${b.name.en} ${b.name.mr}`).toMatch(/^Test .*चाचणी/)
    for (const p of sample.products.filter((x) => x.category.slug === 'other-farm-products')) expect(`${p.name.en} ${p.name.mr}`).toMatch(/\(test\).*\(चाचणी\)/)
    expect(sample.settings.fssai).toBeNull()
    expect(sample.products.flatMap((p) => p.variants).every((v) => v.compare_at_price === null)).toBe(true)
  })
  test('no claim on the "do not use" list appears', () => {
    expect(JSON.stringify([en, sample.products, sample.pages, sample.services, sample.faqs])).not.toMatch(/100%|disease.resistant|guarantee|immunity|faster growth|profit/i)
  })
})

describe('content from the API', () => {
  test('a product taken off the site leaves no dead link', () => {
    const { pages } = makeContent({ ...raw, products: raw.products.filter((p) => p.slug === 'gavran-eggs') })
    expect(pages.home.growth.stages.map((s) => s.href).filter((h) => h?.startsWith('/products/') && h !== '/products/gavran-eggs')).toEqual([])
  })
  test('works with only the settings that are required', () => {
    const { business, phones, whatsapp, address } = raw.settings
    const { settings, temporary } = makeContent({ ...raw, settings: { business, phones, whatsapp, address } })
    expect(settings).toMatchObject({ email: null, hours: null, social: [], fssai: null })
    expect(temporary).toBe(true)
  })
})

describe('enquiry checks', () => {
  const good = { type: 'general', name: 'Asha', phone: '9876543210', email: '', city: '', message: 'Need 10 trays', consent: true }
  test('accepts common ways of writing a mobile number', () => {
    for (const p of ['9876543210', '+91 98765 43210', '098765-43210', '919876543210', '0091 9876543210']) expect(cleanPhone(p), p).toBe('9876543210')
    for (const p of ['', '12345', '5876543210', '98765432101', 'abc']) expect(cleanPhone(p), p).toBeNull()
  })
  test('finds each problem', () => {
    expect(validateEnquiry(good)).toEqual({})
    expect(validateEnquiry({ ...good, name: ' ', phone: '1', email: 'x@', message: 'hi', consent: false }))
      .toEqual({ name: 'name', phone: 'phone', email: 'email', message: 'message', consent: 'consent' })
  })
})
