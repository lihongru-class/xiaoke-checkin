// Minimal local preview server. Login and saves are handled by CloudBase from the browser.
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const PORT = Number(process.env.PORT || 8787)
const HOST = process.env.HOST || '127.0.0.1'
const file = path.join(__dirname, 'index.html')

const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost')
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, {'Content-Type': 'text/plain; charset=utf-8'})
    res.end('Method not allowed')
    return
  }
  if (url.pathname !== '/' && url.pathname !== '/index.html') {
    res.writeHead(404, {'Content-Type': 'text/plain; charset=utf-8'})
    res.end('Not found')
    return
  }
  if (!fs.existsSync(file)) {
    res.writeHead(404, {'Content-Type': 'text/plain; charset=utf-8'})
    res.end('index.html 还没有构建，请先运行 sh build.sh')
    return
  }
  const body = fs.readFileSync(file)
  res.writeHead(200, {
    'Content-Type': 'text/html; charset=utf-8',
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
