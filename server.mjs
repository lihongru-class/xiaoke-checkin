// Minimal local preview server. Login and saves are handled by CloudBase from the browser.
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const PORT = Number(process.env.PORT || 8787)
const HOST = process.env.HOST || '127.0.0.1'
const assetTypes = new Map([
  ['/story-art/tangerine.jpg', 'image/jpeg'],
  ['/story-art/01-empty.webp', 'image/webp'],
  ['/story-art/first-line.mp3', 'audio/mpeg'],
  ['/story-art/page-turn.wav', 'audio/wav'],
  ['/story-art/01-hidden.webp', 'image/webp'],
  ['/story-art/02-kitten.webp', 'image/webp'],
  ['/story-art/03-friends.webp', 'image/webp'],
  ['/story-art/04-invitation.webp', 'image/webp'],
  ['/brand/cat.svg', 'image/svg+xml'],
  ['/brand/cat-loading.gif', 'image/gif'],
  ['/brand/home-cat-180.png', 'image/png'],
  ['/brand/home-cat-192.png', 'image/png'],
  ['/brand/home-cat-512.png', 'image/png'],
  ['/brand/site.webmanifest', 'application/manifest+json'],
])

const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost')
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, {'Content-Type': 'text/plain; charset=utf-8'})
    res.end('Method not allowed')
    return
  }
  const isPage = url.pathname === '/' || url.pathname === '/index.html'
  const contentType = isPage ? 'text/html; charset=utf-8' : assetTypes.get(url.pathname)
  if (!contentType) {
    res.writeHead(404, {'Content-Type': 'text/plain; charset=utf-8'})
    res.end('Not found')
    return
  }
  const file = path.join(__dirname, isPage ? 'index.html' : url.pathname.slice(1))
  if (!fs.existsSync(file)) {
    res.writeHead(404, {'Content-Type': 'text/plain; charset=utf-8'})
    res.end('index.html 还没有构建，请先运行 sh build.sh')
    return
  }
  const body = fs.readFileSync(file)
  res.writeHead(200, {
    'Content-Type': contentType,
    'Content-Length': body.length,
    'Cache-Control': 'no-cache',
    'X-Content-Type-Options': 'nosniff',
  })
  res.end(req.method === 'HEAD' ? undefined : body)
})

server.listen(PORT, HOST, () => {
  console.log(`小可打卡本地预览：http://${HOST}:${PORT}`)
  console.log('登录和存档由 CloudBase 提供；请先配置 .env.local 并重新构建。')
})
