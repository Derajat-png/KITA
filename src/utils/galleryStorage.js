import { createMediaThumbnail } from './mediaThumb'

const DB_NAME = 'anniversary-gallery-db'
const DB_VERSION = 1
const PHOTOS_STORE = 'customPhotos'
const META_STORE = 'meta'
const DELETED_IDS_KEY = 'deletedIds'
const FALLBACK_STORAGE_KEY = 'anniversary-gallery-fallback-v1'

function readLocalFallback() {
  try {
    const raw = window.localStorage.getItem(FALLBACK_STORAGE_KEY)
    if (!raw) return { customPhotos: [], deletedIds: [] }
    const parsed = JSON.parse(raw)
    return {
      customPhotos: Array.isArray(parsed?.customPhotos) ? parsed.customPhotos : [],
      deletedIds: Array.isArray(parsed?.deletedIds) ? parsed.deletedIds : [],
    }
  } catch {
    return { customPhotos: [], deletedIds: [] }
  }
}

function writeLocalFallback(updater) {
  try {
    const current = readLocalFallback()
    const next = updater(current)
    window.localStorage.setItem(FALLBACK_STORAGE_KEY, JSON.stringify(next))
  } catch {
    // Abaikan jika localStorage penuh atau tidak tersedia
  }
}

/**
 * Membuka koneksi IndexedDB sebagai cadangan jika server lokal sedang tidak aktif.
 */
function openGalleryDB() {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !('indexedDB' in window)) {
      reject(new Error('IndexedDB tidak tersedia'))
      return
    }

    const request = window.indexedDB.open(DB_NAME, DB_VERSION)

    request.onupgradeneeded = () => {
      const db = request.result
      if (!db.objectStoreNames.contains(PHOTOS_STORE)) {
        db.createObjectStore(PHOTOS_STORE, { keyPath: 'id' })
      }
      if (!db.objectStoreNames.contains(META_STORE)) {
        db.createObjectStore(META_STORE, { keyPath: 'key' })
      }
    }

    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error ?? new Error('Gagal membuka IndexedDB'))
  })
}

function hydrateStoredItem(item) {
  const hydrated = { ...item }
  if (item?.blob instanceof Blob) {
    hydrated.src = URL.createObjectURL(item.blob)
  }
  if (item?.thumbBlob instanceof Blob) {
    hydrated.thumbSrc = URL.createObjectURL(item.thumbBlob)
  }
  return hydrated
}

function withMediaAuthToken(url, token) {
  if (!url || !token || !url.startsWith('/api/media/')) return url
  const separator = url.includes('?') ? '&' : '?'
  return `${url}${separator}st=${encodeURIComponent(token)}`
}

function attachTokensToRecord(item, token) {
  if (!item) return item
  return {
    ...item,
    src: withMediaAuthToken(item.src, token),
    thumbSrc: withMediaAuthToken(item.thumbSrc, token),
  }
}

function buildAuthHeaders(token, extra = {}) {
  return token ? { ...extra, 'x-superadmin-token': token } : extra
}

async function fetchJsonWithTimeout(url, options = {}, timeoutMs = 2500) {
  const controller = new AbortController()
  const timerId = window.setTimeout(() => controller.abort(), timeoutMs)
  try {
    const response = await fetch(url, { ...options, signal: controller.signal })
    if (response.status === 403) {
      return { locked: true }
    }
    if (!response.ok) {
      return null
    }
    return await response.json()
  } catch {
    return null
  } finally {
    window.clearTimeout(timerId)
  }
}

async function readIndexedDbRaw() {
  try {
    const db = await openGalleryDB()
    return await new Promise((resolve, reject) => {
      const tx = db.transaction([PHOTOS_STORE, META_STORE], 'readonly')
      const photosReq = tx.objectStore(PHOTOS_STORE).getAll()
      const deletedReq = tx.objectStore(META_STORE).get(DELETED_IDS_KEY)

      tx.oncomplete = () => {
        const customPhotos = Array.isArray(photosReq.result)
          ? [...photosReq.result].sort((a, b) => (a.createdAt ?? 0) - (b.createdAt ?? 0))
          : []
        const deletedIds = Array.isArray(deletedReq.result?.value)
          ? deletedReq.result.value
          : []
        db.close()
        resolve({ customPhotos, deletedIds })
      }

      tx.onerror = () => {
        db.close()
        reject(tx.error ?? new Error('Gagal membaca galeri'))
      }
    })
  } catch {
    return readLocalFallback()
  }
}

async function deleteIndexedDbPhoto(photoId, isCustomPhoto) {
  try {
    const db = await openGalleryDB()
    await new Promise((resolve, reject) => {
      const tx = db.transaction([PHOTOS_STORE, META_STORE], 'readwrite')
      const metaStore = tx.objectStore(META_STORE)

      if (isCustomPhoto) {
        tx.objectStore(PHOTOS_STORE).delete(photoId)
      } else {
        const getReq = metaStore.get(DELETED_IDS_KEY)
        getReq.onsuccess = () => {
          const existing = Array.isArray(getReq.result?.value) ? getReq.result.value : []
          if (!existing.includes(photoId)) {
            metaStore.put({ key: DELETED_IDS_KEY, value: [...existing, photoId] })
          }
        }
      }

      tx.oncomplete = () => {
        db.close()
        resolve()
      }
      tx.onerror = () => {
        db.close()
        reject(tx.error)
      }
    })
  } catch {
    writeLocalFallback((current) => ({
      customPhotos: isCustomPhoto
        ? current.customPhotos.filter((item) => item.id !== photoId)
        : current.customPhotos,
      deletedIds:
        !isCustomPhoto && !current.deletedIds.includes(photoId)
          ? [...current.deletedIds, photoId]
          : current.deletedIds,
    }))
  }
}

async function uploadMediaToServer(photo, thumbBlob, superadminToken = '') {
  if (!(photo?.blob instanceof Blob)) {
    return null
  }

  const meta = {
    id: photo.id,
    title: photo.title,
    caption: photo.caption,
    date: photo.date,
    mediaType: photo.mediaType ?? 'image',
    durationSeconds: photo.durationSeconds ?? null,
    fileHash: photo.fileHash ?? null,
    createdAt: photo.createdAt ?? Date.now(),
    fileName: photo.blob.name || '',
  }

  const uploadRes = await fetch('/api/gallery', {
    method: 'POST',
    headers: buildAuthHeaders(superadminToken, {
      'Content-Type': photo.blob.type || 'application/octet-stream',
      'x-media-meta': encodeURIComponent(JSON.stringify(meta)),
    }),
    body: photo.blob,
  })

  if (!uploadRes.ok) {
    return null
  }

  const uploadData = await uploadRes.json()
  let item = uploadData?.item ?? null

  if (item && thumbBlob instanceof Blob) {
    try {
      const thumbRes = await fetch(`/api/gallery/${encodeURIComponent(item.id)}/thumb`, {
        method: 'POST',
        headers: buildAuthHeaders(superadminToken, { 'Content-Type': 'image/jpeg' }),
        body: thumbBlob,
      })
      if (thumbRes.ok) {
        const thumbData = await thumbRes.json()
        if (thumbData?.item) {
          item = thumbData.item
        } else if (thumbData?.thumbSrc) {
          item = { ...item, thumbSrc: thumbData.thumbSrc }
        }
      }
    } catch {
      // Abaikan jika thumbnail gagal diunggah; media utama tetap aman
    }
  }

  return attachTokensToRecord(item, superadminToken)
}

/**
 * Mengambil seluruh foto & video (utamakan server streaming lokal jika tersedia,
 * sekaligus migrasi data lama dari IndexedDB agar memori browser tetap ringan).
 */
export async function loadPersistedGallery(superadminToken = '') {
  const serverData = await fetchJsonWithTimeout('/api/gallery', {
    headers: buildAuthHeaders(superadminToken),
  })

  if (serverData?.locked) {
    return { customPhotos: [], deletedIds: [], storageMode: 'locked' }
  }

  const localRaw = await readIndexedDbRaw()

  if (serverData) {
    const serverPhotos = Array.isArray(serverData.customPhotos)
      ? serverData.customPhotos.map((item) => attachTokensToRecord(item, superadminToken))
      : []
    const serverDeleted = Array.isArray(serverData.deletedIds) ? serverData.deletedIds : []
    const serverIds = new Set(serverPhotos.map((item) => item.id))

    const migratedPhotos = []
    for (const localItem of localRaw.customPhotos) {
      if (serverIds.has(localItem.id)) {
        await deleteIndexedDbPhoto(localItem.id, true)
        continue
      }
      if (localItem?.blob instanceof Blob) {
        try {
          const thumbBlob =
            localItem.thumbBlob instanceof Blob
              ? localItem.thumbBlob
              : await createMediaThumbnail(localItem.blob, localItem.mediaType ?? 'image')
          const uploaded = await uploadMediaToServer(localItem, thumbBlob, superadminToken)
          if (uploaded) {
            migratedPhotos.push(uploaded)
            await deleteIndexedDbPhoto(localItem.id, true)
            continue
          }
        } catch {
          // Biarkan tetap terhidrasi dari lokal jika gagal migrasi
        }
      }
      migratedPhotos.push(hydrateStoredItem(localItem))
    }

    const combinedDeleted = Array.from(new Set([...serverDeleted, ...localRaw.deletedIds]))
    return {
      customPhotos: [...serverPhotos, ...migratedPhotos].sort(
        (a, b) => (a.createdAt ?? 0) - (b.createdAt ?? 0)
      ),
      deletedIds: combinedDeleted,
      storageMode: 'server',
    }
  }

  return {
    customPhotos: localRaw.customPhotos.map(hydrateStoredItem),
    deletedIds: localRaw.deletedIds,
    storageMode: 'browser',
  }
}

/**
 * Menyimpan foto atau video baru ke server file lokal (streaming ringan) atau IndexedDB cadangan.
 * Mengembalikan metadata terbaru dari server beserta URL thumbnail jika tersedia.
 */
export async function saveCustomPhoto(photo, superadminToken = '') {
  const mediaType = photo.mediaType ?? 'image'
  const thumbBlob =
    photo.thumbBlob instanceof Blob
      ? photo.thumbBlob
      : photo.blob instanceof Blob
        ? await createMediaThumbnail(photo.blob, mediaType)
        : null

  if (photo.blob instanceof Blob) {
    try {
      const serverItem = await uploadMediaToServer(photo, thumbBlob, superadminToken)
      if (serverItem) {
        return serverItem
      }
    } catch {
      // Lanjut ke penyimpanan browser cadangan jika server tidak aktif
    }
  }

  const dbRecord = {
    id: photo.id,
    title: photo.title,
    caption: photo.caption,
    date: photo.date,
    mediaType,
    durationSeconds: photo.durationSeconds ?? null,
    fileHash: photo.fileHash ?? null,
    isCustom: true,
    createdAt: photo.createdAt ?? Date.now(),
    ...(photo.blob instanceof Blob ? { blob: photo.blob } : { src: photo.src }),
    ...(thumbBlob instanceof Blob ? { thumbBlob } : {}),
  }

  try {
    const db = await openGalleryDB()
    await new Promise((resolve, reject) => {
      const tx = db.transaction(PHOTOS_STORE, 'readwrite')
      tx.objectStore(PHOTOS_STORE).put(dbRecord)
      tx.oncomplete = () => {
        db.close()
        resolve()
      }
      tx.onerror = () => {
        db.close()
        reject(tx.error)
      }
    })
  } catch {
    if (typeof photo.src === 'string' && !photo.src.startsWith('blob:')) {
      writeLocalFallback((current) => ({
        ...current,
        customPhotos: [...current.customPhotos.filter((item) => item.id !== dbRecord.id), photo],
      }))
    }
  }

  if (thumbBlob instanceof Blob) {
    return {
      ...photo,
      thumbSrc: URL.createObjectURL(thumbBlob),
    }
  }
  return null
}

/**
 * Memperbarui data foto/video (judul, keterangan, atau file baru) di server lokal maupun IndexedDB.
 */
export async function updatePersistedPhoto(photo, superadminToken = '') {
  if (photo?.blob instanceof Blob) {
    return saveCustomPhoto(photo, superadminToken)
  }

  try {
    const response = await fetch(`/api/gallery/${encodeURIComponent(photo.id)}`, {
      method: 'PATCH',
      headers: buildAuthHeaders(superadminToken, { 'Content-Type': 'application/json' }),
      body: JSON.stringify({
        title: photo.title,
        caption: photo.caption,
        date: photo.date,
        mediaType: photo.mediaType ?? 'image',
        durationSeconds: photo.durationSeconds ?? null,
        fileHash: photo.fileHash ?? null,
        src: typeof photo.src === 'string' && !photo.src.startsWith('blob:') ? photo.src : '',
      }),
    })
    if (response.ok) {
      const data = await response.json()
      if (data?.item) {
        return attachTokensToRecord(data.item, superadminToken)
      }
    }
  } catch {
    // Lanjut perbarui di IndexedDB bila server lokal sedang tidak berjalan
  }

  try {
    const db = await openGalleryDB()
    await new Promise((resolve, reject) => {
      const tx = db.transaction(PHOTOS_STORE, 'readwrite')
      const store = tx.objectStore(PHOTOS_STORE)
      const getReq = store.get(photo.id)
      getReq.onsuccess = () => {
        const existing = getReq.result
        const mergedRecord = existing
          ? {
              ...existing,
              title: photo.title,
              caption: photo.caption,
              date: photo.date,
            }
          : {
              id: photo.id,
              title: photo.title,
              caption: photo.caption,
              date: photo.date,
              mediaType: photo.mediaType ?? 'image',
              durationSeconds: photo.durationSeconds ?? null,
              fileHash: photo.fileHash ?? null,
              src: typeof photo.src === 'string' && !photo.src.startsWith('blob:') ? photo.src : '',
              isCustom: true,
              createdAt: photo.createdAt ?? Date.now(),
            }
        store.put(mergedRecord)
      }
      tx.oncomplete = () => {
        db.close()
        resolve()
      }
      tx.onerror = () => {
        db.close()
        reject(tx.error)
      }
    })
  } catch {
    writeLocalFallback((current) => ({
      ...current,
      customPhotos: [
        ...current.customPhotos.filter((item) => item.id !== photo.id),
        {
          id: photo.id,
          title: photo.title,
          caption: photo.caption,
          date: photo.date,
          mediaType: photo.mediaType ?? 'image',
          src: photo.src,
        },
      ],
    }))
  }

  return null
}

/**
 * Menghapus foto/video dari server lokal maupun IndexedDB cadangan.
 */
export async function deletePersistedPhoto(photoId, isCustomPhoto, superadminToken = '') {
  try {
    await fetch(
      `/api/gallery/${encodeURIComponent(photoId)}?isCustom=${isCustomPhoto ? '1' : '0'}`,
      {
        method: 'DELETE',
        headers: buildAuthHeaders(superadminToken),
      }
    )
  } catch {
    // Abaikan jika server lokal sedang tidak berjalan
  }

  await deleteIndexedDbPhoto(photoId, isCustomPhoto)
}
