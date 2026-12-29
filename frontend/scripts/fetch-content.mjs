// Reads everything the public pages need from the API, once, before a build.
// All pages are then made from the same moment's content.
import { mkdir, rm, writeFile } from 'node:fs/promises'

const api = process.env.VITE_API_URL?.replace(/\/$/, '')
const release = process.env.RELEASE === 'production'
const patience = Number(process.env.CONTENT_WAIT_MS || 180_000)
if (!api) {
  if (release) throw new Error('VITE_API_URL is needed for a production release.')
  await rm('content/live.json', { force: true })
  console.log('No VITE_API_URL, so the sample content in content/sample.json is used.')
  process.exit(0)
}
const headers = process.env.BUILD_API_KEY ? { 'X-Build-Key': process.env.BUILD_API_KEY } : {}
const started = Date.now()

/** The free server may be asleep, so failures are retried for up to three minutes. */
async function get(path) {
  for (;;) {
    let problem
    try {
      const reply = await fetch(`${api}${path}`, { headers, signal: AbortSignal.timeout(90_000) })
      if (reply.ok) return reply.json()
      problem = `answered ${reply.status}`
      if (reply.status < 500 && reply.status !== 429) throw new Error(`${path} ${problem}`, { cause: 'final' })
    } catch (error) {
      if (error.cause === 'final') throw error
      problem ??= error.message
    }
    if (Date.now() - started > patience) throw new Error(`${path} ${problem}. The build was stopped, and the current site stays live.`)
    await new Promise((r) => setTimeout(r, 3000))
  }
}
async function getAll(path) {
  const items = []
  for (let page = 1; ; page++) {
    const part = await get(`/api/v1${path}?page=${page}&page_size=100`)
    items.push(...part.items)
    if (items.length >= part.total || !part.items.length) return items
  }
}

await get('/health/ready')
// Taken before the first read: anything saved later belongs to the next publish.
const content_read_at = new Date().toISOString()
const plain = ['settings', 'categories', 'services', 'branches', 'testimonials', 'faqs', 'gallery-categories']
const pageKeys = ['home', 'about', 'services', 'training', 'partner', 'privacy', 'terms', 'refunds']
const [simple, products, gallery, postRows, pages] = await Promise.all([
  Promise.all(plain.map((name) => get(`/api/v1/${name}`))),
  getAll('/products'), getAll('/gallery'), getAll('/posts'),
  Promise.all(pageKeys.map((key) => get(`/api/v1/pages/${key}`))),
])
const posts = await Promise.all(postRows.map((post) => get(`/api/v1/posts/${post.slug}`)))
const content = {
  content_read_at, ...Object.fromEntries(plain.map((name, i) => [name.replace('-', '_'), simple[i]])),
  products, gallery, posts,
  pages: Object.fromEntries(pageKeys.map((key, i) => [key, Object.fromEntries(pages[i].map((s) => [s.section_key, s.content]))])),
}

const missing = [
  ...['business', 'phones', 'whatsapp', 'address'].filter((key) => !content.settings[key]).map((key) => `setting "${key}"`),
  ...(products.length ? [] : ['at least one active product']),
  ...(content.pages.home.hero ? [] : ['the homepage\'s first section']),
]
if (missing.length) throw new Error(`The site cannot be built without: ${missing.join(', ')}.`)
if (release && content.settings.content_status?.temporary !== false) {
  throw new Error('Temporary content is still in use. Replace it, then switch off "Sample content" in Settings.')
}
await mkdir('content', { recursive: true })
await writeFile('content/live.json', JSON.stringify(content, null, 1))
console.log(`Read ${products.length} products and ${posts.length} guides in ${((Date.now() - started) / 1000).toFixed(1)} s.`)
