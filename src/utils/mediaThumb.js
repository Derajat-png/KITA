/**
 * Membuat thumbnail JPEG ringan (~520px) dari file foto atau video
 * agar grid galeri tidak berat memuat banyak foto resolusi tinggi atau decoder video sekaligus.
 */
export async function createMediaThumbnail(blob, mediaType = 'image', maxWidth = 520) {
  if (!(blob instanceof Blob) || typeof document === 'undefined') {
    return null
  }

  const objectUrl = URL.createObjectURL(blob)

  try {
    if (mediaType === 'video') {
      return await captureVideoFrame(objectUrl, maxWidth)
    }
    return await captureImageThumbnail(objectUrl, maxWidth)
  } catch {
    return null
  } finally {
    URL.revokeObjectURL(objectUrl)
  }
}

function exportCanvasJpeg(source, srcWidth, srcHeight, maxWidth) {
  return new Promise((resolve) => {
    if (!srcWidth || !srcHeight) {
      resolve(null)
      return
    }

    const scale = srcWidth > maxWidth ? maxWidth / srcWidth : 1
    const width = Math.max(1, Math.round(srcWidth * scale))
    const height = Math.max(1, Math.round(srcHeight * scale))

    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    if (!ctx) {
      resolve(null)
      return
    }

    ctx.drawImage(source, 0, 0, width, height)
    canvas.toBlob(
      (jpegBlob) => {
        resolve(jpegBlob ?? null)
      },
      'image/jpeg',
      0.78
    )
  })
}

function captureImageThumbnail(objectUrl, maxWidth) {
  return new Promise((resolve) => {
    const img = new Image()
    img.onload = async () => {
      const thumb = await exportCanvasJpeg(
        img,
        img.naturalWidth || img.width,
        img.naturalHeight || img.height,
        maxWidth
      )
      resolve(thumb)
    }
    img.onerror = () => resolve(null)
    img.src = objectUrl
  })
}

function captureVideoFrame(objectUrl, maxWidth) {
  return new Promise((resolve) => {
    const video = document.createElement('video')
    let settled = false

    const finish = (result) => {
      if (settled) return
      settled = true
      window.clearTimeout(timeoutId)
      video.removeAttribute('src')
      video.load()
      resolve(result)
    }

    const timeoutId = window.setTimeout(() => finish(null), 4000)

    video.muted = true
    video.playsInline = true
    video.preload = 'metadata'

    video.onloadedmetadata = () => {
      const seekTarget =
        Number.isFinite(video.duration) && video.duration > 0
          ? Math.min(0.6, video.duration * 0.1)
          : 0.1
      try {
        video.currentTime = seekTarget
      } catch {
        // Jika browser belum bisa seek saat metadata, tunggu loadeddata
      }
    }

    video.onseeked = async () => {
      const thumb = await exportCanvasJpeg(
        video,
        video.videoWidth,
        video.videoHeight,
        maxWidth
      )
      finish(thumb)
    }

    video.onloadeddata = async () => {
      if (video.currentTime === 0 && video.videoWidth > 0) {
        const thumb = await exportCanvasJpeg(
          video,
          video.videoWidth,
          video.videoHeight,
          maxWidth
        )
        finish(thumb)
      }
    }

    video.onerror = () => finish(null)
    video.src = objectUrl
  })
}
