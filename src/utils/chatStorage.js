const CHAT_STORAGE_KEY = 'anniversary-guestbook-chat-v1'
const CHAT_NAME_KEY = 'anniversary-guestbook-name-v1'

function readLocalChat() {
  try {
    const raw = window.localStorage.getItem(CHAT_STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function writeLocalChat(messages) {
  try {
    window.localStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(messages))
  } catch {
    // Abaikan jika localStorage penuh
  }
}

export function getSavedChatAuthorName() {
  try {
    return window.localStorage.getItem(CHAT_NAME_KEY) || ''
  } catch {
    return ''
  }
}

export function saveChatAuthorName(name) {
  try {
    if (name) {
      window.localStorage.setItem(CHAT_NAME_KEY, name)
    }
  } catch {
    // Abaikan jika localStorage tidak tersedia
  }
}

/**
 * Mengambil riwayat chat pengunjung dari server lokal (jika aktif) atau localStorage.
 */
export async function loadChatMessages(superadminToken = '') {
  try {
    const headers = superadminToken ? { 'x-superadmin-token': superadminToken } : undefined
    const response = await fetch('/api/chat', { headers, cache: 'no-store' })
    if (response.ok) {
      const data = await response.json()
      if (Array.isArray(data?.messages)) {
        const sorted = [...data.messages].sort((a, b) => (a.createdAt ?? 0) - (b.createdAt ?? 0))
        writeLocalChat(sorted)
        return sorted
      }
    }
  } catch {
    // Lanjut ke penyimpanan browser bila server lokal tidak aktif
  }

  return readLocalChat().sort((a, b) => (a.createdAt ?? 0) - (b.createdAt ?? 0))
}

/**
 * Mengirim dan menyimpan pesan chat baru ke server lokal dan localStorage browser.
 */
export async function addChatMessage({ name, message }, superadminToken = '') {
  const newItem = {
    id: `chat-${Date.now()}`,
    name: String(name ?? '').trim().slice(0, 60),
    message: String(message ?? '').trim().slice(0, 600),
    createdAt: Date.now(),
  }

  const nextLocal = [...readLocalChat(), newItem]
  writeLocalChat(nextLocal)
  saveChatAuthorName(newItem.name)

  try {
    const headers = {
      'Content-Type': 'application/json',
      ...(superadminToken ? { 'x-superadmin-token': superadminToken } : {}),
    }
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers,
      body: JSON.stringify(newItem),
    })
    if (response.ok) {
      const data = await response.json()
      if (Array.isArray(data?.messages)) {
        writeLocalChat(data.messages)
        return data.messages
      }
    }
  } catch {
    // Tetap kembalikan daftar lokal bila server lokal tidak aktif
  }

  return nextLocal
}

/**
 * Menghapus salah satu pesan chat dari server lokal maupun localStorage.
 */
export async function deleteChatMessage(messageId, superadminToken = '') {
  const nextLocal = readLocalChat().filter((item) => item.id !== messageId)
  writeLocalChat(nextLocal)

  try {
    const headers = superadminToken ? { 'x-superadmin-token': superadminToken } : undefined
    await fetch(`/api/chat/${encodeURIComponent(messageId)}`, {
      method: 'DELETE',
      headers,
    })
  } catch {
    // Abaikan bila server lokal tidak aktif
  }

  return nextLocal
}
