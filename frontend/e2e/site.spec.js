import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

const plain = ['/', '/products', '/products/category/gavran-chicks', '/products/gavran-eggs', '/services', '/training', '/training/egg-guide', '/gallery', '/about', '/contact', '/faq', '/partner', '/privacy', '/terms', '/refunds', '/credits']
const all = plain.flatMap((p) => [p, p === '/' ? '/mr' : `/mr${p}`])

for (const path of all) {
  test(`layout and accessibility ${path}`, async ({ page }) => {
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
    await page.goto(path)
    await expect(page.locator('h1')).toHaveCount(1)
    await expect(page.locator('html')).toHaveAttribute('lang', path.startsWith('/mr') ? 'mr' : 'en')
    for (const width of [360, 390, 768, 1024, 1280, 1440]) {
      await page.setViewportSize({ width, height: 800 })
      const over = await page.evaluate(() => {
        const w = document.documentElement.clientWidth
        const inScroller = (e) => { for (let p = e.parentElement; p; p = p.parentElement) if (['auto', 'scroll', 'hidden'].includes(getComputedStyle(p).overflowX)) return true; return false }
        return { page: document.documentElement.scrollWidth - w, items: [...document.querySelectorAll('main *, header *, footer *')].filter((e) => e.getClientRects().length && e.getBoundingClientRect().right > w + 1 && !inScroller(e)).slice(0, 3).map((e) => e.outerHTML.slice(0, 100)) }
      })
      expect(over, `width ${width}`).toEqual({ page: 0, items: [] })
      if (width === 360 || width === 1280) {
        const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze()
        expect(violations.map((v) => `${v.id}: ${v.nodes[0].html.slice(0, 140)}`), `width ${width}`).toEqual([])
      }
    }
    expect(errors).toEqual([])
  })
}

test('every internal link opens a page', async ({ page, request }) => {
  const links = new Set()
  for (const path of all) {
    await page.goto(path)
    for (const h of await page.locator('a[href^="/"]').evaluateAll((a) => a.map((x) => x.getAttribute('href')))) links.add(h)
  }
  const bad = []
  for (const h of links) if ((await request.get(h)).status() !== 200) bad.push(h)
  expect(links.size).toBeGreaterThan(40)
  expect(bad).toEqual([])
})

test('home to a ready order in four taps', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('link', { name: 'See products' }).click()
  await page.getByRole('heading', { name: 'Gavran eggs' }).click()
  await page.getByText('Pack of 12').first().click()
  const button = page.getByRole('main').getByRole('link', { name: 'Order on WhatsApp' }).first()
  const url = new URL(await button.getAttribute('href'))
  expect(url.host + url.pathname).toBe('wa.me/918605069128')
  const text = url.searchParams.get('text')
  expect(text).toContain('Option: Pack of 12')
  expect(text).toContain('Estimated total: ₹200')
  expect(text).toContain('/products/gavran-eggs')
})

test('a rate opens the product with that option chosen', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('link', { name: 'Pack of 30 ₹450' }).click()
  await expect(page.getByRole('radio', { name: /Pack of 30/ })).toBeChecked()
})

test('language switch stays on the page', async ({ page }) => {
  await page.goto('/products/gavran-eggs')
  await page.getByRole('link', { name: 'मराठी', exact: true }).click()
  await expect(page).toHaveURL('/mr/products/gavran-eggs')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('गावरान अंडी')
})

test('filters stay in the address', async ({ page }) => {
  await page.goto('/products?q=eggs')
  await expect(page.getByText('1 product', { exact: true })).toBeVisible()
  await page.getByRole('searchbox').fill('zzz')
  await expect(page.getByText('No products match')).toBeVisible()
  await expect(page).toHaveURL(/q=zzz/)
})

test('menu works by keyboard on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 })
  await page.goto('/', { waitUntil: 'networkidle' })
  await page.getByRole('button', { name: 'Menu' }).press('Enter')
  const nav = page.locator('#mobile-menu')
  await expect(nav).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(nav).toBeHidden()
  await expect(page.getByRole('button', { name: 'Menu' })).toBeFocused()
})

test('photo viewer: arrows, Escape and focus return', async ({ page }) => {
  await page.goto('/gallery')
  await page.getByRole('button', { name: 'Eggs', exact: true }).click()
  const first = page.getByRole('main').getByRole('button', { name: /Open photo/ }).first()
  await first.click()
  await expect(page.getByText('1 of 5')).toBeVisible()
  await page.keyboard.press('ArrowRight')
  await expect(page.getByText('2 of 5')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(first).toBeFocused()
})

test('unknown addresses show Not found in the right language', async ({ page }) => {
  for (const [path, text] of [['/nope', 'We could not find that page'], ['/mr/nope', 'हे पान सापडले नाही']]) {
    expect((await page.goto(path)).status()).toBe(404)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(text)
  }
})

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false })
  test('the finished page has name, price, title and language links', async ({ page }) => {
    await page.goto('/mr/products/gavran-eggs')
    await expect(page).toHaveTitle('गावरान अंडी खरेदी करा: पुरंदर, पुणे | न्यूट्रीएगो')
    await expect(page.getByText('₹200').first()).toBeVisible()
    await expect(page.locator('link[rel=alternate][hreflang=en]')).toHaveAttribute('href', /\/products\/gavran-eggs$/)
    await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', 'noindex')
  })
})
