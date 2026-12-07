import crypto from 'node:crypto'
import fs from 'node:fs'
import fsp from 'node:fs/promises'
import path from 'node:path'

const ANNIV_UNLOCK_DATE_MS = new Date(2027, 0, 6, 0, 0, 0, 0).getTime()
const SUPERADMIN_PASSCODE_SHA256 =
  '9928d6bff134b9759400f372057b299970f1b647fe28b1c808d4294cca95de45'
const MAX_FAILED_ATTEMPTS = 5
const COOLDOWN_MS = 30_000

const MIME_BY_EXT = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.mp4': 'video/mp4',
  '.m4v': 'video/mp4',
  '.webm': 'video/webm',
  '.mov': 'video/quicktime',
  '.ogg': 'video/ogg',
  '.ogv': 'video/ogg',
}

const EXT_BY_MIME = {
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'video/mp4': '.mp4',
  'video/webm': '.webm',
  'video/quicktime': '.mov',
  'video/ogg': '.ogv',
}

const SAFE_ID_RE = /^[a-zA-Z0-9_-]+$/
const SAFE_FILE_RE = /^[a-zA-Z0-9._-]+$/

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload)
  res.statusCode = statusCode
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.setHeader('Cache-Control', 'no-store')
  res.end(body)
}

function getSafeExtension(mimeType, originalName, mediaType) {
  const normalizedMime = String(mimeType || '').toLowerCase().split(';')[0].trim()
  if (EXT_BY_MIME[normalizedMime]) {
    return EXT_BY_MIME[normalizedMime]
  }
  const rawExt = path.extname(String(originalName || '')).toLowerCase()
  if (MIME_BY_EXT[rawExt]) {
    return rawExt
  }
  return mediaType === 'video' ? '.mp4' : '.jpg'
}

function formatRecordForClient(item) {
  return {
    id: item.id,
    title: item.title,
    caption: item.caption,
    date: item.date,
    mediaType: item.mediaType ?? 'image',
    durationSeconds: item.durationSeconds ?? null,
    fileHash: item.fileHash ?? null,
    isCustom: true,
    createdAt: item.createdAt ?? Date.now(),
    src: item.fileName ? `/api/media/files/${item.fileName}` : item.src,
    thumbSrc: item.thumbName ? `/api/media/thumbs/${item.thumbName}` : undefined,
  }
}

/**
 * Middleware server lokal ringan + database JSON & streaming file media
 * (mendukung HTTP 206 Partial Content agar pemutaran video 5 menit tidak nge-lag).
 */
export function createGalleryMiddleware(rootDir) {
  const dataDir = path.join(rootDir, 'server-data')
  const filesDir = path.join(dataDir, 'media')
  const thumbsDir = path.join(dataDir, 'thumbs')
  const dbPath = path.join(dataDir, 'gallery-db.json')

  let writeChain = Promise.resolve()
  const superadminTokens = new Set()
  const failedAttemptMap = new Map()

  function getClientKey(req) {
    return req.socket?.remoteAddress || 'local'
  }

  function verifyPasscodeDigest(rawPasscode) {
    const actualHex = crypto
      .createHash('sha256')
      .update(String(rawPasscode ?? ''), 'utf8')
      .digest('hex')
    const a = Buffer.from(actualHex, 'utf8')
    const b = Buffer.from(SUPERADMIN_PASSCODE_SHA256, 'utf8')
    return a.length === b.length && crypto.timingSafeEqual(a, b)
  }

  function extractToken(req, parsedUrl) {
    const headerToken = req.headers['x-superadmin-token']
    if (typeof headerToken === 'string' && headerToken) {
      return headerToken
    }
    return parsedUrl.searchParams.get('st') || ''
  }

  function isRequestUnlocked(req, parsedUrl) {
    if (Date.now() >= ANNIV_UNLOCK_DATE_MS) {
      return true
    }
    const token = extractToken(req, parsedUrl)
    return Boolean(token && superadminTokens.has(token))
  }

  function readJsonBody(req, maxBytes = 4096) {
    return new Promise((resolve, reject) => {
      const chunks = []
      let total = 0
      req.on('data', (chunk) => {
        total += chunk.length
        if (total > maxBytes) {
          reject(new Error('Body terlalu besar'))
          req.destroy()
          return
        }
        chunks.push(chunk)
      })
      req.on('end', () => {
        try {
          const text = Buffer.concat(chunks).toString('utf8')
          resolve(text ? JSON.parse(text) : {})
        } catch {
          reject(new Error('Format JSON tidak valid'))
        }
      })
      req.on('error', reject)
    })
  }

  async function ensureDirs() {
    await fsp.mkdir(filesDir, { recursive: true })
    await fsp.mkdir(thumbsDir, { recursive: true })
  }

  async function readDb() {
    await ensureDirs()
    try {
      const raw = await fsp.readFile(dbPath, 'utf8')
      const parsed = JSON.parse(raw)
      return {
        customPhotos: Array.isArray(parsed?.customPhotos) ? parsed.customPhotos : [],
        deletedIds: Array.isArray(parsed?.deletedIds) ? parsed.deletedIds : [],
        wishlist: Array.isArray(parsed?.wishlist) ? parsed.wishlist : null,
        chatMessages: Array.isArray(parsed?.chatMessages) ? parsed.chatMessages : [],
      }
    } catch {
      return { customPhotos: [], deletedIds: [], wishlist: null, chatMessages: [] }
    }
  }

  function updateDb(mutator) {
    const nextTask = writeChain.then(async () => {
      const db = await readDb()
      const updated = mutator(db) ?? db
      const tempPath = `${dbPath}.tmp`
      await fsp.writeFile(tempPath, JSON.stringify(updated, null, 2), 'utf8')
      await fsp.rename(tempPath, dbPath)
      return updated
    })
    writeChain = nextTask.catch(() => {})
    return nextTask
  }

  async function streamMediaFile(req, res, folder, rawFileName) {
    const fileName = path.basename(rawFileName)
    if (!SAFE_FILE_RE.test(fileName)) {
      sendJson(res, 400, { error: 'Nama file tidak valid' })
      return
    }

    const baseDir = path.resolve(folder === 'thumbs' ? thumbsDir : filesDir)
    const filePath = path.resolve(baseDir, fileName)
    if (!filePath.startsWith(`${baseDir}${path.sep}`)) {
      sendJson(res, 403, { error: 'Akses ditolak' })
      return
    }

    let stat
    try {
      stat = await fsp.stat(filePath)
      if (!stat.isFile()) {
        sendJson(res, 404, { error: 'File tidak ditemukan' })
        return
      }
    } catch {
      sendJson(res, 404, { error: 'File tidak ditemukan' })
      return
    }

    const ext = path.extname(fileName).toLowerCase()
    const contentType = MIME_BY_EXT[ext] ?? 'application/octet-stream'
    const totalSize = stat.size
    const rangeHeader = req.headers.range

    res.setHeader('Accept-Ranges', 'bytes')
    res.setHeader('Content-Type', contentType)
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable')

    if (rangeHeader && totalSize > 0) {
      const match = /^bytes=(\d*)-(\d*)$/.exec(rangeHeader.trim())
      if (!match) {
        res.statusCode = 416
        res.setHeader('Content-Range', `bytes */${totalSize}`)
        res.end()
        return
      }

      const start = match[1] ? Number.parseInt(match[1], 10) : 0
      const end = match[2] ? Math.min(Number.parseInt(match[2], 10), totalSize - 1) : totalSize - 1

      if (Number.isNaN(start) || Number.isNaN(end) || start > end || start >= totalSize) {
        res.statusCode = 416
        res.setHeader('Content-Range', `bytes */${totalSize}`)
        res.end()
        return
      }

      res.statusCode = 206
      res.setHeader('Content-Range', `bytes ${start}-${end}/${totalSize}`)
      res.setHeader('Content-Length', end - start + 1)
      if (req.method === 'HEAD') {
        res.end()
        return
      }
      const stream = fs.createReadStream(filePath, { start, end })
      stream.on('error', () => res.destroy())
      req.on('close', () => stream.destroy())
      stream.pipe(res)
      return
    }

    res.statusCode = 200
    res.setHeader('Content-Length', totalSize)
    if (req.method === 'HEAD') {
      res.end()
      return
    }
    const stream = fs.createReadStream(filePath)
    stream.on('error', () => res.destroy())
    req.on('close', () => stream.destroy())
    stream.pipe(res)
  }

  function pipeRequestToFile(req, targetPath) {
    return new Promise((resolve, reject) => {
      const writeStream = fs.createWriteStream(targetPath)
      let finished = false

      const cleanup = (err) => {
        if (finished) return
        finished = true
        writeStream.destroy()
        fsp.unlink(targetPath).catch(() => {})
        reject(err)
      }

      req.on('aborted', () => cleanup(new Error('Unggahan dibatalkan')))
      req.on('error', cleanup)
      writeStream.on('error', cleanup)
      writeStream.on('finish', () => {
        if (finished) return
        finished = true
        resolve()
      })

      req.pipe(writeStream)
    })
  }

  return async function galleryMiddleware(req, res, next) {
    const rawUrl = req.url ?? '/'
    const parsedUrl = new URL(rawUrl, 'http://localhost')
    const pathname = parsedUrl.pathname

    if (!pathname.startsWith('/api/')) {
      next()
      return
    }

    try {
      if (req.method === 'GET' && pathname === '/api/health') {
        await ensureDirs()
        sendJson(res, 200, { ok: true, mode: 'local-file-db' })
        return
      }

      if (req.method === 'GET' && pathname === '/api/lock-status') {
        const nowMs = Date.now()
        const isTimeUnlocked = nowMs >= ANNIV_UNLOCK_DATE_MS
        sendJson(res, 200, {
          serverNowMs: nowMs,
          unlockAtMs: ANNIV_UNLOCK_DATE_MS,
          isTimeUnlocked,
          isLocked: !isTimeUnlocked,
        })
        return
      }

      if (req.method === 'POST' && pathname === '/api/superadmin/unlock') {
        const clientKey = getClientKey(req)
        const nowMs = Date.now()
        const attemptState = failedAttemptMap.get(clientKey)

        if (attemptState?.lockedUntilMs && nowMs < attemptState.lockedUntilMs) {
          const retryAfterSeconds = Math.ceil((attemptState.lockedUntilMs - nowMs) / 1000)
          sendJson(res, 429, {
            error: `Terlalu banyak percobaan salah. Tunggu ${retryAfterSeconds} detik.`,
            retryAfterSeconds,
          })
          return
        }

        const body = await readJsonBody(req)
        if (!verifyPasscodeDigest(body?.passcode)) {
          const nextCount = (attemptState?.count ?? 0) + 1
          if (nextCount >= MAX_FAILED_ATTEMPTS) {
            failedAttemptMap.set(clientKey, {
              count: 0,
              lockedUntilMs: nowMs + COOLDOWN_MS,
            })
            const retryAfterSeconds = Math.ceil(COOLDOWN_MS / 1000)
            sendJson(res, 429, {
              error: `Terlalu banyak percobaan salah. Tunggu ${retryAfterSeconds} detik.`,
              retryAfterSeconds,
            })
            return
          }
          failedAttemptMap.set(clientKey, { count: nextCount, lockedUntilMs: 0 })
          sendJson(res, 401, {
            error: `Sandi superadmin salah (sisa ${MAX_FAILED_ATTEMPTS - nextCount} percobaan).`,
            remainingAttempts: MAX_FAILED_ATTEMPTS - nextCount,
          })
          return
        }

        failedAttemptMap.delete(clientKey)
        const token = crypto.randomBytes(24).toString('hex')
        superadminTokens.add(token)
        sendJson(res, 200, { ok: true, token })
        return
      }

      if (req.method === 'POST' && pathname === '/api/superadmin/lock') {
        const token = extractToken(req, parsedUrl)
        if (token) {
          superadminTokens.delete(token)
        }
        sendJson(res, 200, { ok: true })
        return
      }

      // Kunci ketat di sisi server: tolak akses galeri & media sebelum 6 Januari kecuali Superadmin valid
      if (!isRequestUnlocked(req, parsedUrl)) {
        sendJson(res, 403, {
          error: 'Website masih terkunci hingga 6 Januari 2027. Diperlukan akses superadmin.',
        })
        return
      }

      if (req.method === 'GET' && pathname === '/api/gallery') {
        const db = await readDb()
        const customPhotos = [...db.customPhotos]
          .sort((a, b) => (a.createdAt ?? 0) - (b.createdAt ?? 0))
          .map(formatRecordForClient)
        sendJson(res, 200, {
          customPhotos,
          deletedIds: db.deletedIds,
        })
        return
      }

      if (req.method === 'POST' && pathname === '/api/gallery') {
        await ensureDirs()
        const encodedMeta = req.headers['x-media-meta']
        if (typeof encodedMeta !== 'string') {
          sendJson(res, 400, { error: 'Metadata x-media-meta tidak ditemukan' })
          return
        }

        let meta
        try {
          meta = JSON.parse(decodeURIComponent(encodedMeta))
        } catch {
          sendJson(res, 400, { error: 'Format metadata tidak valid' })
          return
        }

        const safeId = SAFE_ID_RE.test(String(meta?.id || ''))
          ? String(meta.id)
          : `custom-${Date.now()}`
        const mediaType = meta?.mediaType === 'video' ? 'video' : 'image'
        const ext = getSafeExtension(req.headers['content-type'], meta?.fileName, mediaType)
        const fileName = `${safeId}${ext}`
        const targetPath = path.join(filesDir, fileName)

        await pipeRequestToFile(req, targetPath)

        let previousFileName = null
        let previousThumbName = null
        const newRecord = {
          id: safeId,
          title: String(meta?.title || 'Kenangan'),
          caption: String(meta?.caption || 'Kenangan baru yang ditambahkan.'),
          date: String(meta?.date || ''),
          mediaType,
          durationSeconds:
            typeof meta?.durationSeconds === 'number' && Number.isFinite(meta.durationSeconds)
              ? meta.durationSeconds
              : null,
          fileHash: typeof meta?.fileHash === 'string' && meta.fileHash ? meta.fileHash : null,
          isCustom: true,
          createdAt: typeof meta?.createdAt === 'number' ? meta.createdAt : Date.now(),
          fileName,
        }

        await updateDb((db) => {
          const prev = db.customPhotos.find((item) => item.id === safeId)
          if (prev?.fileName && prev.fileName !== fileName) {
            previousFileName = prev.fileName
          }
          if (prev?.thumbName && prev.thumbName !== `${safeId}.jpg`) {
            previousThumbName = prev.thumbName
          }
          return {
            ...db,
            customPhotos: [...db.customPhotos.filter((item) => item.id !== safeId), newRecord],
          }
        })

        if (previousFileName) {
          fsp.unlink(path.join(filesDir, path.basename(previousFileName))).catch(() => {})
        }
        if (previousThumbName) {
          fsp.unlink(path.join(thumbsDir, path.basename(previousThumbName))).catch(() => {})
        }

        sendJson(res, 201, { item: formatRecordForClient(newRecord) })
        return
      }

      const patchMatch = /^\/api\/gallery\/([a-zA-Z0-9_-]+)$/.exec(pathname)
      if (req.method === 'PATCH' && patchMatch) {
        const safeId = patchMatch[1]
        const body = await readJsonBody(req, 16 * 1024)
        let updatedRecord = null

        await updateDb((db) => {
          const existing = db.customPhotos.find((item) => item.id === safeId)
          if (existing) {
            updatedRecord = {
              ...existing,
              title: typeof body?.title === 'string' && body.title.trim() ? body.title.trim() : existing.title,
              caption: typeof body?.caption === 'string' ? body.caption : existing.caption,
              date: typeof body?.date === 'string' ? body.date : existing.date,
            }
            return {
              ...db,
              customPhotos: db.customPhotos.map((item) => (item.id === safeId ? updatedRecord : item)),
            }
          }

          updatedRecord = {
            id: safeId,
            title: String(body?.title || 'Kenangan'),
            caption: String(body?.caption || ''),
            date: String(body?.date || ''),
            mediaType: body?.mediaType === 'video' ? 'video' : 'image',
            durationSeconds:
              typeof body?.durationSeconds === 'number' && Number.isFinite(body.durationSeconds)
                ? body.durationSeconds
                : null,
            fileHash: typeof body?.fileHash === 'string' ? body.fileHash : null,
            src: typeof body?.src === 'string' ? body.src : '',
            isCustom: true,
            createdAt: Date.now(),
          }
          return {
            ...db,
            customPhotos: [...db.customPhotos, updatedRecord],
          }
        })

        sendJson(res, 200, { item: formatRecordForClient(updatedRecord) })
        return
      }

      const thumbMatch = /^\/api\/gallery\/([a-zA-Z0-9_-]+)\/thumb$/.exec(pathname)
      if (req.method === 'POST' && thumbMatch) {
        await ensureDirs()
        const safeId = thumbMatch[1]
        const thumbName = `${safeId}.jpg`
        const targetPath = path.join(thumbsDir, thumbName)
        await pipeRequestToFile(req, targetPath)

        let updatedRecord = null
        await updateDb((db) => ({
          ...db,
          customPhotos: db.customPhotos.map((item) => {
            if (item.id !== safeId) return item
            updatedRecord = { ...item, thumbName }
            return updatedRecord
          }),
        }))

        sendJson(res, 200, {
          ok: true,
          thumbSrc: `/api/media/thumbs/${thumbName}`,
          item: updatedRecord ? formatRecordForClient(updatedRecord) : null,
        })
        return
      }

      const deleteMatch = /^\/api\/gallery\/([a-zA-Z0-9_-]+)$/.exec(pathname)
      if (req.method === 'DELETE' && deleteMatch) {
        const safeId = deleteMatch[1]
        const isCustom = parsedUrl.searchParams.get('isCustom') !== '0'
        let removedItem = null

        await updateDb((db) => {
          if (isCustom) {
            removedItem = db.customPhotos.find((item) => item.id === safeId) ?? null
            return {
              ...db,
              customPhotos: db.customPhotos.filter((item) => item.id !== safeId),
            }
          }
          return {
            ...db,
            deletedIds: db.deletedIds.includes(safeId) ? db.deletedIds : [...db.deletedIds, safeId],
          }
        })

        if (removedItem?.fileName) {
          fsp.unlink(path.join(filesDir, path.basename(removedItem.fileName))).catch(() => {})
        }
        if (removedItem?.thumbName) {
          fsp.unlink(path.join(thumbsDir, path.basename(removedItem.thumbName))).catch(() => {})
        }

        sendJson(res, 200, { ok: true })
        return
      }

      if (req.method === 'GET' && pathname === '/api/wishlist') {
        const db = await readDb()
        sendJson(res, 200, { items: db.wishlist })
        return
      }

      if (req.method === 'PUT' && pathname === '/api/wishlist') {
        const body = await readJsonBody(req, 256 * 1024)
        const items = Array.isArray(body?.items) ? body.items : []
        await updateDb((db) => ({
          ...db,
          wishlist: items,
        }))
        sendJson(res, 200, { ok: true, items })
        return
      }

      if (req.method === 'GET' && pathname === '/api/chat') {
        const db = await readDb()
        const messages = [...db.chatMessages].sort(
          (a, b) => (a.createdAt ?? 0) - (b.createdAt ?? 0)
        )
        sendJson(res, 200, { messages })
        return
      }

      if (req.method === 'POST' && pathname === '/api/chat') {
        const body = await readJsonBody(req, 32 * 1024)
        const name = String(body?.name ?? '').trim().slice(0, 60)
        const message = String(body?.message ?? '').trim().slice(0, 600)
        if (!name || !message) {
          sendJson(res, 400, { error: 'Nama dan komentar tidak boleh kosong.' })
          return
        }

        const newItem = {
          id: SAFE_ID_RE.test(String(body?.id || '')) ? String(body.id) : `chat-${Date.now()}`,
          name,
          message,
          createdAt: typeof body?.createdAt === 'number' ? body.createdAt : Date.now(),
        }

        const updatedDb = await updateDb((db) => ({
          ...db,
          chatMessages: [...db.chatMessages.filter((item) => item.id !== newItem.id), newItem],
        }))

        sendJson(res, 201, { item: newItem, messages: updatedDb.chatMessages })
        return
      }

      const deleteChatMatch = /^\/api\/chat\/([a-zA-Z0-9_-]+)$/.exec(pathname)
      if (req.method === 'DELETE' && deleteChatMatch) {
        const safeId = deleteChatMatch[1]
        await updateDb((db) => ({
          ...db,
          chatMessages: db.chatMessages.filter((item) => item.id !== safeId),
        }))
        sendJson(res, 200, { ok: true })
        return
      }

      const mediaMatch = /^\/api\/media\/(files|thumbs)\/([^/]+)$/.exec(pathname)
      if ((req.method === 'GET' || req.method === 'HEAD') && mediaMatch) {
        await streamMediaFile(req, res, mediaMatch[1], decodeURIComponent(mediaMatch[2]))
        return
      }

      sendJson(res, 404, { error: 'Endpoint tidak ditemukan' })
    } catch (error) {
      sendJson(res, 500, {
        error: error instanceof Error ? error.message : 'Terjadi kesalahan server lokal',
      })
    }
  }
}
