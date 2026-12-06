import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from 'framer-motion'
import jakartaPhoto from '../assets/Jakarta.jpeg'
import jakarta2Photo from '../assets/Jakarta2.png'
import sbyPhoto from '../assets/Sby.jpeg'
import spotifyPhoto from '../assets/Spotify.jpeg'
import {
  CatPawSticker,
  CuteStickers,
  DaisySparkleSticker,
  KittyHeartSticker,
  RibbonBowSticker,
} from './CuteStickers'

/**
 * Pesan pembuka default pada kertas surat (mudah diganti lewat props).
 */
const DEFAULT_LETTER_CONTENT = {
  dateRange: '6 Januari 2025 – 6 Januari 2026',
  title: 'Happy Anniversary',
  preview: 'Terima kasih sudah mau bertahan sampai sejauh ini...',
  message:
    'Terima kasih sudah mau bertahan sampai sejauh ini. Aku bangga banget punya kamu dalam hidupku. Maaf kalau selama ini aku masih belum sepenuhnya memahami bagaimana cara kamu ingin dicintai, tapi aku akan terus belajar untuk itu. Terima kasih atas semua hal yang sudah kamu berikan, atas waktu, kasih sayang, dan kesabaran kamu. Jujur, aku bersyukur banget bisa memiliki kamu. Semoga kita bisa terus belajar, tumbuh, dan saling memperjuangkan satu sama lain. ❤️',
  photos: [
    { src: jakartaPhoto, alt: 'Kenangan kita berdua di Jakarta 1' },
    { src: jakarta2Photo, alt: 'Kenangan kita berdua di Jakarta 2' },
  ],
  quote: '“bumi luas sekali, tapi untungnya kita bertemu - 3726 MDPL”',
  signature: 'Dengan seluruh rasa sayang,',
}

/**
 * Titik-titik garis sobekan bergerigi di bagian atas amplop (y ≈ 54 dari 236).
 */
const TEAR_NODES = [
  [0, 54],
  [16, 50],
  [32, 57],
  [48, 51],
  [66, 56],
  [84, 50],
  [102, 57],
  [120, 51],
  [138, 56],
  [156, 50],
  [174, 57],
  [192, 51],
  [210, 56],
  [228, 50],
  [246, 57],
  [264, 51],
  [282, 56],
  [300, 50],
  [318, 57],
  [336, 51],
  [354, 56],
  [368, 52],
  [380, 55],
]

/**
 * Path flap melengkung khas amplop surat putih biasa.
 */
const CLASSIC_FLAP_PATH =
  'M 0 0 C 16 34, 46 56, 82 75 L 182 128 Q 190 132, 198 128 L 298 75 C 334 56, 364 34, 380 0 Z'

/**
 * Menghitung titik-titik garis sobek dari x=0 sampai x=tearX (mengikuti posisi kursor).
 */
function getTearSlicePoints(tearX) {
  const clampedX = Math.max(0, Math.min(380, tearX))
  if (clampedX === 0) return [[0, TEAR_NODES[0][1]]]

  const result = []
  for (let i = 0; i < TEAR_NODES.length - 1; i += 1) {
    const [x1, y1] = TEAR_NODES[i]
    const [x2, y2] = TEAR_NODES[i + 1]
    result.push([x1, y1])

    if (clampedX <= x2) {
      const ratio = x2 === x1 ? 0 : (clampedX - x1) / (x2 - x1)
      const interpY = y1 + (y2 - y1) * ratio
      result.push([clampedX, Number(interpY.toFixed(2))])
      return result
    }
  }

  result.push(TEAR_NODES[TEAR_NODES.length - 1])
  return result
}

/**
 * Menghitung sisa titik garis panduan sobekan yang belum dirobek (dari x=tearX sampai x=380).
 */
function getRemainingTearPoints(tearX) {
  const clampedX = Math.max(0, Math.min(380, tearX))
  if (clampedX >= 379.5) return []
  if (clampedX <= 0.5) return TEAR_NODES

  for (let i = 0; i < TEAR_NODES.length - 1; i += 1) {
    const [x1, y1] = TEAR_NODES[i]
    const [x2, y2] = TEAR_NODES[i + 1]

    if (clampedX <= x2) {
      const ratio = x2 === x1 ? 0 : (clampedX - x1) / (x2 - x1)
      const interpY = y1 + (y2 - y1) * ratio
      return [[clampedX, Number(interpY.toFixed(2))], ...TEAR_NODES.slice(i + 1)]
    }
  }

  return []
}

/**
 * Tahapan animasi amplop surat putih:
 * - 'idle'              : Amplop putih polos dengan gantungan love di ujung kiri robekan
 * - 'letter-ready'      : Amplop sudah dirobek; 2 kertas foto (Spotify & Sby) mengintip
 *                         di depan surat utama — klik masing-masing untuk membuangnya ke samping
 *                         sampai hanya surat utama yang tersisa untuk dibuka
 * - 'letter-rising'     : Surat utama meluncur keluar saat diklik
 * - 'letter-fullscreen' : Surat utama Happy Anniversary tampil penuh sebelum Dashboard
 * - 'exiting'           : Transisi halus menuju Dashboard
 */
export function EnvelopeIntro({
  onComplete,
  letterContent = DEFAULT_LETTER_CONTENT,
}) {
  const prefersReducedMotion = useReducedMotion()
  const [stage, setStage] = useState('idle')
  const [dismissedPapers, setDismissedPapers] = useState({ spotify: false, sby: false })
  const [tearProgress, setTearProgress] = useState(0)
  const [isDragging, setIsDragging] = useState(false)
  const [dragDirection, setDragDirection] = useState('right')
  const [charmNudgeKey, setCharmNudgeKey] = useState(0)
  const [typedText, setTypedText] = useState('')
  const [showSupportingText, setShowSupportingText] = useState(false)

  const envelopeRef = useRef(null)
  const charmHandleRef = useRef(null)
  const tearProgressRef = useRef(0)
  const dragStateRef = useRef({
    active: false,
    pointerId: null,
    startClientX: 0,
    maxMovedPx: 0,
  })
  const autoTearRafRef = useRef(null)
  const timersRef = useRef([])
  const hasCompletedRef = useRef(false)
  const tearCompletedRef = useRef(false)

  const clearAllTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id))
    timersRef.current = []
    if (autoTearRafRef.current) {
      window.cancelAnimationFrame(autoTearRafRef.current)
      autoTearRafRef.current = null
    }
  }

  const scheduleTimer = (fn, delayMs) => {
    const id = window.setTimeout(fn, delayMs)
    timersRef.current.push(id)
    return id
  }

  useEffect(() => {
    return () => clearAllTimers()
  }, [])

  // Memicu transisi keluar ke Dashboard sekali saja
  const finishIntro = () => {
    if (hasCompletedRef.current) return
    hasCompletedRef.current = true
    clearAllTimers()
    setStage('exiting')

    const exitDelay = prefersReducedMotion ? 220 : 520
    window.setTimeout(() => {
      onComplete?.()
    }, exitDelay)
  }

  // Setelah amplop selesai dirobek, tampilkan surat di dalam amplop dan TUNGGU pengguna menekannya
  const completeTearSequence = () => {
    if (tearCompletedRef.current) return
    tearCompletedRef.current = true
    tearProgressRef.current = 1
    setIsDragging(false)
    setTearProgress(1)
    setStage('letter-ready')
  }

  // Membuang salah satu kertas foto (Spotify / Sby) ke luar amplop saat diklik
  const handleDismissPaper = (paperKey) => {
    if (stage !== 'letter-ready') return
    setDismissedPapers((prev) => ({ ...prev, [paperKey]: true }))
  }

  // Dipanggil untuk membuka surat utama Happy Anniversary setelah kedua kertas foto dibuang
  const handleOpenMainLetter = () => {
    if (stage !== 'letter-ready' || !dismissedPapers.spotify || !dismissedPapers.sby) return

    if (prefersReducedMotion) {
      setStage('letter-fullscreen')
      return
    }

    // 1. Surat utama meluncur penuh keluar dari amplop (0 - 580 ms)
    setStage('letter-rising')

    // 2. Surat membesar memenuhi layar untuk menampilkan pesan (580 ms)
    scheduleTimer(() => {
      setStage('letter-fullscreen')
    }, 580)
  }

  // Menuntaskan sisa sobekan saat tarikan kursor sudah hampir penuh (>= 80%)
  const finishRemainingTear = (fromProgress) => {
    if (prefersReducedMotion) {
      completeTearSequence()
      return
    }

    if (autoTearRafRef.current) {
      window.cancelAnimationFrame(autoTearRafRef.current)
    }

    const startTime = performance.now()
    const duration = Math.max(180, (1 - fromProgress) * 480)

    const tick = (now) => {
      const elapsed = now - startTime
      const t = Math.min(1, elapsed / duration)
      const eased = 1 - Math.pow(1 - t, 2)
      const nextProgress = fromProgress + (1 - fromProgress) * eased
      tearProgressRef.current = nextProgress
      setTearProgress(nextProgress)

      if (t < 1) {
        autoTearRafRef.current = window.requestAnimationFrame(tick)
      } else {
        autoTearRafRef.current = null
        completeTearSequence()
      }
    }

    autoTearRafRef.current = window.requestAnimationFrame(tick)
  }

  // Perobekan hanya dimulai dari area gantungan love
  const handleCharmPointerDown = (event) => {
    if (stage !== 'idle' || tearCompletedRef.current) return
    if (event.button !== undefined && event.button !== 0) return

    event.stopPropagation()

    if (prefersReducedMotion) {
      completeTearSequence()
      return
    }

    if (autoTearRafRef.current) {
      window.cancelAnimationFrame(autoTearRafRef.current)
      autoTearRafRef.current = null
    }

    charmHandleRef.current?.setPointerCapture?.(event.pointerId)
    dragStateRef.current = {
      active: true,
      pointerId: event.pointerId,
      startClientX: event.clientX,
      maxMovedPx: 0,
    }
    setIsDragging(true)
  }

  // Menggerakkan sobekan kertas secara real-time mengikuti kursor ke kanan maupun kembali ke kiri
  const handleCharmPointerMove = (event) => {
    const drag = dragStateRef.current
    if (!drag.active || stage !== 'idle' || tearCompletedRef.current) return

    const rect = envelopeRef.current?.getBoundingClientRect()
    if (!rect || rect.width === 0) return

    const movedPx = Math.abs(event.clientX - drag.startClientX)
    drag.maxMovedPx = Math.max(drag.maxMovedPx, movedPx)

    if (drag.maxMovedPx < 6) return

    const rawProgress = (event.clientX - rect.left) / rect.width
    const next = Math.max(0, Math.min(1, rawProgress))

    if (next !== tearProgressRef.current) {
      setDragDirection(next >= tearProgressRef.current ? 'right' : 'left')
      tearProgressRef.current = next
      setTearProgress(next)
      if (next >= 0.9) {
        drag.active = false
        completeTearSequence()
      }
    }
  }

  const handleCharmPointerEnd = (event) => {
    const drag = dragStateRef.current
    if (!drag.active) return
    drag.active = false
    setIsDragging(false)

    try {
      charmHandleRef.current?.releasePointerCapture?.(event.pointerId)
    } catch {
      // Abaikan jika pointer capture sudah dilepas browser
    }

    if (tearCompletedRef.current || stage !== 'idle') return

    // Jika hanya diklik tanpa ditarik, gantungan hanya bergoyang kecil
    if (drag.maxMovedPx < 10) {
      setCharmNudgeKey((prev) => prev + 1)
      return
    }

    // Jika tarikan dilepas di hampir ujung kanan (>= 80%), tuntaskan robekan sampai amplop terbuka
    if (tearProgressRef.current >= 0.8) {
      finishRemainingTear(tearProgressRef.current)
    }
  }

  // Aksesibilitas keyboard khusus pada gantungan love (panah kanan/kiri untuk menggeser sobekan)
  const handleCharmKeyDown = (event) => {
    if (stage !== 'idle' || tearCompletedRef.current) return

    if (event.key === 'ArrowRight') {
      event.preventDefault()
      if (prefersReducedMotion) {
        completeTearSequence()
        return
      }
      setDragDirection('right')
      const next = Math.min(1, tearProgressRef.current + 0.18)
      tearProgressRef.current = next
      setTearProgress(next)
      if (next >= 0.9) {
        completeTearSequence()
      }
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault()
      setDragDirection('left')
      const next = Math.max(0, tearProgressRef.current - 0.18)
      tearProgressRef.current = next
      setTearProgress(next)
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      if (prefersReducedMotion) {
        completeTearSequence()
      } else {
        setCharmNudgeKey((prev) => prev + 1)
      }
    }
  }

  // Efek mengetik (typewriter) pada isi surat setelah kertas memenuhi layar
  useEffect(() => {
    if (stage !== 'letter-fullscreen' || prefersReducedMotion) return

    const fullText = letterContent.message
    let index = 0

    const intervalId = window.setInterval(() => {
      index += 1
      setTypedText(fullText.slice(0, index))

      if (index >= fullText.length) {
        window.clearInterval(intervalId)
        const supportId = window.setTimeout(() => {
          setShowSupportingText(true)
        }, 160)
        timersRef.current.push(supportId)
      }
    }, 16)

    return () => {
      window.clearInterval(intervalId)
    }
  }, [stage, prefersReducedMotion, letterContent.message])

  const displayedMessage = prefersReducedMotion ? letterContent.message : typedText
  const shouldShowSupportingText = prefersReducedMotion || showSupportingText

  const tearX = tearProgress * 380
  const slicePoints = useMemo(() => getTearSlicePoints(tearX), [tearX])
  const lastTearPoint = useMemo(
    () => slicePoints[slicePoints.length - 1] ?? TEAR_NODES[0],
    [slicePoints]
  )

  const lowerBodyClipPoints = useMemo(() => {
    if (tearX <= 0.5) return '0,0 380,0 380,236 0,236'
    const tornEdge = slicePoints.map(([x, y]) => `${x},${y}`).join(' ')
    if (tearX >= 379.5) {
      return `${tornEdge} 380,236 0,236`
    }
    return `${tornEdge} ${lastTearPoint[0]},0 380,0 380,236 0,236`
  }, [tearX, slicePoints, lastTearPoint])

  const peelingStripPoints = useMemo(() => {
    if (tearX <= 0.5) return ''
    const reversedEdge = [...slicePoints]
      .reverse()
      .map(([x, y]) => `${x},${y}`)
      .join(' ')
    return `0,0 ${lastTearPoint[0]},0 ${reversedEdge}`
  }, [tearX, slicePoints, lastTearPoint])

  const tornLipPolyline = useMemo(
    () => slicePoints.map(([x, y]) => `${x},${y}`).join(' '),
    [slicePoints]
  )

  const remainingGuidePolyline = useMemo(
    () => getRemainingTearPoints(tearX).map(([x, y]) => `${x},${y}`).join(' '),
    [tearX]
  )

  const isTornStarted = tearProgress > 0.005 || stage !== 'idle'
  const isDetachedOrAfter =
    stage === 'letter-ready' || stage === 'letter-rising' || stage === 'letter-fullscreen'
  const isLetterReady = stage === 'letter-ready'
  const isSpotifyActive = isLetterReady && !dismissedPapers.spotify
  const isSbyActive = isLetterReady && dismissedPapers.spotify && !dismissedPapers.sby
  const canOpenMainLetter = isLetterReady && dismissedPapers.spotify && dismissedPapers.sby
  const isLetterRising = stage === 'letter-rising'
  const isFullscreenLetter = stage === 'letter-fullscreen'

  // Posisi gantungan love tepat di ujung garis robekan
  const charmLeftPercent = (lastTearPoint[0] / 380) * 100
  const charmTopPercent = (lastTearPoint[1] / 236) * 100

  return (
    <LayoutGroup>
      <motion.div
        className="relative flex min-h-svh w-full items-center justify-center overflow-hidden bg-[radial-gradient(circle_at_center,#F7F2E9_0%,#EBE2D3_100%)] px-5 py-8 text-[#2B211E]"
        initial={{ opacity: 1 }}
        animate={{ opacity: stage === 'exiting' ? 0 : 1 }}
        transition={{ duration: prefersReducedMotion ? 0.22 : 0.5, ease: 'easeInOut' }}
      >
        {/* Stiker lucu di sudut layar halaman amplop */}
        {!isFullscreenLetter && <CuteStickers variant="intro" />}

        {/* Amplop surat putih dengan gantungan love di ujung kiri robekan */}
        {!isFullscreenLetter && (
          <motion.div
            ref={envelopeRef}
            initial={{ opacity: 0, y: 12 }}
            animate={
              isLetterReady
                ? { opacity: 1, y: 92, rotate: 0 }
                : isDragging && tearProgress > 0.02
                  ? {
                      opacity: 1,
                      y: 0,
                      rotate: -0.6,
                    }
                  : { opacity: 1, y: 0, rotate: 0 }
            }
            transition={{ duration: isLetterReady ? 0.5 : 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="relative aspect-[380/236] w-full max-w-[460px] select-none rounded-[4px] sm:max-w-[520px]"
          >
            {/* Bayangan menyeluruh di keempat sisi agar amplop putih kontras dengan latar */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-[4px] shadow-[0_26px_60px_-14px_rgba(58,44,32,0.26),0_6px_20px_-4px_rgba(58,44,32,0.14)]"
            />

            {/* Lapisan z-10: Bagian dalam amplop (hanya terlihat saat ada sobekan, pas sejajar celah) */}
            <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden rounded-[4px]">
              <svg viewBox="0 0 380 236" preserveAspectRatio="none" className="h-full w-full">
                <defs>
                  <clipPath id="interior-only-where-torn">
                    <polygon points={`${tornLipPolyline} 380,236 0,236`} />
                  </clipPath>
                </defs>
                {/* Dasar bagian dalam amplop sedikit lebih gelap agar kedalaman terasa */}
                <polygon
                  points="0,46 22,44 46,48 74,43 102,47 131,44 162,48 192,43 222,47 253,44 284,48 314,43 344,47 380,45 380,236 0,236"
                  fill="#DFD7CA"
                  clipPath={isTornStarted && !isDetachedOrAfter ? undefined : undefined}
                />
                <rect x="0" y="42" width="380" height="28" fill="rgba(55, 45, 35, 0.12)" />
              </svg>
            </div>

            {/* Lapisan z-20: Tumpukan 1-per-1 (depan: Spotify -> tengah: Sby -> belakang: Surat Utama) */}
            {!isFullscreenLetter && (
              <>
                {/* 3. Surat utama Happy Anniversary di paling belakang — baru ke depan setelah Sby dibuang */}
                <motion.button
                  type="button"
                  layoutId="anniversary-letter"
                  disabled={!canOpenMainLetter}
                  onClick={handleOpenMainLetter}
                  aria-label={
                    canOpenMainLetter
                      ? 'Surat Happy Anniversary — klik untuk membuka'
                      : undefined
                  }
                  aria-hidden={!isLetterReady && !isLetterRising}
                  tabIndex={canOpenMainLetter ? 0 : -1}
                  className={`paper-grain absolute inset-x-0 top-12 z-[19] mx-auto h-[230px] w-[78%] rounded-[6px] border border-[#E2D9CC] bg-[#FFFFFF] p-6 text-left shadow-[0_16px_38px_-12px_rgba(45,35,28,0.24)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B2D20]/70 sm:h-[270px] sm:w-[76%] sm:p-7 ${
                    canOpenMainLetter ? 'cursor-pointer' : 'pointer-events-none'
                  }`}
                  initial={{ y: 12, opacity: 0, rotate: -2, scale: 0.94 }}
                  animate={
                    isLetterRising
                      ? { y: -240, x: 0, opacity: 1, rotate: 0, scale: 1.03 }
                      : canOpenMainLetter
                        ? { y: -175, x: 0, opacity: 1, rotate: 0, scale: 1 }
                        : isSbyActive
                          ? { y: -150, x: -6, opacity: 1, rotate: -2, scale: 0.96 }
                          : isLetterReady
                            ? { y: -132, x: -10, opacity: 1, rotate: -3.5, scale: 0.92 }
                            : isTornStarted
                              ? { y: 4, x: 0, opacity: 1, rotate: 0, scale: 0.98 }
                              : { y: 14, x: 0, opacity: 0, rotate: 0, scale: 0.96 }
                  }
                  whileHover={
                    canOpenMainLetter && !prefersReducedMotion
                      ? { y: -188, scale: 1.02 }
                      : undefined
                  }
                  whileTap={
                    canOpenMainLetter && !prefersReducedMotion
                      ? { y: -180, scale: 1 }
                      : undefined
                  }
                  transition={{
                    duration: isLetterRising ? 0.55 : isLetterReady ? 0.45 : 0.25,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                >
                  <span className="block text-[10px] font-semibold uppercase tracking-[0.22em] text-[#9B2D20]/80">
                    {letterContent.dateRange}
                  </span>
                  <p className="mt-1.5 font-serif text-xl font-bold leading-snug text-[#9B2D20] sm:text-2xl">
                    {letterContent.title ?? 'Happy Anniversary'}
                  </p>
                  <p className="mt-1.5 line-clamp-3 font-serif text-xs font-medium leading-relaxed text-[#2B211E]/85 sm:text-sm">
                    {letterContent.preview ?? letterContent.message}
                  </p>
                  <div className="mt-4 space-y-2">
                    <div className="h-2 w-11/12 rounded-full bg-[#F1ECE4]" />
                    <div className="h-2 w-4/5 rounded-full bg-[#F1ECE4]" />
                  </div>
                </motion.button>

                {/* 2. Kertas tengah: Foto Surabaya (Sby) mengikuti ukuran asli fotonya */}
                <motion.button
                  type="button"
                  disabled={!isSbyActive}
                  onClick={() => handleDismissPaper('sby')}
                  aria-label={
                    isSbyActive
                      ? 'Klik untuk menyingkirkan foto Surabaya dan membuka surat'
                      : undefined
                  }
                  aria-hidden={!isLetterReady || dismissedPapers.sby}
                  tabIndex={isSbyActive ? 0 : -1}
                  className={`absolute inset-x-0 top-12 z-[20] mx-auto w-fit max-w-[90%] overflow-hidden rounded-[8px] border border-[#E2D9CC] bg-[#FFFFFF] p-2 text-left shadow-[0_18px_40px_-14px_rgba(45,35,28,0.28)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B2D20]/70 ${
                    isSbyActive ? 'cursor-pointer' : 'pointer-events-none'
                  }`}
                  initial={{ y: 20, x: 0, opacity: 0, rotate: 3, scale: 0.95 }}
                  animate={
                    dismissedPapers.sby
                      ? {
                          y: prefersReducedMotion ? -210 : -340,
                          x: prefersReducedMotion ? 0 : 180,
                          rotate: prefersReducedMotion ? 3 : 22,
                          scale: 0.9,
                          opacity: 0,
                        }
                      : isSbyActive
                        ? { y: -215, x: 0, opacity: 1, rotate: 1, scale: 1 }
                        : isLetterReady
                          ? { y: -182, x: 10, opacity: 1, rotate: 3, scale: 0.96 }
                          : { y: 20, x: 0, opacity: 0, rotate: 3, scale: 0.95 }
                  }
                  whileHover={
                    isSbyActive && !prefersReducedMotion
                      ? { y: -226, rotate: 0, scale: 1.02 }
                      : undefined
                  }
                  transition={{
                    duration: dismissedPapers.sby
                      ? prefersReducedMotion
                        ? 0.2
                        : 0.48
                      : 0.46,
                    delay: !dismissedPapers.sby && isLetterReady && !dismissedPapers.spotify ? 0.08 : 0,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                >
                  <img
                    src={sbyPhoto}
                    alt="Surabaya Newspaper Photobooth"
                    className="block max-h-[300px] w-auto rounded-[4px] sm:max-h-[370px]"
                  />
                </motion.button>

                {/* 1. Kertas paling depan: Foto Spotify mengikuti ukuran asli fotonya */}
                <motion.button
                  type="button"
                  disabled={!isSpotifyActive}
                  onClick={() => handleDismissPaper('spotify')}
                  aria-label={
                    isSpotifyActive
                      ? 'Klik untuk menyingkirkan foto Spotify'
                      : undefined
                  }
                  aria-hidden={!isSpotifyActive}
                  tabIndex={isSpotifyActive ? 0 : -1}
                  className={`absolute inset-x-0 top-12 z-[21] mx-auto w-fit max-w-[90%] overflow-hidden rounded-[8px] border border-[#E2D9CC] bg-[#FFFFFF] p-2 text-left shadow-[0_20px_42px_-12px_rgba(45,35,28,0.3)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B2D20]/70 ${
                    isSpotifyActive ? 'cursor-pointer' : 'pointer-events-none'
                  }`}
                  initial={{ y: 20, x: 0, opacity: 0, rotate: -2, scale: 0.96 }}
                  animate={
                    dismissedPapers.spotify
                      ? {
                          y: prefersReducedMotion ? -215 : -340,
                          x: prefersReducedMotion ? 0 : -180,
                          rotate: prefersReducedMotion ? -2 : -22,
                          scale: 0.9,
                          opacity: 0,
                        }
                      : isLetterReady
                        ? { y: -218, x: 0, opacity: 1, rotate: -1.5, scale: 1 }
                        : { y: 20, x: 0, opacity: 0, rotate: -2, scale: 0.96 }
                  }
                  whileHover={
                    isSpotifyActive && !prefersReducedMotion
                      ? { y: -230, rotate: 0, scale: 1.02 }
                      : undefined
                  }
                  transition={{
                    duration: dismissedPapers.spotify
                      ? prefersReducedMotion
                        ? 0.2
                        : 0.48
                      : 0.46,
                    delay: !dismissedPapers.spotify && isLetterReady ? 0.04 : 0,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                >
                  <img
                    src={spotifyPhoto}
                    alt="Spotify Day One"
                    className="block max-h-[300px] w-auto rounded-[4px] sm:max-h-[370px]"
                  />
                </motion.button>
              </>
            )}

            {/* Lapisan z-30: Badan amplop putih polos (bagian kiri terpotong bergerigi mengikuti kursor) */}
            <div className="pointer-events-none absolute inset-0 z-30 overflow-hidden rounded-[4px]">
              <svg viewBox="0 0 380 236" preserveAspectRatio="none" className="h-full w-full">
                <defs>
                  <clipPath id="cursor-envelope-below-tear">
                    <polygon points={lowerBodyClipPoints} />
                  </clipPath>
                  <filter id="flap-soft-shadow" x="-10%" y="-10%" width="120%" height="145%">
                    <feDropShadow
                      dx="0"
                      dy="4"
                      stdDeviation="4"
                      floodColor="#3B2F26"
                      floodOpacity="0.16"
                    />
                  </filter>
                </defs>

                <g clipPath={isTornStarted ? 'url(#cursor-envelope-below-tear)' : undefined}>
                  <rect x="0" y="0" width="380" height="236" fill="#FAF7F2" />

                  <polygon
                    points="0,0 190,124 0,236"
                    fill="#F5F1EA"
                    stroke="rgba(110, 95, 80, 0.16)"
                    strokeWidth="1"
                  />
                  <polygon
                    points="380,0 190,124 380,236"
                    fill="#F3EFE7"
                    stroke="rgba(110, 95, 80, 0.16)"
                    strokeWidth="1"
                  />
                  <polygon
                    points="0,236 190,112 380,236"
                    fill="#FCFBF8"
                    stroke="rgba(110, 95, 80, 0.16)"
                    strokeWidth="1.05"
                  />

                  <path
                    d={CLASSIC_FLAP_PATH}
                    fill="#FFFFFF"
                    stroke="rgba(115, 98, 82, 0.15)"
                    strokeWidth="0.9"
                    filter="url(#flap-soft-shadow)"
                  />

                  {/* Hiasan love merah saja tepat di titik tengah pertemuan lipatan surat */}
                  <g transform="translate(190, 129)" filter="url(#flap-soft-shadow)">
                    <path
                      transform="scale(2.75)"
                      d="M 0 6.5 L -1.1 5.5 C -5.1 1.9 -7.6 -0.4 -7.6 -3.2 C -7.6 -5.5 -5.8 -7.3 -3.5 -7.3 C -2.2 -7.3 -0.9 -6.7 0 -5.7 C 0.9 -6.7 2.2 -7.3 3.5 -7.3 C 5.8 -7.3 7.6 -5.5 7.6 -3.2 C 7.6 -0.4 5.1 1.9 1.1 5.5 Z"
                      fill="#C92A2A"
                    />
                  </g>

                  {/* Teks Happy Anniversary di bagian depan amplop */}
                  <text
                    x="190"
                    y="196"
                    textAnchor="middle"
                    fill="#7C261D"
                    fontSize="17"
                    fontWeight="600"
                    fontStyle="italic"
                    letterSpacing="0.5"
                    style={{ fontFamily: 'var(--font-serif)' }}
                  >
                    Happy Anniversary
                  </text>

                  <rect
                    x="0.6"
                    y="0.6"
                    width="378.8"
                    height="234.8"
                    rx="3.5"
                    fill="none"
                    stroke="rgba(120, 102, 85, 0.24)"
                    strokeWidth="1.2"
                  />
                </g>

                {/* Garis putus-putus penunjuk area & arah perobekan pada bagian yang belum dirobek */}
                {!isDetachedOrAfter && remainingGuidePolyline && (
                  <g>
                    <polyline
                      points={remainingGuidePolyline}
                      fill="none"
                      stroke="rgba(125, 102, 85, 0.42)"
                      strokeWidth="1.25"
                      strokeDasharray="5 4"
                      strokeLinecap="round"
                    />
                    {tearProgress < 0.88 && (
                      <path
                        d="M 364 50 L 370 55 L 364 59"
                        fill="none"
                        stroke="rgba(155, 45, 32, 0.55)"
                        strokeWidth="1.4"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    )}
                  </g>
                )}

                {isTornStarted && (
                  <polyline
                    points={tornLipPolyline}
                    fill="none"
                    stroke="#FFFFFF"
                    strokeWidth="2.4"
                  />
                )}
              </svg>
            </div>

            {/* Lapisan z-40: Strip atas kertas yang terkelupas & berputar dari engsel kursor */}
            {isTornStarted && peelingStripPoints && (
              <motion.div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-40"
                style={{
                  transformOrigin: `${(lastTearPoint[0] / 380) * 100}% ${(lastTearPoint[1] / 236) * 100}%`,
                }}
                animate={
                  isDetachedOrAfter
                    ? {
                      x: 26,
                      y: -58,
                      rotate: 22,
                      opacity: 0,
                    }
                    : {
                      x: 0,
                      y: 0,
                      rotate: Math.min(18, 4 + tearProgress * 16),
                      opacity: 1,
                    }
                }
                transition={
                  isDetachedOrAfter
                    ? { duration: 0.45, ease: [0.22, 1, 0.36, 1] }
                    : { duration: 0.05, ease: 'linear' }
                }
              >
                <svg viewBox="0 0 380 236" preserveAspectRatio="none" className="h-full w-full">
                  <defs>
                    <clipPath id="cursor-peeling-strip">
                      <polygon points={peelingStripPoints} />
                    </clipPath>
                    <filter id="peel-shadow" x="-10%" y="-10%" width="120%" height="140%">
                      <feDropShadow
                        dx="0"
                        dy="4"
                        stdDeviation="3.5"
                        floodColor="#3B2F26"
                        floodOpacity="0.18"
                      />
                    </filter>
                  </defs>

                  <g clipPath="url(#cursor-peeling-strip)" filter="url(#peel-shadow)">
                    <rect x="0" y="0" width="380" height="64" fill="#FAF7F2" />
                    <path d={CLASSIC_FLAP_PATH} fill="#FFFFFF" />
                    <rect
                      x="0.6"
                      y="0.6"
                      width="378.8"
                      height="234.8"
                      rx="3.5"
                      fill="none"
                      stroke="rgba(120, 102, 85, 0.24)"
                      strokeWidth="1.2"
                    />
                  </g>
                </svg>
              </motion.div>
            )}

            {/* Panah kecil animasi di ujung kanan gantungan sebagai petunjuk arah tarik */}
            {!isDetachedOrAfter &&
              stage === 'idle' &&
              tearProgress < 0.12 &&
              !isDragging &&
              !prefersReducedMotion && (
                <motion.svg
                  viewBox="0 0 20 16"
                  aria-hidden="true"
                  style={{
                    left: `calc(${charmLeftPercent}% + 14px)`,
                    top: `${charmTopPercent}%`,
                  }}
                  className="pointer-events-none absolute z-40 h-3.5 w-4 -translate-y-1/2 text-[#9B2D20]/60"
                  animate={{ x: [0, 4, 0], opacity: [0.45, 0.85, 0.45] }}
                  transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
                >
                  <path
                    d="M2 3 L7 8 L2 13 M9 3 L14 8 L9 13"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </motion.svg>
              )}

            {/* Area interaktif khusus gantungan love tepat di ujung garis robekan */}
            {!isDetachedOrAfter && (
              <motion.div
                ref={charmHandleRef}
                role="slider"
                tabIndex={0}
                aria-label="Gantungan hati untuk merobek amplop — geser ke kanan"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(tearProgress * 100)}
                onPointerDown={handleCharmPointerDown}
                onPointerMove={handleCharmPointerMove}
                onPointerUp={handleCharmPointerEnd}
                onPointerCancel={handleCharmPointerEnd}
                onKeyDown={handleCharmKeyDown}
                style={{
                  left: `${charmLeftPercent}%`,
                  top: `${charmTopPercent}%`,
                  transformOrigin: '50% 7px',
                  touchAction: 'none',
                }}
                whileHover={isDragging || prefersReducedMotion ? undefined : { scale: 1.07 }}
                animate={
                  isDragging
                    ? { rotate: dragDirection === 'right' ? -18 : 14, scale: 1.07 }
                    : charmNudgeKey > 0
                      ? { rotate: [0, -16, 12, -8, 0], scale: [1, 1.06, 1] }
                      : prefersReducedMotion
                        ? { rotate: 0, scale: 1 }
                        : { rotate: [-4, 4, -4], scale: 1 }
                }
                transition={
                  isDragging
                    ? { duration: 0.1 }
                    : charmNudgeKey > 0
                      ? { duration: 0.4 }
                      : { duration: 2.8, repeat: Infinity, ease: 'easeInOut' }
                }
                className={`absolute z-50 flex h-[62px] w-11 -translate-x-1/2 -translate-y-[7px] items-start justify-center rounded-2xl pt-[2px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B2D20]/60 ${isDragging ? 'cursor-grabbing' : 'cursor-grab'
                  }`}
              >
                <div className="pointer-events-none flex flex-col items-center">
                  {/* Lubang pengait di ujung robekan */}
                  <span className="h-2.5 w-2.5 rounded-full border-[1.5px] border-[#AE947C] bg-[#FFFDF9] shadow-xs" />

                  {/* Tali pendek gantungan */}
                  <svg
                    viewBox="0 0 8 15"
                    aria-hidden="true"
                    className="-my-[1px] h-[15px] w-2"
                  >
                    <path
                      d="M4 0 C 3.4 5, 4.6 10, 4 15"
                      fill="none"
                      stroke="#9F846B"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                    />
                  </svg>

                  {/* Ring kecil penghubung ke bandul hati */}
                  <span className="-mb-1 h-2 w-2 rounded-full border-[1.5px] border-[#B89F88] bg-[#FFFDF9]" />

                  {/* Bandul gantungan love yang lebih besar */}
                  <svg
                    viewBox="0 0 24 24"
                    fill="#9B2D20"
                    className="h-7 w-7 drop-shadow-[0_4px_8px_rgba(155,45,32,0.34)] sm:h-8 sm:w-8"
                  >
                    <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
                    <path
                      d="M7.5 5.4c-1.45 0-2.5 1.05-2.6 2.5"
                      fill="none"
                      stroke="rgba(255,255,255,0.35)"
                      strokeWidth="1.3"
                      strokeLinecap="round"
                    />
                  </svg>
                </div>
              </motion.div>
            )}
          </motion.div>
        )}

        {/* 4. Kertas surat membesar memenuhi layar sambil menampilkan ucapan, foto berdua, dan tombol lanjut */}
        <AnimatePresence>
          {isFullscreenLetter && (
            <motion.section
              layoutId={prefersReducedMotion ? undefined : 'anniversary-letter'}
              aria-label="Isi pesan pembuka surat"
              initial={prefersReducedMotion ? { opacity: 0 } : undefined}
              animate={prefersReducedMotion ? { opacity: 1 } : undefined}
              exit={{ opacity: 0 }}
              transition={{ duration: prefersReducedMotion ? 0.35 : 0.62, ease: [0.22, 1, 0.36, 1] }}
              className="paper-grain fixed inset-0 z-40 flex items-center justify-center overflow-y-auto bg-[#FFFDF8] px-4 py-8 text-center sm:px-6 sm:py-10"
            >
              <CuteStickers variant="letter" />

              <div className="relative z-20 my-auto flex w-full max-w-2xl flex-col items-center rounded-[18px] border border-[#EAE3D8] bg-[#FFFFFF]/95 px-6 py-8 shadow-[0_24px_60px_-24px_rgba(45,35,28,0.14)] sm:px-12 sm:py-11">
                {/* Stiker tempel lucu di sudut kartu surat */}
                <KittyHeartSticker className="pointer-events-none absolute -left-4 -top-5 h-12 w-12 -rotate-12 sm:-left-6 sm:-top-6 sm:h-16 sm:w-16" />
                <RibbonBowSticker className="pointer-events-none absolute -right-3 -top-4 h-11 w-12 rotate-12 sm:-right-5 sm:-top-5 sm:h-14 sm:w-16" />
                <DaisySparkleSticker className="pointer-events-none absolute -bottom-4 -left-3 h-10 w-10 -rotate-12 sm:-bottom-5 sm:-left-5 sm:h-13 sm:w-13" />
                <CatPawSticker className="pointer-events-none absolute -bottom-4 -right-3 h-10 w-10 rotate-12 sm:-bottom-5 sm:-right-5 sm:h-13 sm:w-13" />
                <span className="mb-2 text-[11px] font-semibold uppercase tracking-[0.24em] text-[#9B2D20]/80">
                  {letterContent.dateRange}
                </span>

                <h2 className="mb-5 font-serif text-3xl font-bold tracking-tight text-[#9B2D20] sm:text-4xl">
                  {letterContent.title ?? 'Happy Anniversary'}
                </h2>

                {/* Galeri foto kenangan berdua */}
                {letterContent.photos?.length > 0 && (
                  <div className="mb-6 grid w-full max-w-md grid-cols-2 gap-3 sm:gap-5">
                    {letterContent.photos.map((photo, idx) => (
                      <motion.figure
                        key={photo.alt}
                        initial={{ opacity: 0, y: prefersReducedMotion ? 0 : 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{
                          duration: prefersReducedMotion ? 0.25 : 0.5,
                          delay: prefersReducedMotion ? 0 : 0.12 * idx,
                        }}
                        className={`rounded-[6px] border border-[#E8E0D4] bg-[#FFFFFF] p-1.5 pb-3 shadow-[0_12px_28px_-12px_rgba(45,35,28,0.22)] transition-transform duration-300 hover:rotate-0 sm:p-2 sm:pb-4 ${idx % 2 === 0 ? '-rotate-2' : 'rotate-2'
                          }`}
                      >
                        <div className="aspect-[4/3] w-full overflow-hidden rounded-[3px] bg-[#F5F1EA]">
                          <img
                            src={photo.src}
                            alt={photo.alt}
                            className="h-full w-full object-cover"
                          />
                        </div>
                      </motion.figure>
                    ))}
                  </div>
                )}

                {/* Pesan surat dengan efek mengetik (typewriter) */}
                <p className="max-w-xl text-sm leading-relaxed text-[#3A2E2A] sm:text-base sm:leading-loose">
                  {displayedMessage}
                  {!prefersReducedMotion &&
                    displayedMessage.length < letterContent.message.length && (
                      <span
                        aria-hidden="true"
                        className="ml-1 inline-block h-[1em] w-[2px] animate-pulse bg-[#9B2D20] align-middle"
                      />
                    )}
                </p>

                <motion.div
                  initial={{ opacity: 0, y: prefersReducedMotion ? 0 : 8 }}
                  animate={
                    shouldShowSupportingText
                      ? { opacity: 1, y: 0 }
                      : { opacity: 0.75, y: 0 }
                  }
                  transition={{ duration: 0.35 }}
                  className="mt-5 flex flex-col items-center gap-3"
                >
                  {shouldShowSupportingText && letterContent.quote && (
                    <motion.p
                      initial={{ opacity: 0, y: prefersReducedMotion ? 0 : 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: prefersReducedMotion ? 0.2 : 0.45 }}
                      className="max-w-md font-serif text-sm italic text-[#5C4942] sm:text-base"
                    >
                      {letterContent.quote}
                    </motion.p>
                  )}
                  {shouldShowSupportingText && (
                    <p className="mt-2 font-serif text-sm italic text-[#9B2D20]/85">
                      {letterContent.signature}
                    </p>
                  )}
                  <button
                    type="button"
                    onClick={finishIntro}
                    className="mt-1 inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#9B2D20] px-7 py-3 text-sm font-medium text-[#FDF9F3] shadow-[0_10px_24px_-8px_rgba(155,45,32,0.5)] transition hover:scale-[1.03] hover:bg-[#862419] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B2D20] focus-visible:ring-offset-2"
                  >
                    <span>Lanjut ke Dashboard</span>
                    <span aria-hidden="true">→</span>
                  </button>
                </motion.div>
              </div>
            </motion.section>
          )}
        </AnimatePresence>
      </motion.div>
    </LayoutGroup>
  )
}

export default EnvelopeIntro
