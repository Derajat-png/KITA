import fsp from 'node:fs/promises'
import http from 'node:http'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createGalleryMiddleware } from './server/mediaServer.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const distDir = path.join(__dirname, 'dist')
const port = Number.parseInt(process.env.PORT ?? '3000', 10)
const galleryMiddleware = createGalleryMiddleware(__dirname)

const STATIC_MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
}

async function serveStatic(req, res) {
  const parsed = new URL(req.url ?? '/', 'http://localhost')
  const relPath = parsed.pathname === '/' ? 'index.html' : parsed.pathname.replace(/^\/+/, '')
  let filePath = path.resolve(distDir, relPath)

  if (!filePath.startsWith(distDir)) {
    res.statusCode = 403
    res.end('Forbidden')
    return
  }

  try {
    const stat = await fsp.stat(filePath)
    if (!stat.isFile()) {
      filePath = path.join(distDir, 'index.html')
    }
  } catch {
    filePath = path.join(distDir, 'index.html')
  }

  try {
    const content = await fsp.readFile(filePath)
    const ext = path.extname(filePath).toLowerCase()
    res.statusCode = 200
    res.setHeader('Content-Type', STATIC_MIME[ext] ?? 'application/octet-stream')
    res.end(content)
  } catch {
    res.statusCode = 404
    res.end('Jalankan "npm run build" terlebih dahulu untuk membuild aplikasi.')
  }
}

const server = http.createServer((req, res) => {
  galleryMiddleware(req, res, () => {
    serveStatic(req, res)
  })
})

server.listen(port, () => {
  console.log(`Server galeri ringan aktif di http://localhost:${port}`)
})
