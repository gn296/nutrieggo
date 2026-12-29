// Stands in for Cloudflare's deploy hook: each call builds the site again, as Cloudflare would.
import { spawn } from 'node:child_process'
import { createServer } from 'node:http'

let running = false
createServer((req, res) => {
  res.end('{"success":true}')
  if (req.method !== 'POST' || running) return
  running = true
  spawn('npm', ['run', 'build'], { stdio: 'inherit' }).on('exit', () => { running = false })
}).listen(4199, '127.0.0.1')
