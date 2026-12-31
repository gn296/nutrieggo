// Runs after the build: not-found pages, sitemap, robots.txt, version file and script rules for Cloudflare Pages.
import { createHash } from 'node:crypto'
import { cp, readFile, readdir, rename, rm, writeFile } from 'node:fs/promises'

const out = 'build/client'
const site = process.env.VITE_SITE_URL || 'https://nutrieggo.com'
const indexing = process.env.VITE_ALLOW_INDEXING === 'true'

// Cloudflare shows the nearest 404.html for an unknown address, so each language gets its own.
for (const dir of ['', '/mr']) {
  await cp(`${out}${dir}/404/index.html`, `${out}${dir}/404.html`)
  await rm(`${out}${dir}/404`, { recursive: true })
}

const list = async () => (await readdir(out, { recursive: true })).map((f) => f.replaceAll('\\', '/')) // Windows writes paths with \
const files = await list()
const paths = files.filter((f) => f.endsWith('index.html')).map((f) => `/${f}`.replace(/\/index\.html$/, '') || '/')
// Cloudflare Pages shows about.html at /about, but sends /about on to /about/ if it finds about/index.html.
for (const file of files.filter((f) => f.endsWith('/index.html'))) await rename(`${out}/${file}`, `${out}/${file.replace('/index.html', '.html')}`)
const content = await readFile('content/live.json', 'utf8').then(JSON.parse, () => null)
const changed = content?.content_read_at ? `<lastmod>${content.content_read_at.slice(0, 10)}</lastmod>` : ''
const english = paths.filter((p) => !/^\/(mr|admin)(\/|$)/.test(p)).sort()
const mr = (p) => (p === '/' ? '/mr' : `/mr${p}`)
const entry = (p, self) => `<url><loc>${site}${self}</loc><xhtml:link rel="alternate" hreflang="en" href="${site}${p}"/><xhtml:link rel="alternate" hreflang="mr" href="${site}${mr(p)}"/><xhtml:link rel="alternate" hreflang="x-default" href="${site}${p}"/>${changed}</url>`
await writeFile(`${out}/sitemap.xml`, `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${english.flatMap((p) => [entry(p, p), entry(p, mr(p))]).join('\n')}
</urlset>
`)
await writeFile(`${out}/robots.txt`, indexing
  ? `User-agent: *\nDisallow: /admin\nSitemap: ${site}/sitemap.xml\n`
  : 'User-agent: *\nDisallow: /\n')

// The dashboard reads this file to know which content is live.
await writeFile(`${out}/version.json`, JSON.stringify({ content_read_at: content?.content_read_at ?? null }))

// Only scripts that belong to the page may run. Each page lists the fingerprints of its own inline scripts.
const origin = (url) => (url ? new URL(url).origin : '')
const api = origin(process.env.VITE_API_URL)
const rules = (admin, hashes) => Object.entries({
  'default-src': ["'self'"],
  'script-src': ["'self'", ...hashes, ...(admin ? [] : ['https://challenges.cloudflare.com'])],
  'style-src': ["'self'", "'unsafe-inline'"],
  'img-src': ["'self'", 'data:', 'https://res.cloudinary.com', ...(admin ? ['blob:'] : [])],
  'connect-src': ["'self'", api, ...(admin ? [
    'https://identitytoolkit.googleapis.com', 'https://securetoken.googleapis.com', 'https://api.cloudinary.com', origin(process.env.VITE_FIREBASE_EMULATOR),
  ] : [])],
  'frame-src': admin ? ["'none'"] : ['https://www.google.com', 'https://challenges.cloudflare.com'],
  'object-src': ["'none'"], 'base-uri': ["'none'"], 'form-action': ["'self'"],
}).map(([name, from]) => `${name} ${from.filter(Boolean).join(' ')}`).join('; ')
for (const file of (await list()).filter((f) => f.endsWith('.html'))) {
  const html = await readFile(`${out}/${file}`, 'utf8')
  const hashes = [...html.matchAll(/<script(?![^>]*\ssrc=)[^>]*>([\s\S]*?)<\/script>/g)]
    .map(([, code]) => `'sha256-${createHash('sha256').update(code).digest('base64')}'`)
  const policy = rules(file.startsWith('admin') || file.startsWith('__spa'), [...new Set(hashes)])
  await writeFile(`${out}/${file}`, html.replaceAll('<link rel="modulepreload"', '<link rel="modulepreload" fetchpriority="low"') // text and the first photo come before scripts
    .replace('<head>', `<head><meta http-equiv="Content-Security-Policy" content="${policy}"/>`))
}
console.log(`Finished: ${paths.length} pages, indexing ${indexing ? 'on' : 'off'}.`)
