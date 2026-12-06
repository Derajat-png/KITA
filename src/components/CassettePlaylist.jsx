import { useEffect, useRef, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { Disc3, Heart, Pause, Play } from 'lucide-react'
import spotifyPhoto from '../assets/Spotify.jpeg'
import { HeartSparkleSticker, KittyHeartSticker, RibbonBowSticker } from './CuteStickers'

const SPOTIFY_PLAYLIST_ID = '3DM8Y1zYV3UaIDkRSyL33B'
const SPOTIFY_PLAYLIST_URI = `spotify:playlist:${SPOTIFY_PLAYLIST_ID}`
const SPOTIFY_EMBED_URL = `https://open.spotify.com/embed/playlist/${SPOTIFY_PLAYLIST_ID}?utm_source=generator&theme=0`

let spotifyIframeApiPromise = null
let cachedSpotifyIFrameApi = null

/**
 * Memuat Spotify Embed IFrame API sekali saja agar status putar/jeda/selesai
 * dari playlist dapat terdeteksi otomatis untuk mematikan & menyalakan lagi musik latar.
 */
function loadSpotifyIframeAPI() {
  if (typeof window === 'undefined') return Promise.reject(new Error('No window'))
  if (cachedSpotifyIFrameApi) return Promise.resolve(cachedSpotifyIFrameApi)
  if (spotifyIframeApiPromise) return spotifyIframeApiPromise

  spotifyIframeApiPromise = new Promise((resolve, reject) => {
    const timeoutId = window.setTimeout(() => {
      reject(new Error('Timeout memuat Spotify IFrame API'))
    }, 5000)

    const previousReady = window.onSpotifyIframeApiReady
    window.onSpotifyIframeApiReady = (IFrameAPI) => {
      window.clearTimeout(timeoutId)
      cachedSpotifyIFrameApi = IFrameAPI
      if (typeof previousReady === 'function') previousReady(IFrameAPI)
      resolve(IFrameAPI)
    }

    const existingScript = document.querySelector(
      'script[src="https://open.spotify.com/embed/iframe-api/v1"]'
    )
    if (!existingScript) {
      const tag = document.createElement('script')
      tag.src = 'https://open.spotify.com/embed/iframe-api/v1'
      tag.async = true
      tag.onerror = () => {
        window.clearTimeout(timeoutId)
        reject(new Error('Gagal memuat Spotify IFrame API'))
      }
      document.head.appendChild(tag)
    }
  })

  return spotifyIframeApiPromise
}

/**
 * Ilustrasi Kaset Pita Retro dengan dua gulungan pita yang berputar saat diputar.
 */
function RetroCassetteTape({ isSpinning, isSpotifyActive, prefersReducedMotion }) {
  const spinTransition =
    isSpinning && !prefersReducedMotion
      ? { repeat: Infinity, duration: 3.2, ease: 'linear' }
      : { duration: 0.2 }

  return (
    <div className="relative mx-auto w-full max-w-[420px] select-none">
      <div className="relative overflow-hidden rounded-[22px] border-2 border-[#4B342B] bg-gradient-to-b from-[#3E2B24] via-[#34231D] to-[#291B16] p-4 shadow-[0_22px_45px_-18px_rgba(45,28,20,0.55),inset_0_1px_0_rgba(255,255,255,0.14)] sm:p-5">
        {/* Empat sekrup sudut kaset */}
        <span aria-hidden="true" className="absolute left-3 top-3 h-2.5 w-2.5 rounded-full border border-[#6E5448] bg-[#241713]" />
        <span aria-hidden="true" className="absolute right-3 top-3 h-2.5 w-2.5 rounded-full border border-[#6E5448] bg-[#241713]" />
        <span aria-hidden="true" className="absolute bottom-3 left-3 h-2.5 w-2.5 rounded-full border border-[#6E5448] bg-[#241713]" />
        <span aria-hidden="true" className="absolute bottom-3 right-3 h-2.5 w-2.5 rounded-full border border-[#6E5448] bg-[#241713]" />

        {/* Label kertas retro di badan kaset */}
        <div className="rounded-[14px] border border-[#DFD2C2] bg-[#FAF4EB] px-4 py-3.5 text-[#2B211E] shadow-inner">
          <div className="flex items-center justify-between border-b border-[#E5D8C7] pb-2">
            <div className="flex items-center gap-2">
              <span className="rounded bg-[#9B2D20] px-1.5 py-0.5 text-[10px] font-bold tracking-wider text-[#FDF9F3]">
                SIDE A
              </span>
              <span className="font-serif text-base font-bold tracking-tight text-[#2B211E] sm:text-lg">
                day one
              </span>
            </div>
            <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#9B2D20]/85">
              Spotify Mixtape
            </span>
          </div>

          <p className="mt-1.5 border-b border-dashed border-[#E2D5C4] pb-1.5 text-[11px] italic text-[#6E6560]">
            love uuuu — kayyy &amp; derajat
          </p>

          {/* Jendela pita tengah dengan dua roda gulungan berputar */}
          <div className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-[#5A4238] bg-[#241814] px-4 py-2.5 shadow-inner">
            {/* Gulungan kiri */}
            <motion.div
              animate={isSpinning && !prefersReducedMotion ? { rotate: 360 } : { rotate: 0 }}
              transition={spinTransition}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 border-[#D7C7B5] bg-[#EFE6D8] sm:h-12 sm:w-12"
            >
              <svg viewBox="0 0 36 36" className="h-8 w-8 text-[#3E2B24]" aria-hidden="true">
                <circle cx="18" cy="18" r="5" fill="none" stroke="currentColor" strokeWidth="2.2" />
                <path
                  d="M18 4 V11 M18 25 V32 M4 18 H11 M25 18 H32 M8.1 8.1 L13 13 M23 23 L27.9 27.9 M27.9 8.1 L23 13 M13 23 L8.1 27.9"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
            </motion.div>

            {/* Pita magnetik tengah */}
            <div className="flex flex-1 flex-col items-center gap-1">
              <div className="flex h-3.5 w-full items-center justify-center overflow-hidden rounded-full border border-[#4D3930] bg-[#18100D] px-2">
                <div className="h-1 w-full rounded-full bg-gradient-to-r from-[#8E5B45] via-[#C89B7B] to-[#8E5B45] opacity-75" />
              </div>
              <span className="text-[9px] font-semibold tracking-[0.2em] text-[#D7C7B5]/85 uppercase">
                {isSpotifyActive
                  ? 'Memutar Spotify'
                  : isSpinning
                    ? 'Memutar Pita'
                    : 'Pita Dijeda'}
              </span>
            </div>

            {/* Gulungan kanan */}
            <motion.div
              animate={isSpinning && !prefersReducedMotion ? { rotate: 360 } : { rotate: 0 }}
              transition={spinTransition}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 border-[#D7C7B5] bg-[#EFE6D8] sm:h-12 sm:w-12"
            >
              <svg viewBox="0 0 36 36" className="h-8 w-8 text-[#3E2B24]" aria-hidden="true">
                <circle cx="18" cy="18" r="5" fill="none" stroke="currentColor" strokeWidth="2.2" />
                <path
                  d="M18 4 V11 M18 25 V32 M4 18 H11 M25 18 H32 M8.1 8.1 L13 13 M23 23 L27.9 27.9 M27.9 8.1 L23 13 M13 23 L8.1 27.9"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
            </motion.div>
          </div>
        </div>

        {/* Bagian trapesium bawah khas kaset */}
        <div className="mx-auto mt-3 flex h-7 w-[72%] items-center justify-around rounded-t-lg border-x border-t border-[#593E34] bg-[#241814] px-6">
          <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full bg-[#150E0B] ring-1 ring-[#593E34]" />
          <span aria-hidden="true" className="h-2 w-4 rounded-sm bg-[#150E0B] ring-1 ring-[#593E34]" />
          <span aria-hidden="true" className="h-2 w-4 rounded-sm bg-[#150E0B] ring-1 ring-[#593E34]" />
          <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full bg-[#150E0B] ring-1 ring-[#593E34]" />
        </div>
      </div>
    </div>
  )
}

/**
 * Halaman Playlist Spotify dengan konsep Kaset Pita Retro, Foto Playlist,
 * dan daftar lagu Spotify asli yang otomatis mematikan lagu latar saat diputar
 * dan menyalakannya lagi ketika selesai/dijeda.
 */
export function CassettePlaylist({ onSpotifyPlayingChange }) {
  const prefersReducedMotion = useReducedMotion()
  const [isTapeSpinning, setIsTapeSpinning] = useState(true)
  const [isSpotifyActive, setIsSpotifyActive] = useState(false)
  const [useStaticFallback, setUseStaticFallback] = useState(false)
  const embedMountRef = useRef(null)
  const spotifyCallbackRef = useRef(onSpotifyPlayingChange)

  useEffect(() => {
    spotifyCallbackRef.current = onSpotifyPlayingChange
  }, [onSpotifyPlayingChange])

  useEffect(() => {
    let isCancelled = false
    let controllerInstance = null

    const initSpotifyEmbed = async () => {
      try {
        const IFrameAPI = await loadSpotifyIframeAPI()
        if (isCancelled || !embedMountRef.current) return

        const hostEl = document.createElement('div')
        embedMountRef.current.innerHTML = ''
        embedMountRef.current.appendChild(hostEl)

        IFrameAPI.createController(
          hostEl,
          {
            uri: SPOTIFY_PLAYLIST_URI,
            width: '100%',
            height: 490,
          },
          (controller) => {
            if (isCancelled) {
              controller?.destroy?.()
              return
            }
            controllerInstance = controller

            controller.addListener('playback_update', (event) => {
              if (isCancelled) return
              const data = event?.data
              const playing = Boolean(data && !data.isPaused)
              setIsSpotifyActive(playing)
              spotifyCallbackRef.current?.(playing)
            })
          }
        )
      } catch {
        if (!isCancelled) {
          setUseStaticFallback(true)
        }
      }
    }

    initSpotifyEmbed()

    return () => {
      isCancelled = true
      spotifyCallbackRef.current?.(false)
      try {
        controllerInstance?.destroy?.()
      } catch {
        // Abaikan error saat controller dilepas
      }
    }
  }, [])

  const effectiveSpinning = isSpotifyActive || isTapeSpinning

  return (
    <div className="space-y-6">
      {/* Header Playlist */}
      <header className="relative rounded-[20px] border-2 border-dashed border-[#CBB7E6] bg-[#FFFDF9] p-6 shadow-[0_18px_45px_-20px_rgba(92,68,54,0.14)] sm:p-8">
        <KittyHeartSticker className="pointer-events-none absolute -right-3 -top-5 h-13 w-13 rotate-12 sm:-right-4 sm:-top-6 sm:h-16 sm:w-16" />
        <RibbonBowSticker className="pointer-events-none absolute -bottom-3 -left-3 h-10 w-12 -rotate-12 sm:-left-4 sm:h-11 sm:w-13" />

        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F1EEE8] px-3 py-1 text-[11px] font-semibold tracking-wider text-[#9B2D20] uppercase">
            <Disc3 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Kaset Playlist Spotify</span>
          </span>
          <h1 className="mt-3 font-serif text-2xl font-bold tracking-tight text-[#2B211E] sm:text-3xl">
            day one — Playlist Kita
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-[#6E6560]">
            Saat lagu di playlist Spotify ini disetel, musik latar otomatis berhenti dan kembali
            berputar lagi begitu selesai atau dijeda.
          </p>
        </div>
      </header>

      {/* Kartu Kaset Pita + Foto Playlist */}
      <section className="grid gap-6 lg:grid-cols-12">
        {/* Kiri: Foto Cover Playlist + Kaset Retro */}
        <div className="relative flex flex-col justify-between gap-5 rounded-[22px] border border-[#E7DCD0] bg-[#FFFDF9] p-5 shadow-[0_18px_45px_-22px_rgba(92,68,54,0.16)] sm:p-6 lg:col-span-5">
          <HeartSparkleSticker className="pointer-events-none absolute -right-2 -top-3 h-10 w-10 rotate-12" />

          {/* Foto Playlist Spotify */}
          <div>
            <p className="mb-2.5 inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#9B2D20]">
              <Heart className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
              <span>Foto Playlist Kita</span>
            </p>
            <div className="overflow-hidden rounded-[16px] border border-[#E2D6C7] bg-[#5D4334] shadow-sm">
              <img
                src={spotifyPhoto}
                alt="Cover playlist Spotify day one — love uuuu"
                loading="lazy"
                decoding="async"
                className="block h-auto w-full"
              />
            </div>
          </div>

          {/* Kaset Pita Retro + tombol kontrol putar pita */}
          <div className="space-y-3">
            <RetroCassetteTape
              isSpinning={effectiveSpinning}
              isSpotifyActive={isSpotifyActive}
              prefersReducedMotion={prefersReducedMotion}
            />
            <div className="flex items-center justify-center">
              <button
                type="button"
                onClick={() => setIsTapeSpinning((prev) => !prev)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#E2D6C7] bg-[#F5F1EA] px-4 py-1.5 text-xs font-medium text-[#2B211E] transition hover:border-[#9B2D20]/40 hover:text-[#9B2D20] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B2D20]"
              >
                {effectiveSpinning ? (
                  <>
                    <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Jeda Putaran Kaset</span>
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                    <span>Putar Kaset</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Kanan: Pemutar & Daftar Lagu Playlist Spotify */}
        <div className="flex flex-col justify-between rounded-[22px] border border-[#E7DCD0] bg-[#FFFDF9] p-5 shadow-[0_18px_45px_-22px_rgba(92,68,54,0.16)] sm:p-6 lg:col-span-7">
          <div>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#9B2D20]">
                  Daftar Lagu Spotify
                </p>
                <h2 className="mt-0.5 font-serif text-xl font-bold text-[#2B211E]">
                  Lagu-Lagu di Playlist &ldquo;day one&rdquo;
                </h2>
              </div>
              <span className="rounded-full bg-[#F5F1EA] px-3 py-1 text-[11px] font-medium text-[#6E6560]">
                {isSpotifyActive ? 'Musik latar dijeda otomatis' : 'Pilih lagu langsung di bawah'}
              </span>
            </div>

            <div className="min-h-[490px] overflow-hidden rounded-[16px] border border-[#E2D6C7] bg-[#282828]">
              {useStaticFallback ? (
                <iframe
                  title="Playlist Spotify day one"
                  src={SPOTIFY_EMBED_URL}
                  width="100%"
                  height="490"
                  allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                  loading="lazy"
                  className="block w-full border-0"
                />
              ) : (
                <div ref={embedMountRef} className="min-h-[490px] w-full" />
              )}
            </div>
          </div>

          <p className="mt-3 text-xs leading-relaxed text-[#6E6560]">
            Lagu latar otomatis berhenti saat kamu menyetel lagu di Spotify dan akan menyala
            kembali secara otomatis setelah lagunya selesai atau dijeda.
          </p>
        </div>
      </section>
    </div>
  )
}

export default CassettePlaylist
