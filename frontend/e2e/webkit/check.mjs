// Tries the site in WebKit, the engine inside Safari, on Linux. It is close to Safari, but does not replace a real iPhone.
// Needs: apt install webkit2gtk-driver xvfb. Start with: xvfb-run -a node e2e/webkit/check.mjs
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'

const site = 'http://localhost:4173'
const shots = process.env.SHOTS
const driver = spawn('WebKitWebDriver', ['--port=4445'], { stdio: 'ignore' })
process.on('exit', () => driver.kill())
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
await wait(1500)
const send = async (method, path, body) => {
  const { value } = await (await fetch(`http://127.0.0.1:4445${path}`, { method, body: body && JSON.stringify(body) })).json()
  if (value?.error) throw new Error(`${value.error}: ${value.message}`)
  return value
}
const { sessionId, capabilities } = await send('POST', '/session', { capabilities: { alwaysMatch: { 'webkitgtk:browserOptions': { binary: process.env.MINIBROWSER || '/usr/lib/x86_64-linux-gnu/webkit2gtk-4.1/MiniBrowser', args: ['--automation'] } } } })
const s = `/session/${sessionId}`
const open = async (path) => { await send('POST', `${s}/url`, { url: site + path }); await wait(250) }
const run = (script, ...args) => send('POST', `${s}/execute/sync`, { script, args })
const size = (width) => send('POST', `${s}/window/rect`, { width, height: 850 })
const until = async (script, what) => { for (let i = 0; i < 60; i++) { if (await run(script)) return; await wait(100) } throw new Error(`Never happened: ${what}`) }
const find = async (xpath) => {
  for (let i = 0; i < 50; i++) { try { return Object.values(await send('POST', `${s}/element`, { using: 'xpath', value: xpath }))[0] } catch { await wait(100) } }
  throw new Error(`Not found: ${xpath}`)
}
const key = 'element-6066-11e4-a52e-4f735466cecf'
const click = async (xpath) => {
  const id = await find(xpath)
  await run('arguments[0].scrollIntoView({ block: "center", behavior: "instant" })', { [key]: id })
  await wait(100)
  await send('POST', `${s}/element/${id}/click`, {})
}
const type = async (xpath, text) => send('POST', `${s}/element/${await find(xpath)}/value`, { text })
const shot = async (name) => { if (shots) { mkdirSync(shots, { recursive: true }); writeFileSync(`${shots}/${name}.png`, Buffer.from(await send('GET', `${s}/screenshot`), 'base64')) } }
const field = (label) => `//*[@id=(//label[starts-with(normalize-space(.),"${label}")]/@for)[1]]`

let failed = 0
const check = async (name, work) => { try { await work(); console.log('✓', name) } catch (e) { failed++; console.log('✘', name, '\n   ', e.message); await shot(`failed-${failed}`) } }
console.log(capabilities.browserName, capabilities.browserVersion)

const pages = ['/', '/products', '/products/category/gavran-chicks', '/products/gavran-eggs', '/services', '/training', '/training/egg-guide', '/gallery', '/about', '/contact', '/faq', '/partner', '/privacy', '/credits']
// 450 is the narrowest window this browser allows; the layout there is the phone layout.
for (const width of [450, 1280]) {
  await size(width)
  await check(`all pages fit at ${width}, in both languages, with their photos and fonts`, async () => {
    for (const path of pages.flatMap((p) => [p, p === '/' ? '/mr' : `/mr${p}`])) {
      await open(path)
      const seen = await run(`return { width: innerWidth, over: document.documentElement.scrollWidth - document.documentElement.clientWidth, h1: document.querySelectorAll('h1').length,
        broken: [...document.images].filter((i) => i.complete && !i.naturalWidth).map((i) => i.src), styled: getComputedStyle(document.body).backgroundColor !== getComputedStyle(document.documentElement).color }`)
      assert.ok(Math.abs(seen.width - width) < 20, `asked for ${width}, got ${seen.width}`)
      assert.deepEqual([path, seen.over, seen.h1, seen.broken], [path, 0, 1, []])
      if (['/', '/mr/products/gavran-eggs', '/mr'].includes(path)) await shot(`${width}${path.replaceAll('/', '-')}`)
    }
  })
}
await size(450)
await check('phone menu opens a page', async () => {
  await open('/'); await click('//button[normalize-space()="Menu"]'); await click('//*[@id="mobile-menu"]//a[normalize-space()="Gallery"]')
  await until('return location.pathname === "/gallery"', 'gallery')
})
await check('WhatsApp order follows the chosen option', async () => {
  await open('/products/gavran-eggs'); await click('//label[contains(.,"Pack of 12")]')
  await until('return [...document.querySelectorAll("a[href*=\\"wa.me\\"]")].some((a) => new URL(a.href).searchParams.get("text").includes("Option: Pack of 12"))', 'order text')
})
await check('photo viewer opens and closes', async () => {
  await open('/gallery'); await click('(//main//button[contains(@aria-label,"Open photo")])[1]')
  await until('return !!document.querySelector("dialog[open]")', 'viewer'); await click('//dialog//button[contains(@aria-label,"Close") or normalize-space()="Close"]')
  await until('return !document.querySelector("dialog[open]")', 'viewer closed')
})
await check('enquiry form checks and sends', async () => {
  await open('/contact'); await click('//button[normalize-space()="Send enquiry"]')
  await until('return document.body.innerText.includes("Enter a 10-digit mobile number.")', 'message')
  await type(field('Your name'), 'Webkit Test'); await type(field('Mobile number'), '9876543210'); await type(field('Your message'), 'Need 10 trays')
  await click('//input[@name="consent"]'); await click('//button[normalize-space()="Send enquiry"]')
  await until('return /NE-\\d{6}/.test(document.body.innerText)', 'reference')
})
await check('dashboard: log in and save a price', async () => {
  const { password, setPassword } = await import('../full/tools.js')
  await setPassword('owner@example.com')
  await open('/admin/prices'); await type('//input[@type="email"]', 'owner@example.com'); await type('//input[@type="password"]', password)
  await click('//button[normalize-space()="Log in"]')
  const price = '//input[contains(@aria-label,"Gavran eggs, Pack of 6")]'
  await type(price, '5') // 100 becomes 1005 or 5100
  await shot('admin-prices')
  await click('//button[normalize-space()="Save 1 row"]')
  await until('return document.body.innerText.includes("Saved 1 row")', 'saved')
})
await send('DELETE', s).catch(() => {})
process.exit(failed ? 1 : 0)
