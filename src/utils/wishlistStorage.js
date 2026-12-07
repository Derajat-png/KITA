const WISHLIST_STORAGE_KEY = 'anniversary-wishlist-v1'

export const DEFAULT_WISHLIST_ITEMS = [
  {
    id: 'wish-1',
    title: 'Nonton sunset berdua di pantai',
    note: 'Duduk santai sampai langit berubah jingga.',
    category: 'Jalan-Jalan',
    completed: false,
    createdAt: 1,
  },
  {
    id: 'wish-2',
    title: 'Photobox bareng lagi pakai gaya lucu',
    note: 'Nambah koleksi kenangan baru buat ditaruh di galeri.',
    category: 'Impian',
    completed: false,
    createdAt: 2,
  },
  {
    id: 'wish-3',
    title: 'Kulineran malam bareng',
    note: 'Cari jajanan enak sambil cerita hal random.',
    category: 'Makanan',
    completed: false,
    createdAt: 3,
  },
]

function readLocalWishlist() {
  try {
    const raw = window.localStorage.getItem(WISHLIST_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : null
  } catch {
    return null
  }
}

function writeLocalWishlist(items) {
  try {
    window.localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(items))
  } catch {
    // Abaikan jika localStorage penuh
  }
}

/**
 * Mengambil daftar Wishlist dari server lokal (jika aktif) atau localStorage browser.
 */
export async function loadWishlistItems(superadminToken = '') {
  try {
    const headers = superadminToken ? { 'x-superadmin-token': superadminToken } : undefined
    const response = await fetch('/api/wishlist', { headers })
    if (response.ok) {
      const data = await response.json()
      if (Array.isArray(data?.items)) {
        writeLocalWishlist(data.items)
        return data.items
      }
      const localItems = readLocalWishlist() ?? DEFAULT_WISHLIST_ITEMS
      await saveWishlistItems(localItems, superadminToken)
      return localItems
    }
  } catch {
    // Lanjut ke penyimpanan browser bila server lokal tidak aktif
  }

  return readLocalWishlist() ?? DEFAULT_WISHLIST_ITEMS
}

/**
 * Menyimpan seluruh perubahan daftar Wishlist ke server lokal dan localStorage.
 */
export async function saveWishlistItems(items, superadminToken = '') {
  writeLocalWishlist(items)
  try {
    const headers = {
      'Content-Type': 'application/json',
      ...(superadminToken ? { 'x-superadmin-token': superadminToken } : {}),
    }
    await fetch('/api/wishlist', {
      method: 'PUT',
      headers,
      body: JSON.stringify({ items }),
    })
  } catch {
    // Abaikan bila server lokal tidak aktif
  }
}
