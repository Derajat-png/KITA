const SCHEDULE_STORAGE_KEY = 'anniversary-play-schedule-v1'

const DEFAULT_SCHEDULES = [
  {
    id: 'plan-1',
    title: 'Coffee Date & Ngobrol Santai',
    date: '2026-12-13',
    time: '16:00',
  },
  {
    id: 'plan-2',
    title: 'Photobox & Jalan Sore',
    date: '2026-12-27',
    time: '15:30',
  },
  {
    id: 'plan-3',
    title: 'Rayain Anniversary 6 Januari',
    date: '2027-01-06',
    time: '19:00',
  },
]

/**
 * Memuat daftar schedule rencana maen dari localStorage agar tetap tersimpan
 * meski browser ditutup dan dibuka kembali.
 */
export function loadPlaySchedules() {
  try {
    if (typeof window === 'undefined') return DEFAULT_SCHEDULES
    const raw = window.localStorage.getItem(SCHEDULE_STORAGE_KEY)
    if (!raw) return DEFAULT_SCHEDULES
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : DEFAULT_SCHEDULES
  } catch {
    return DEFAULT_SCHEDULES
  }
}

/**
 * Menyimpan daftar schedule rencana maen ke localStorage.
 */
export function savePlaySchedules(schedules) {
  try {
    if (typeof window === 'undefined') return
    window.localStorage.setItem(SCHEDULE_STORAGE_KEY, JSON.stringify(schedules))
  } catch {
    // Abaikan jika penyimpanan browser diblokir
  }
}
