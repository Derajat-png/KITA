/**
 * Tanggal pembukaan surat & kenangan berikutnya (6 Januari 2027 pukul 00:00:00 waktu lokal).
 */
export const ANNIV_UNLOCK_DATE = new Date(2027, 0, 6, 0, 0, 0, 0)

/**
 * Hash SHA-256 sandi Superadmin (sandi asli tidak disimpan dalam bentuk teks di browser).
 */
const SUPERADMIN_PASSCODE_SHA256 =
  '9928d6bff134b9759400f372057b299970f1b647fe28b1c808d4294cca95de45'

// Jangkar waktu monotonik agar manipulasi jam saat tab terbuka tidak mudah mengelabui timer
const INITIAL_WALL_MS = Date.now()
const INITIAL_PERF_MS = typeof performance !== 'undefined' ? performance.now() : 0

export function padTwo(value) {
  return String(value).padStart(2, '0')
}

export function getTrustedNowMs(serverClockAnchor = null) {
  const perfNow = typeof performance !== 'undefined' ? performance.now() : 0
  if (serverClockAnchor && typeof serverClockAnchor.serverNowMs === 'number') {
    const elapsed = Math.max(0, perfNow - serverClockAnchor.syncedPerfMs)
    return serverClockAnchor.serverNowMs + elapsed
  }
  const elapsed = Math.max(0, perfNow - INITIAL_PERF_MS)
  return INITIAL_WALL_MS + elapsed
}

export function isBeforeAnnivUnlock(nowMs = getTrustedNowMs(), unlockAtMs = ANNIV_UNLOCK_DATE.getTime()) {
  return nowMs < unlockAtMs
}

export function getCountdownToUnlock(
  nowMs = getTrustedNowMs(),
  unlockAtMs = ANNIV_UNLOCK_DATE.getTime()
) {
  const diffMs = Math.max(0, unlockAtMs - nowMs)
  const totalSeconds = Math.floor(diffMs / 1000)

  return {
    isUnlocked: diffMs === 0,
    targetYear: new Date(unlockAtMs).getFullYear(),
    days: Math.floor(totalSeconds / 86400),
    hours: Math.floor((totalSeconds % 86400) / 3600),
    minutes: Math.floor((totalSeconds % 3600) / 60),
    seconds: totalSeconds % 60,
  }
}

export async function fetchServerLockStatus() {
  const controller = new AbortController()
  const timerId = window.setTimeout(() => controller.abort(), 2500)
  try {
    const response = await fetch('/api/lock-status', {
      cache: 'no-store',
      signal: controller.signal,
    })
    if (!response.ok) return null
    const data = await response.json()
    if (typeof data?.serverNowMs !== 'number') return null
    return {
      serverNowMs: data.serverNowMs,
      unlockAtMs: typeof data.unlockAtMs === 'number' ? data.unlockAtMs : ANNIV_UNLOCK_DATE.getTime(),
      isTimeUnlocked: Boolean(data.isTimeUnlocked),
      syncedPerfMs: typeof performance !== 'undefined' ? performance.now() : 0,
    }
  } catch {
    return null
  } finally {
    window.clearTimeout(timerId)
  }
}

async function sha256Hex(value) {
  if (typeof crypto === 'undefined' || !crypto.subtle?.digest) {
    return ''
  }
  const encoded = new TextEncoder().encode(String(value ?? ''))
  const buffer = await crypto.subtle.digest('SHA-256', encoded)
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

/**
 * Memverifikasi sandi Superadmin ke server terlebih dahulu (dengan pembatasan percobaan),
 * lalu memakai verifikasi hash SHA-256 bila berjalan dalam mode statis tanpa server.
 */
export async function verifySuperadminUnlock(rawPasscode) {
  const passcode = String(rawPasscode ?? '').trim()
  if (!passcode) {
    return { ok: false, error: 'Masukkan sandi superadmin terlebih dahulu.' }
  }

  try {
    const response = await fetch('/api/superadmin/unlock', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ passcode }),
    })

    if (response.status !== 404) {
      const data = await response.json().catch(() => ({}))
      if (response.ok && data?.ok) {
        return { ok: true, token: data.token ?? '' }
      }
      return {
        ok: false,
        error: data?.error || 'Sandi superadmin tidak cocok.',
        retryAfterSeconds: data?.retryAfterSeconds ?? 0,
      }
    }
  } catch {
    // Jika server lokal tidak berjalan (mode hosting statis), lanjut verifikasi hash SHA-256
  }

  const actualHash = await sha256Hex(passcode)
  if (actualHash && actualHash === SUPERADMIN_PASSCODE_SHA256) {
    return { ok: true, token: '' }
  }
  return { ok: false, error: 'Sandi superadmin tidak cocok.' }
}

export async function revokeSuperadminToken(token) {
  if (!token) return
  try {
    await fetch('/api/superadmin/lock', {
      method: 'POST',
      headers: { 'x-superadmin-token': token },
    })
  } catch {
    // Abaikan jika server lokal tidak aktif
  }
}

/**
 * Menghitung sisa waktu menuju tanggal 6 Januari berikutnya secara real-time.
 */
export function getCountdownToJan6(now = new Date()) {
  const year = now.getFullYear()
  const isTodayJan6 = now.getMonth() === 0 && now.getDate() === 6

  if (isTodayJan6) {
    return {
      targetYear: year,
      isToday: true,
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
    }
  }

  let target = new Date(year, 0, 6, 0, 0, 0, 0)
  if (now >= target) {
    target = new Date(year + 1, 0, 6, 0, 0, 0, 0)
  }

  const diffMs = Math.max(0, target.getTime() - now.getTime())
  const totalSeconds = Math.floor(diffMs / 1000)

  return {
    targetYear: target.getFullYear(),
    isToday: false,
    days: Math.floor(totalSeconds / 86400),
    hours: Math.floor((totalSeconds % 86400) / 3600),
    minutes: Math.floor((totalSeconds % 3600) / 60),
    seconds: totalSeconds % 60,
  }
}
