const FULL_HASH_MAX_BYTES = 15 * 1024 * 1024
const SAMPLE_BYTES = 64 * 1024

function bytesToHex(buffer) {
  const bytes = new Uint8Array(buffer)
  let hex = ''
  for (let i = 0; i < bytes.length; i += 1) {
    hex += bytes[i].toString(16).padStart(2, '0')
  }
  return hex
}

function fallbackHashBytes(bytes) {
  let h1 = 0x811c9dc5
  let h2 = 0x9e3779b9
  for (let i = 0; i < bytes.length; i += 1) {
    h1 ^= bytes[i]
    h1 = Math.imul(h1, 0x01000193) >>> 0
    h2 ^= bytes[i] + i
    h2 = Math.imul(h2, 0x85ebca6b) >>> 0
  }
  return `${h1.toString(16).padStart(8, '0')}${h2.toString(16).padStart(8, '0')}`
}

async function digestBytes(bytes) {
  if (typeof crypto !== 'undefined' && crypto.subtle?.digest) {
    const digest = await crypto.subtle.digest('SHA-256', bytes)
    return bytesToHex(digest)
  }
  return fallbackHashBytes(bytes)
}

/**
 * Menghasilkan sidik jari unik berdasarkan isi file (bukan nama file)
 * sehingga foto atau video yang sama persis selalu terdeteksi sebagai duplikat.
 */
export async function computeMediaFingerprint(blob) {
  if (!(blob instanceof Blob)) return ''

  let sampleBuffer
  if (blob.size <= FULL_HASH_MAX_BYTES) {
    sampleBuffer = await blob.arrayBuffer()
  } else {
    const midStart = Math.max(0, Math.floor(blob.size / 2) - Math.floor(SAMPLE_BYTES / 2))
    const tailStart = Math.max(0, blob.size - SAMPLE_BYTES)
    const composite = new Blob([
      blob.slice(0, SAMPLE_BYTES),
      blob.slice(midStart, midStart + SAMPLE_BYTES),
      blob.slice(tailStart, blob.size),
    ])
    sampleBuffer = await composite.arrayBuffer()
  }

  const digest = await digestBytes(new Uint8Array(sampleBuffer))
  return `${blob.size}-${digest}`
}
