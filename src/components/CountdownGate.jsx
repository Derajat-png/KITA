import { useEffect, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { CalendarClock, Eye, EyeOff, Heart, KeyRound, Lock, ShieldCheck, X } from 'lucide-react'
import {
  ANNIV_UNLOCK_DATE,
  getCountdownToUnlock,
  getTrustedNowMs,
  padTwo,
  verifySuperadminUnlock,
} from '../utils/countdown'
import { CuteStickers, KittyHeartSticker, RibbonBowSticker } from './CuteStickers'

const INDONESIAN_DATE_FORMAT = new Intl.DateTimeFormat('id-ID', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
})

/**
 * Halaman gerbang hitung mundur yang ditampilkan sebelum amplop.
 * Mengunci pembukaan surat dan dashboard sampai tepat tanggal 6 Januari 2027 pukul 00:00,
 * kecuali dibuka lebih awal oleh Superadmin menggunakan sandi yang terverifikasi ketat.
 */
export function CountdownGate({ onUnlock, serverClockAnchor = null }) {
  const prefersReducedMotion = useReducedMotion()
  const unlockAtMs = serverClockAnchor?.unlockAtMs ?? ANNIV_UNLOCK_DATE.getTime()

  const [remaining, setRemaining] = useState(() =>
    getCountdownToUnlock(getTrustedNowMs(serverClockAnchor), unlockAtMs)
  )
  const [todayLabel, setTodayLabel] = useState(() =>
    INDONESIAN_DATE_FORMAT.format(new Date(getTrustedNowMs(serverClockAnchor)))
  )
  const [shakeTick, setShakeTick] = useState(0)
  const [showLockReminder, setShowLockReminder] = useState(false)

  // State pop-up akses Superadmin (dengan verifikasi hash/server dan batas percobaan)
  const [isAdminModalOpen, setIsAdminModalOpen] = useState(false)
  const [passcode, setPasscode] = useState('')
  const [showPasscode, setShowPasscode] = useState(false)
  const [isVerifying, setIsVerifying] = useState(false)
  const [adminError, setAdminError] = useState('')
  const [clientFailedCount, setClientFailedCount] = useState(0)
  const [cooldownUntilMs, setCooldownUntilMs] = useState(0)
  const [cooldownSeconds, setCooldownSeconds] = useState(0)

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      const trustedNow = getTrustedNowMs(serverClockAnchor)
      const next = getCountdownToUnlock(trustedNow, unlockAtMs)
      setRemaining(next)
      setTodayLabel(INDONESIAN_DATE_FORMAT.format(new Date(trustedNow)))

      if (next.isUnlocked) {
        window.clearInterval(intervalId)
        onUnlock?.({ mode: 'time', token: '' })
      }
    }, 1000)

    return () => window.clearInterval(intervalId)
  }, [onUnlock, serverClockAnchor, unlockAtMs])

  useEffect(() => {
    if (!cooldownUntilMs) return undefined

    const timerId = window.setInterval(() => {
      const leftMs = Math.max(0, cooldownUntilMs - Date.now())
      const leftSec = Math.ceil(leftMs / 1000)
      setCooldownSeconds(leftSec)
      if (leftSec <= 0) {
        window.clearInterval(timerId)
        setCooldownUntilMs(0)
        setAdminError('')
      }
    }, 500)

    return () => window.clearInterval(timerId)
  }, [cooldownUntilMs])

  useEffect(() => {
    if (!isAdminModalOpen) return
    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !isVerifying) {
        setIsAdminModalOpen(false)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isAdminModalOpen, isVerifying])

  const handleLockedPress = () => {
    setShowLockReminder(true)
    setShakeTick((prev) => prev + 1)
  }

  const openAdminModal = () => {
    setPasscode('')
    setShowPasscode(false)
    if (cooldownSeconds <= 0) {
      setAdminError('')
    }
    setIsAdminModalOpen(true)
  }

  const handleAdminSubmit = async (event) => {
    event.preventDefault()
    if (isVerifying) return

    if (cooldownSeconds > 0) {
      setAdminError(`Terlalu banyak percobaan salah. Tunggu ${cooldownSeconds} detik.`)
      return
    }

    setIsVerifying(true)
    setAdminError('')
    const result = await verifySuperadminUnlock(passcode)
    setIsVerifying(false)

    if (result.ok) {
      setClientFailedCount(0)
      setCooldownUntilMs(0)
      setCooldownSeconds(0)
      setPasscode('')
      setIsAdminModalOpen(false)
      onUnlock?.({ mode: 'superadmin', token: result.token ?? '' })
      return
    }

    if (result.retryAfterSeconds > 0) {
      setCooldownSeconds(result.retryAfterSeconds)
      setCooldownUntilMs(Date.now() + result.retryAfterSeconds * 1000)
      setAdminError(result.error)
      return
    }

    const nextCount = clientFailedCount + 1
    if (nextCount >= 5) {
      setClientFailedCount(0)
      setCooldownSeconds(30)
      setCooldownUntilMs(Date.now() + 30_000)
      setAdminError('Terlalu banyak percobaan salah. Tunggu 30 detik.')
    } else {
      setClientFailedCount(nextCount)
      setAdminError(result.error || 'Sandi superadmin tidak cocok.')
    }
  }

  const timeUnits = [
    { label: 'Hari', value: remaining.days },
    { label: 'Jam', value: padTwo(remaining.hours) },
    { label: 'Menit', value: padTwo(remaining.minutes) },
    { label: 'Detik', value: padTwo(remaining.seconds) },
  ]

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: prefersReducedMotion ? 0.2 : 0.45 } }}
      className="relative flex min-h-svh w-full items-center justify-center overflow-hidden bg-[radial-gradient(circle_at_center,#F7F2E9_0%,#EBE2D3_100%)] px-5 py-10 text-[#2B211E]"
    >
      <CuteStickers variant="intro" />

      <motion.section
        aria-label="Hitung mundur pembukaan surat 6 Januari"
        initial={{ opacity: 0, y: prefersReducedMotion ? 0 : 16, scale: prefersReducedMotion ? 1 : 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: prefersReducedMotion ? 0.2 : 0.5, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-20 w-full max-w-xl rounded-[24px] border border-[#E2D9CC] bg-[#FFFDF9] p-6 text-center shadow-[0_26px_60px_-14px_rgba(58,44,32,0.22),0_8px_24px_-6px_rgba(58,44,32,0.1)] sm:p-10"
      >
        <KittyHeartSticker className="pointer-events-none absolute -left-3 -top-5 h-14 w-14 -rotate-12 sm:-left-5 sm:-top-6 sm:h-16 sm:w-16" />
        <RibbonBowSticker className="pointer-events-none absolute -right-3 -top-4 h-12 w-14 rotate-12 sm:-right-4 sm:-top-5 sm:h-14 sm:w-16" />

        {/* Lencana status terkunci */}
        <div className="inline-flex items-center gap-2 rounded-full border border-[#D9A7B2] bg-[#FDF2F3] px-3.5 py-1.5 text-[11px] font-semibold tracking-wider text-[#9B2D20] uppercase">
          <Lock className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Terkunci Hingga 6 Januari {remaining.targetYear}</span>
        </div>

        <h1 className="mt-4 font-serif text-3xl font-bold tracking-tight text-[#2B211E] sm:text-4xl">
          Menuju 6 Januari {remaining.targetYear}
        </h1>

        <p className="mx-auto mt-2.5 max-w-md text-sm leading-relaxed text-[#6E6560]">
          Amplop dan semua kenangan di dalamnya belum bisa dibuka sebelum tanggal{' '}
          <strong className="font-semibold text-[#2B211E]">6 Januari {remaining.targetYear}</strong>.
          Jika waktu belum tiba, akses hanya dibuka dengan kode superadmin.
        </p>

        {/* Kotak hitung mundur real-time */}
        <div aria-live="polite" className="mt-7 grid grid-cols-4 gap-2.5 sm:gap-4">
          {timeUnits.map((unit) => (
            <div
              key={unit.label}
              className="rounded-2xl border border-[#E7DCD0] bg-[#FAF6F0] px-2 py-3.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.8)] sm:px-3 sm:py-4"
            >
              <p className="font-serif text-2xl font-bold tracking-tight text-[#9B2D20] tabular-nums sm:text-4xl">
                {unit.value}
              </p>
              <p className="mt-1 text-[10px] font-semibold tracking-[0.18em] text-[#6E6560] uppercase sm:text-[11px]">
                {unit.label}
              </p>
            </div>
          ))}
        </div>

        {/* Info tanggal sekarang dan target buka */}
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2 text-xs text-[#6E6560]">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F5F1EA] px-3 py-1">
            <CalendarClock className="h-3.5 w-3.5 text-[#9B2D20]" aria-hidden="true" />
            <span>Sekarang: {todayLabel}</span>
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F5F1EA] px-3 py-1">
            <Heart className="h-3.5 w-3.5 fill-current text-[#9B2D20]" aria-hidden="true" />
            <span>Dibuka: 6 Januari {remaining.targetYear}, 00:00</span>
          </span>
        </div>

        {/* Tombol terkunci yang bergetar lembut jika dicoba dibuka sebelum waktunya */}
        <motion.button
          key={shakeTick}
          type="button"
          onClick={handleLockedPress}
          animate={
            shakeTick > 0 && !prefersReducedMotion
              ? { x: [0, -7, 7, -5, 5, -2, 0] }
              : { x: 0 }
          }
          transition={{ duration: 0.38 }}
          className="mt-7 inline-flex w-full cursor-not-allowed items-center justify-center gap-2 rounded-full border border-[#D9A7B2] bg-[#F1EEE8] px-6 py-3 text-sm font-medium text-[#9B2D20]/90 shadow-xs transition hover:bg-[#EAE3D7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B2D20]"
        >
          <Lock className="h-4 w-4" aria-hidden="true" />
          <span>Amplop Masih Terkunci</span>
        </motion.button>

        <AnimatePresence>
          {showLockReminder && (
            <motion.p
              role="status"
              initial={{ opacity: 0, y: prefersReducedMotion ? 0 : 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="mt-3 text-xs font-medium text-[#9B2D20]"
            >
              Belum waktunya dibuka. Harap tunggu hingga 6 Januari {remaining.targetYear}
            </motion.p>
          )}
        </AnimatePresence>
      </motion.section>

      {/* Tombol akses khusus Superadmin di pojok kanan bawah */}
      <button
        type="button"
        onClick={openAdminModal}
        aria-label="Masuk sebagai Superadmin"
        className="fixed bottom-4 right-4 z-30 inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#E2D9CC]/90 bg-[#FFFDF9]/90 px-3 py-1.5 text-[11px] font-medium text-[#6E6560] shadow-xs transition hover:border-[#9B2D20]/40 hover:text-[#9B2D20] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B2D20] sm:bottom-6 sm:right-6"
      >
        <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Superadmin</span>
      </button>

      {/* Pop-up login Superadmin untuk membuka sebelum tanggal 6 Januari */}
      <AnimatePresence>
        {isAdminModalOpen && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="superadmin-modal-title"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={() => !isVerifying && setIsAdminModalOpen(false)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F1815]/75 p-4"
          >
            <motion.form
              onSubmit={handleAdminSubmit}
              initial={{ scale: prefersReducedMotion ? 1 : 0.94, opacity: 0, y: 8 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: prefersReducedMotion ? 1 : 0.96, opacity: 0, y: 6 }}
              transition={{ duration: 0.2 }}
              onClick={(event) => event.stopPropagation()}
              className="w-full max-w-sm rounded-[22px] border border-[#E7DCD0] bg-[#FFFDF9] p-6 text-left shadow-2xl"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F9E8E6] text-[#9B2D20]">
                    <ShieldCheck className="h-4.5 w-4.5" aria-hidden="true" />
                  </span>
                  <div>
                    <h2
                      id="superadmin-modal-title"
                      className="font-serif text-lg font-bold text-[#2B211E]"
                    >
                      Akses Superadmin
                    </h2>
                    <p className="text-[11px] text-[#6E6560]">
                      Buka amplop lebih awal sebelum jadwal.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={isVerifying}
                  onClick={() => setIsAdminModalOpen(false)}
                  aria-label="Tutup pop-up superadmin"
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-[#F1EEE8] text-[#6E6560] transition hover:bg-[#EAE3D7] hover:text-[#2B211E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B2D20] disabled:opacity-50"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <div className="mt-5">
                <label
                  htmlFor="superadmin-passcode-input"
                  className="mb-1.5 block text-xs font-semibold text-[#2B211E]"
                >
                  Sandi Superadmin
                </label>
                <div className="relative">
                  <input
                    id="superadmin-passcode-input"
                    type={showPasscode ? 'text' : 'password'}
                    value={passcode}
                    disabled={isVerifying || cooldownSeconds > 0}
                    onChange={(event) => {
                      setPasscode(event.target.value)
                      if (adminError) setAdminError('')
                    }}
                    placeholder="Masukkan sandi superadmin"
                    autoComplete="off"
                    autoFocus
                    className="w-full rounded-xl border border-[#DFD5C7] bg-white px-3.5 py-2.5 pr-10 text-sm text-[#2B211E] placeholder-[#A89E96] focus:border-[#9B2D20] focus:outline-none focus:ring-2 focus:ring-[#9B2D20]/20 disabled:bg-[#F5F1EA]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPasscode((prev) => !prev)}
                    aria-label={showPasscode ? 'Sembunyikan sandi' : 'Lihat sandi'}
                    className="absolute right-2.5 top-1/2 flex h-7 w-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-[#6E6560] hover:bg-[#F5F1EA] hover:text-[#2B211E]"
                  >
                    {showPasscode ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              {(adminError || cooldownSeconds > 0) && (
                <p role="alert" className="mt-2.5 text-xs font-medium text-[#9B2D20]">
                  {cooldownSeconds > 0
                    ? `Terlalu banyak percobaan salah. Tunggu ${cooldownSeconds} detik.`
                    : adminError}
                </p>
              )}

              <div className="mt-5 flex items-center justify-end gap-2">
                <button
                  type="button"
                  disabled={isVerifying}
                  onClick={() => setIsAdminModalOpen(false)}
                  className="cursor-pointer rounded-full bg-[#F1EEE8] px-4 py-2 text-xs font-medium text-[#6E6560] transition hover:bg-[#EAE3D7] hover:text-[#2B211E] disabled:opacity-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isVerifying || cooldownSeconds > 0}
                  className="cursor-pointer rounded-full bg-[#9B2D20] px-5 py-2 text-xs font-medium text-[#FDF9F3] shadow-sm transition hover:bg-[#862419] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isVerifying ? 'Memeriksa...' : 'Buka Sekarang'}
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}

export default CountdownGate
