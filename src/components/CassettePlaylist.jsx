import { useEffect, useRef, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { Disc3, Heart, Pause, Play } from 'lucide-react'
import spotifyPhoto from '../assets/Spotify.jpeg'
import { HeartSparkleSticker, KittyHeartSticker, RibbonBowSticker } from './CuteStickers'
import { loadSpotifyIframeAPI } from '../utils/spotifyApi'
import { loadYouTubeIframeAPI } from '../utils/youtubeApi'

const SPOTIFY_PLAYLIST_ID = '3DM8Y1zYV3UaIDkRSyL33B'
const SPOTIFY_PLAYLIST_URI = `spotify:playlist:${SPOTIFY_PLAYLIST_ID}`
const SPOTIFY_EMBED_URL = `https://open.spotify.com/embed/playlist/${SPOTIFY_PLAYLIST_ID}?utm_source=generator&theme=0`

const SLIDE_AWAY_LOCAL_PATH = '/music/slide-away.mp3'
const SLIDE_AWAY_YT_ID = '3GCSUSwcDwg'

function formatTrackTime(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return '00:00'
  const total = Math.floor(seconds)
  const mins = Math.floor(total / 60)
  const secs = total % 60
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

async function checkLocalSlideAwayExists() {
  try {
    const res = await fetch(SLIDE_AWAY_LOCAL_PATH, { method: 'HEAD' })
    const contentType = res.headers.get('content-type') || ''
    return res.ok && contentType.toLowerCase().includes('audio')
  } catch {
    return false
  }
}

/**
 * Ilustrasi Kaset Pita Retro dengan dua gulungan pita yang berputar saat diputar.
 */
function RetroCassetteTape({ isSpinning, isExternalPlaying, prefersReducedMotion }) {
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
          <div className="flex items-center justify-between gap-2 border-b border-[#E5D8C7] pb-2">
            <div className="flex min-w-0 items-center gap-2">
              <span className="shrink-0 whitespace-nowrap rounded bg-[#9B2D20] px-1.5 py-0.5 text-[9px] font-bold tracking-wider text-[#FDF9F3]">
                SIDE A
              </span>
              <span className="truncate whitespace-nowrap font-serif text-base font-bold tracking-tight text-[#2B211E]">
                day one
              </span>
            </div>
            <span className="shrink-0 whitespace-nowrap text-[9px] font-semibold uppercase tracking-[0.12em] text-[#9B2D20]/85">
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
                {isExternalPlaying
                  ? 'Sedang Diputar'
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
 * daftar lagu Spotify, dan pemutar langsung "Oasis – Slide Away" di dalam website.
 */
export function CassettePlaylist({ onSpotifyPlayingChange }) {
  const prefersReducedMotion = useReducedMotion()
  const [isTapeSpinning, setIsTapeSpinning] = useState(true)
  const [isSpotifyActive, setIsSpotifyActive] = useState(false)
  const [useStaticFallback, setUseStaticFallback] = useState(false)

  // State pemutar in-page Oasis - Slide Away
  const [isSlideAwayPlaying, setIsSlideAwayPlaying] = useState(false)
  const [isSlideAwayReady, setIsSlideAwayReady] = useState(false)
  const [slideAwayTime, setSlideAwayTime] = useState(0)
  const [slideAwayDuration, setSlideAwayDuration] = useState(0)

  const embedMountRef = useRef(null)
  const spotifyControllerRef = useRef(null)
  const spotifyCallbackRef = useRef(onSpotifyPlayingChange)

  const slideAwayHostRef = useRef(null)
  const slideAwayYtRef = useRef(null)
  const slideAwayAudioRef = useRef(null)
  const slideAwayModeRef = useRef('none') // 'audio' | 'youtube' | 'none'
  const pendingSlideAwayPlayRef = useRef(false)
  const isSpotifyActiveRef = useRef(false)
  const isSlideAwayPlayingRef = useRef(false)

  useEffect(() => {
    spotifyCallbackRef.current = onSpotifyPlayingChange
  }, [onSpotifyPlayingChange])

  // Sinkronkan status latar mati jika salah satu (Playlist Spotify ATAU Slide Away) sedang diputar
  useEffect(() => {
    isSpotifyActiveRef.current = isSpotifyActive
    isSlideAwayPlayingRef.current = isSlideAwayPlaying
    spotifyCallbackRef.current?.(isSpotifyActive || isSlideAwayPlaying)
  }, [isSpotifyActive, isSlideAwayPlaying])

  // Inisialisasi pemutar Spotify Playlist
  useEffect(() => {
    let isCancelled = false
    let controllerInstance = null

    const pauseSlideAwayIfActive = () => {
      if (!isSlideAwayPlayingRef.current) return
      if (slideAwayModeRef.current === 'audio' && slideAwayAudioRef.current) {
        slideAwayAudioRef.current.pause()
      } else if (slideAwayModeRef.current === 'youtube') {
        try {
          slideAwayYtRef.current?.pauseVideo?.()
        } catch {
          // Abaikan
        }
      }
      setIsSlideAwayPlaying(false)
    }

    const applySpotifyState = (playing) => {
      if (isCancelled) return
      if (playing) {
        pauseSlideAwayIfActive()
      }
      setIsSpotifyActive(playing)
    }

    // Cadangan pembacaan langsung pesan postMessage dari iframe Spotify
    const handleSpotifyWindowMessage = (event) => {
      if (isCancelled || event.origin !== 'https://open.spotify.com') return
      let raw = event.data
      if (typeof raw === 'string') {
        try {
          raw = JSON.parse(raw)
        } catch {
          return
        }
      }
      if (!raw || typeof raw !== 'object') return

      if (raw.type === 'playback_started') {
        applySpotifyState(true)
        return
      }
      if (raw.type === 'playback_update' && raw.payload) {
        const { isPaused, duration, position } = raw.payload
        const isFinished =
          typeof duration === 'number' &&
          duration > 0 &&
          typeof position === 'number' &&
          position >= duration - 250
        applySpotifyState(!isPaused && !isFinished)
      }
    }

    window.addEventListener('message', handleSpotifyWindowMessage)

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
            spotifyControllerRef.current = controller

            controller.addListener('playback_started', () => {
              applySpotifyState(true)
            })

            controller.addListener('playback_update', (event) => {
              const data = event?.data
              if (!data) return
              const isFinished =
                typeof data.duration === 'number' &&
                data.duration > 0 &&
                typeof data.position === 'number' &&
                data.position >= data.duration - 250
              applySpotifyState(!data.isPaused && !isFinished)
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
      window.removeEventListener('message', handleSpotifyWindowMessage)
      spotifyControllerRef.current = null
      spotifyCallbackRef.current?.(false)
      try {
        controllerInstance?.destroy?.()
      } catch {
        // Abaikan error saat controller dilepas
      }
    }
  }, [])

  // Inisialisasi pemutar langsung Oasis - Slide Away di dalam website
  useEffect(() => {
    let isCancelled = false
    const hosts = ['https://www.youtube.com', 'https://www.youtube-nocookie.com']
    let hostIdx = 0

    const initAudio = () => {
      const audio = new Audio(SLIDE_AWAY_LOCAL_PATH)
      audio.preload = 'metadata'
      audio.volume = 0.85
      slideAwayAudioRef.current = audio
      slideAwayModeRef.current = 'audio'

      audio.onloadedmetadata = () => {
        if (isCancelled) return
        setSlideAwayDuration(audio.duration || 0)
        setIsSlideAwayReady(true)
        if (pendingSlideAwayPlayRef.current) {
          pendingSlideAwayPlayRef.current = false
          audio.play().catch(() => {})
        }
      }
      audio.ontimeupdate = () => {
        if (!isCancelled) setSlideAwayTime(audio.currentTime || 0)
      }
      audio.onplay = () => {
        if (!isCancelled) setIsSlideAwayPlaying(true)
      }
      audio.onpause = () => {
        if (!isCancelled) setIsSlideAwayPlaying(false)
      }
      audio.onended = () => {
        if (isCancelled) return
        setIsSlideAwayPlaying(false)
        setSlideAwayTime(0)
        audio.currentTime = 0
      }
      setIsSlideAwayReady(true)
    }

    const initYouTube = (YT, currentHostIdx) => {
      if (isCancelled || !slideAwayHostRef.current) return
      const host = hosts[currentHostIdx]
      if (!host) return

      try {
        slideAwayYtRef.current?.destroy?.()
      } catch {
        // Abaikan
      }

      const mountEl = document.createElement('div')
      slideAwayHostRef.current.innerHTML = ''
      slideAwayHostRef.current.appendChild(mountEl)
      slideAwayModeRef.current = 'youtube'

      slideAwayYtRef.current = new YT.Player(mountEl, {
        width: '200',
        height: '200',
        host,
        videoId: SLIDE_AWAY_YT_ID,
        playerVars: {
          autoplay: 0,
          controls: 0,
          disablekb: 1,
          fs: 0,
          modestbranding: 1,
          playsinline: 1,
          rel: 0,
          enablejsapi: 1,
          origin: window.location.origin,
        },
        events: {
          onReady: (event) => {
            if (isCancelled) return
            const player = event.target
            const iframe = player.getIframe?.()
            if (iframe) {
              iframe.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin')
              iframe.setAttribute('allow', 'autoplay; encrypted-media')
            }
            player.setVolume?.(85)
            player.unMute?.()
            const dur = player.getDuration?.()
            if (Number.isFinite(dur) && dur > 0) {
              setSlideAwayDuration(dur)
            }
            setIsSlideAwayReady(true)

            if (pendingSlideAwayPlayRef.current) {
              pendingSlideAwayPlayRef.current = false
              player.seekTo?.(0, true)
              player.playVideo?.()
            }
          },
          onStateChange: (event) => {
            if (isCancelled) return
            if (event.data === YT.PlayerState.PLAYING) {
              const dur = event.target.getDuration?.()
              if (Number.isFinite(dur) && dur > 0) {
                setSlideAwayDuration(dur)
              }
              setIsSlideAwayPlaying(true)
            } else if (event.data === YT.PlayerState.PAUSED) {
              setIsSlideAwayPlaying(false)
            } else if (event.data === YT.PlayerState.ENDED) {
              setIsSlideAwayPlaying(false)
              setSlideAwayTime(0)
              event.target.seekTo?.(0, true)
            }
          },
          onError: () => {
            if (isCancelled) return
            hostIdx += 1
            if (hostIdx < hosts.length) {
              initYouTube(YT, hostIdx)
            }
          },
        },
      })
    }

    const setupSlideAway = async () => {
      const hasLocal = await checkLocalSlideAwayExists()
      if (isCancelled) return

      if (hasLocal) {
        initAudio()
        return
      }

      try {
        const YT = await loadYouTubeIframeAPI()
        if (isCancelled) return
        initYouTube(YT, hostIdx)
      } catch {
        // Abaikan jika gagal memuat YouTube API
      }
    }

    setupSlideAway()

    return () => {
      isCancelled = true
      pendingSlideAwayPlayRef.current = false
      if (slideAwayAudioRef.current) {
        slideAwayAudioRef.current.pause()
        slideAwayAudioRef.current.src = ''
        slideAwayAudioRef.current = null
      }
      try {
        slideAwayYtRef.current?.destroy?.()
      } catch {
        // Abaikan
      }
      slideAwayYtRef.current = null
      slideAwayModeRef.current = 'none'
    }
  }, [])

  // Perbarui progres waktu Slide Away saat sedang diputar
  useEffect(() => {
    if (!isSlideAwayPlaying || slideAwayModeRef.current !== 'youtube') return undefined

    const timerId = window.setInterval(() => {
      const player = slideAwayYtRef.current
      if (!player) return
      try {
        const current = player.getCurrentTime?.()
        const dur = player.getDuration?.()
        if (Number.isFinite(current)) setSlideAwayTime(current)
        if (Number.isFinite(dur) && dur > 0) setSlideAwayDuration(dur)
      } catch {
        // Abaikan
      }
    }, 500)

    return () => window.clearInterval(timerId)
  }, [isSlideAwayPlaying])

  const handleToggleSlideAway = () => {
    // Jika akan memutar Slide Away, jeda playlist Spotify agar tidak bertabrakan
    if (!isSlideAwayPlaying && isSpotifyActiveRef.current) {
      try {
        spotifyControllerRef.current?.pause?.()
      } catch {
        // Abaikan
      }
      setIsSpotifyActive(false)
    }

    if (slideAwayModeRef.current === 'audio' && slideAwayAudioRef.current) {
      const audio = slideAwayAudioRef.current
      if (isSlideAwayPlaying) {
        audio.pause()
      } else {
        audio.play().catch(() => {})
      }
      return
    }

    const player = slideAwayYtRef.current
    if (!isSlideAwayReady || !player) {
      pendingSlideAwayPlayRef.current = true
      setIsSlideAwayPlaying(true)
      return
    }

    try {
      if (isSlideAwayPlaying) {
        player.pauseVideo?.()
        setIsSlideAwayPlaying(false)
      } else {
        player.unMute?.()
        player.setVolume?.(85)
        player.playVideo?.()
        setIsSlideAwayPlaying(true)
      }
    } catch {
      // Abaikan
    }
  }

  const handleSeekSlideAway = (event) => {
    const nextTime = Number(event.target.value)
    if (!Number.isFinite(nextTime)) return
    setSlideAwayTime(nextTime)

    if (slideAwayModeRef.current === 'audio' && slideAwayAudioRef.current) {
      slideAwayAudioRef.current.currentTime = nextTime
      return
    }
    try {
      slideAwayYtRef.current?.seekTo?.(nextTime, true)
    } catch {
      // Abaikan
    }
  }

  const isAnySongPlaying = isSpotifyActive || isSlideAwayPlaying
  const effectiveSpinning = isAnySongPlaying || isTapeSpinning

  return (
    <div className="space-y-6">
      {/* Pemutar audio tersembunyi untuk Slide Away - Oasis di dalam website */}
      <div
        ref={slideAwayHostRef}
        aria-hidden="true"
        className="pointer-events-none fixed bottom-0 right-0 z-0 h-[200px] w-[200px] overflow-hidden opacity-[0.01]"
      />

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
            Saat lagu di playlist atau lagu favorit diputar, musik latar otomatis mati dan
            langsung menyala lagi begitu selesai atau dijeda.
          </p>
        </div>
      </header>

      {/* Kartu Kaset Pita + Foto Playlist */}
      <section className="grid gap-6 lg:grid-cols-12 lg:items-start">
        {/* Kiri: Foto Cover Playlist + Kaset Retro */}
        <div className="relative flex flex-col gap-5 rounded-[22px] border border-[#E7DCD0] bg-[#FFFDF9] p-5 shadow-[0_18px_45px_-22px_rgba(92,68,54,0.16)] sm:p-6 lg:col-span-5">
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
              isExternalPlaying={isAnySongPlaying}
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

        {/* Kanan: Pemutar & Daftar Lagu Playlist Spotify + Lagu Favorit Slide Away */}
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
                {isAnySongPlaying ? 'Musik latar dimatikan otomatis' : 'Pilih lagu langsung di bawah'}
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

            {/* Kartu Pemutar Lagu Favorit Kita Berdua: Oasis - Slide Away langsung di website */}
            <div className="mt-4 rounded-[18px] border border-[#E7DCD0] bg-gradient-to-r from-[#FAF4EB] via-[#FFFDF9] to-[#FDF4F5] p-4 shadow-[0_8px_22px_-16px_rgba(92,68,54,0.2)]">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3.5">
                  <motion.div
                    animate={
                      isSlideAwayPlaying && !prefersReducedMotion
                        ? { rotate: 360 }
                        : { rotate: 0 }
                    }
                    transition={
                      isSlideAwayPlaying && !prefersReducedMotion
                        ? { duration: 4, repeat: Infinity, ease: 'linear' }
                        : { duration: 0.25 }
                    }
                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-2 border-[#4B342B] bg-[#2B211E] text-[#FAF4EB] shadow-sm"
                  >
                    <Disc3 className="h-6 w-6" aria-hidden="true" />
                  </motion.div>

                  <div className="min-w-0">
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.18em] text-[#9B2D20]">
                      <Heart className="h-3 w-3 fill-current" aria-hidden="true" />
                      <span>Lagu Favorit Kita Berdua</span>
                    </span>
                    <p className="mt-0.5 truncate font-serif text-lg font-bold text-[#2B211E]">
                      Slide Away
                    </p>
                    <p className="text-xs text-[#6E6560]">
                      Oasis &middot; <span className="italic">Definitely Maybe (1994)</span>
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleToggleSlideAway}
                  aria-label={isSlideAwayPlaying ? 'Jeda lagu Slide Away' : 'Putar lagu Slide Away'}
                  className={`inline-flex shrink-0 cursor-pointer items-center gap-2 self-start rounded-full px-4 py-2 text-xs font-medium shadow-xs transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B2D20] sm:self-center ${
                    isSlideAwayPlaying
                      ? 'bg-[#2B211E] text-[#FDF9F3] hover:bg-[#3E2F2A]'
                      : 'bg-[#9B2D20] text-[#FDF9F3] hover:bg-[#862419]'
                  }`}
                >
                  {isSlideAwayPlaying ? (
                    <>
                      <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Jeda Lagu</span>
                    </>
                  ) : (
                    <>
                      <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                      <span>Putar Lagu</span>
                    </>
                  )}
                </button>
              </div>

              {/* Bar progres pemutaran in-page */}
              {(isSlideAwayPlaying || slideAwayTime > 0 || slideAwayDuration > 0) && (
                <div className="mt-3 flex items-center gap-2.5 border-t border-[#E7DCD0]/70 pt-2.5">
                  <span className="w-10 text-[11px] font-medium tabular-nums text-[#6E6560]">
                    {formatTrackTime(slideAwayTime)}
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={slideAwayDuration > 0 ? slideAwayDuration : 100}
                    value={Math.min(slideAwayTime, slideAwayDuration || 100)}
                    onChange={handleSeekSlideAway}
                    aria-label="Atur waktu lagu Slide Away"
                    className="h-1.5 flex-1 cursor-pointer accent-[#9B2D20]"
                  />
                  <span className="w-10 text-right text-[11px] font-medium tabular-nums text-[#6E6560]">
                    {slideAwayDuration > 0 ? formatTrackTime(slideAwayDuration) : '06:32'}
                  </span>
                </div>
              )}
            </div>
          </div>

          <p className="mt-3 text-xs italic leading-relaxed text-[#6E6560]">
            &ldquo;Cinta yang mendalam, keinginan untuk melarikan diri dari kerumitan hidup bersama
            pasangan, serta harapan besar untuk mempertahankan hubungan di tengah ketidakpastian.&rdquo;
          </p>
        </div>
      </section>
    </div>
  )
}

export default CassettePlaylist
