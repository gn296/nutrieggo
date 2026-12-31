// Checks the finished files themselves: what search engines read, and what must never be there.
import { readdirSync, readFileSync } from 'node:fs'
import { expect, test } from '@playwright/test'

const out = 'build/client'
const files = readdirSync(out, { recursive: true }).map((f) => String(f).replaceAll('\\', '/'))
const pages = files.filter((f) => f.endsWith('.html') && !/^(admin|__spa|404|mr\/404)/.test(f)).map((f) => [f, readFileSync(`${out}/${f}`, 'utf8')])
const find = (html, pattern) => html.match(pattern)?.[1]
const facts = (html) => [...html.matchAll(/<script type="application\/ld\+json"[^>]*>(.*?)<\/script>/gs)].map((m) => JSON.parse(m[1]))

test('each page has its own title and description, one main heading and language links', () => {
  expect(pages.length).toBeGreaterThan(40)
  const seen = { title: new Map(), description: new Map() }
  for (const [file, html] of pages) {
    const said = { title: find(html, /<title>(.*?)<\/title>/), description: find(html, /<meta name="description" content="(.*?)"/) }
    for (const [name, text] of Object.entries(said)) {
      expect(text?.length, `${name} of ${file}`).toBeGreaterThan(5)
      expect(seen[name].get(text), `${name} of ${file} is used twice`).toBeUndefined()
      seen[name].set(text, file)
    }
    expect(html.match(/<h1[ >]/g), file).toHaveLength(1)
    expect(html.match(/rel="canonical"/g), file).toHaveLength(1)
    for (const lang of ['en', 'mr']) expect(html, file).toMatch(new RegExp(`rel="alternate" hrefLang="${lang}"`, 'i'))
    expect(find(html, /property="og:image" content="(.*?)"/), file).toMatch(/^https?:/)
  }
})

test('the sitemap lists every public page and nothing else', () => {
  const listed = [...readFileSync(`${out}/sitemap.xml`, 'utf8').matchAll(/<loc>https?:\/\/[^/<]+([^<]*)<\/loc>/g)].map((m) => m[1].replace(/\/$/, '')).sort()
  expect(listed).toEqual(pages.map(([f]) => `/${f}`.replace(/(\/index)?\.html$/, '')).sort())
})

test('facts for search engines match the page', () => {
  const eggs = pages.find(([f]) => f === 'products/gavran-eggs.html')[1]
  const [product] = facts(eggs)
  expect(product['@type']).toBe('Product')
  expect(product.offers.length).toBeGreaterThan(0)
  expect(facts(eggs)[1].itemListElement).toHaveLength(4)
  for (const offer of product.offers) expect(eggs).toContain(`₹${Number(offer.price).toLocaleString('en-IN')}`)
  expect(JSON.stringify(product)).not.toMatch(/rating|review/i)
  const farm = facts(pages.find(([f]) => f === 'index.html')[1])[0]
  expect(farm['@type']).toBe('LocalBusiness')
  expect(farm.address).toMatchObject({ '@type': 'PostalAddress', addressLocality: 'Gulunche', postalCode: '412102', addressCountry: 'IN' })
  expect(facts(pages.find(([f]) => f === 'faq.html')[1])[0]['@type']).toBe('FAQPage')
  expect(facts(pages.find(([f]) => f === 'training/egg-guide.html')[1])[0]['@type']).toBe('Article')
})

test('no secret, source map or test address is in the finished files', () => {
  expect(files.filter((f) => f.endsWith('.map'))).toEqual([])
  const names = /DATABASE_URL|SERVICE_ACCOUNT|API_SECRET|BUILD_API_KEY|BREVO|TURNSTILE_SECRET|DEPLOY_HOOK|PRIVATE KEY|postgres(ql)?:\/\//
  const values = ['BUILD_API_KEY', 'CLOUDINARY_API_SECRET', 'DATABASE_URL', 'CLOUDFLARE_DEPLOY_HOOK_URL'].map((n) => process.env[n]).filter((v) => v?.length > 5)
  for (const f of files.filter((x) => /\.(html|js|css|json|data|xml|txt)$/.test(x))) {
    const text = readFileSync(`${out}/${f}`, 'utf8')
    expect(text, f).not.toMatch(names)
    for (const value of values) expect(text.includes(value), `${f} holds a secret value`).toBe(false)
  }
})
