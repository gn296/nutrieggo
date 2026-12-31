// Serves the finished build the way Cloudflare Pages does, for local checks and tests.
import { createServer } from 'node:http'
import { readFile, stat } from 'node:fs/promises'
import { extname, join, posix } from 'node:path'
import { gzipSync } from 'node:zlib'

const root = 'build/client'
const port = Number(process.env.PORT || 4173)
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.xml': 'application/xml', '.txt': 'text/plain', '.data': 'text/x-script' }
const isFile = (p) => stat(p).then((s) => s.isFile(), () => false)

createServer(async (req, res) => {
  const path = posix.normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname))
  let status = 200
  let file = join(root, path)
  if (!(await isFile(file))) file = path === '/' ? join(root, 'index.html') : join(root, `${path.replace(/\/$/, '')}.html`)
  if (!(await isFile(file))) { status = 404; file = join(root, path.startsWith('/mr/') ? 'mr/404.html' : '404.html') }
  const type = types[extname(file)] ?? 'application/octet-stream'
  const body = await readFile(file)
  const zip = /text|json|xml/.test(type) && /gzip/.test(req.headers['accept-encoding'] ?? '')
  res.writeHead(status, { 'content-type': type, ...(zip && { 'content-encoding': 'gzip' }) })
  res.end(zip ? gzipSync(body) : body)
}).listen(port, () => console.log(`http://localhost:${port}`))
