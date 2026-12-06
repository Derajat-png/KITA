import { useEffect, useRef, useState } from 'react'
import { Music } from 'lucide-react'

const YOUTUBE_VIDEO_ID = 'tGv7CUutzqU'
const LOCAL_AUDIO_PATH = '/music/about-you.mp3'
const DEFAULT_VOLUME = 70
const DUCKED_VOLUME = 10
const MUTED_VOLUME = 0

function resolveTargetVolume(volumeMode, ducked) {
  if (volumeMode === 'muted') return MUTED_VOLUME
  if (volumeMode === 'ducked' || ducked) return DUCKED_VOLUME
  return DEFAULT_VOLUME
}

let ytApiPromise = null

/**
 * Memuat YouTube IFrame Player API sekali saja secara aman.
 */
function loadYouTubeIframeAPI() {
  if (typeof window === 'undefined') return Promise.reject(new Error('No window'))
  if (window.YT && window.YT.Player) return Promise.resolve(window.YT)
  if (ytApiPromise) return ytApiPromise

  ytApiPromise = new Promise((resolve, reject) => {
    const timeoutId = window.setTimeout(() => {
      reject(new Error('Timeout memuat YouTube IFrame API'))
    }, 8000)

    const previousReady = window.onYouTubeIframeAPIReady
    window.onYouTubeIframeAPIReady = () => {
      window.clearTimeout(timeoutId)
      if (typeof previousReady === 'function') previousReady()
      resolve(window.YT)
    }

    const existingScript = document.querySelector(
      'script[src="https://www.youtube.com/iframe_api"]'
    )
    if (!existingScript) {
      const tag = document.createElement('script')
      tag.src = 'https://www.youtube.com/iframe_api'
      tag.async = true
      tag.onerror = () => {
        window.clearTimeout(timeoutId)
        reject(new Error('Gagal memuat YouTube IFrame API'))
      }
      document.head.appendChild(tag)
    }
  })

  return ytApiPromise
}

async function checkLocalAudioExists() {
  try {
    const res = await fetch(LOCAL_AUDIO_PATH, { method: 'HEAD' })
    const contentType = res.headers.get('content-type') || ''
    return res.ok && contentType.toLowerCase().includes('audio')
  } catch {
    return false
  }
}

/**
 * Pemutar musik latar otomatis:
 * 1) Memprioritaskan file lokal `/music/about-you.mp3` jika tersedia (100% bebas blokir embed).
 * 2) Jika belum ada MP3 lokal, memutar YouTube ("About You – The 1975") dengan
 *    kebijakan autoplay & referrer HTTPS yang kompatibel di Vercel/mobile.
 */
export function MusicPlayer({ videoId = YOUTUBE_VIDEO_ID, ducked = false, volumeMode }) {
  const containerRef = useRef(null)
  const ytPlayerRef = useRef(null)
  const audioRef = useRef(null)
  const modeRef = useRef('none') // 'audio' | 'youtube' | 'none'
  const isReadyRef = useRef(false)
  const resolvedVolume = resolveTargetVolume(volumeMode, ducked)
  const targetVolumeRef = useRef(resolvedVolume)
  const currentVolumeRef = useRef(resolvedVolume)
  const isSuspendedRef = useRef(volumeMode === 'muted')

  const [needsGestureHint, setNeedsGestureHint] = useState(false)

  useEffect(() => {
    let isCancelled = false
    let autoplayCheckId = null
    let triedNoCookieFallback = false

    const startHtml5Audio = () => {
      const audio = new Audio(LOCAL_AUDIO_PATH)
      audio.loop = true
      audio.preload = 'auto'
      audio.volume = targetVolumeRef.current / 100
      audioRef.current = audio
      modeRef.current = 'audio'
      isReadyRef.current = true

      if (!isSuspendedRef.current) {
        audio.play().then(
          () => {
            if (!isCancelled) setNeedsGestureHint(false)
          },
          () => {
            if (!isCancelled) setNeedsGestureHint(true)
          }
        )
      }
    }

    const createYouTubePlayer = (YT, host) => {
      if (isCancelled || !containerRef.current) return
      try {
        ytPlayerRef.current?.destroy?.()
      } catch {
        // Abaikan error saat destroy
      }

      const mountEl = document.createElement('div')
      containerRef.current.innerHTML = ''
      containerRef.current.appendChild(mountEl)
      modeRef.current = 'youtube'

      ytPlayerRef.current = new YT.Player(mountEl, {
        width: '200',
        height: '200',
        host,
        videoId,
        playerVars: {
          autoplay: 1,
          controls: 0,
          disablekb: 1,
          fs: 0,
          loop: 1,
          playlist: videoId,
          modestbranding: 1,
          playsinline: 1,
          rel: 0,
          enablejsapi: 1,
          origin: window.location.origin,
        },
        events: {
          onReady: (event) => {
            if (isCancelled) return
            isReadyRef.current = true
            const player = event.target
            const iframe = player.getIframe?.()
            if (iframe) {
              iframe.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin')
              iframe.setAttribute('allow', 'autoplay; encrypted-media')
            }

            const initialVol = targetVolumeRef.current
            currentVolumeRef.current = initialVol
            player.setVolume(initialVol)

            if (isSuspendedRef.current) {
              player.pauseVideo?.()
              return
            }

            player.unMute()
            player.playVideo()

            // Di HTTPS/Vercel, browser sering memblokir autoplay bersuara sebelum ada ketukan user:
            // mulai muted jika diblokir lalu tampilkan petunjuk kecil sekali ketuk.
            autoplayCheckId = window.setTimeout(() => {
              if (isCancelled || isSuspendedRef.current) return
              try {
                const state = player.getPlayerState?.()
                if (state !== YT.PlayerState.PLAYING && state !== YT.PlayerState.BUFFERING) {
                  player.mute()
                  player.playVideo()
                  setNeedsGestureHint(true)
                } else if (player.isMuted?.()) {
                  setNeedsGestureHint(true)
                }
              } catch {
                // Abaikan jika player belum siap
              }
            }, 600)
          },
          onStateChange: (event) => {
            if (isCancelled || isSuspendedRef.current) return
            if (event.data === YT.PlayerState.PLAYING && !event.target.isMuted?.()) {
              setNeedsGestureHint(false)
            }
            if (
              event.data === YT.PlayerState.ENDED ||
              event.data === YT.PlayerState.PAUSED
            ) {
              event.target.playVideo()
            }
          },
          onError: () => {
            if (isCancelled) return
            if (!triedNoCookieFallback) {
              triedNoCookieFallback = true
              isReadyRef.current = false
              createYouTubePlayer(YT, 'https://www.youtube-nocookie.com')
            }
          },
        },
      })
    }

    const initMusic = async () => {
      const hasMp3 = await checkLocalAudioExists()
      if (isCancelled) return

      if (hasMp3) {
        startHtml5Audio()
        return
      }

      try {
        const YT = await loadYouTubeIframeAPI()
        if (isCancelled) return
        createYouTubePlayer(YT, 'https://www.youtube.com')
      } catch {
        // Abaikan jika API YouTube gagal dimuat
      }
    }

    initMusic()

    // Pada klik/ketukan pengguna, aktifkan suara & pastikan terus berputar
    const ensureAudioPlaying = () => {
      if (!isReadyRef.current || isSuspendedRef.current) return

      if (modeRef.current === 'audio' && audioRef.current) {
        const audio = audioRef.current
        audio.volume = targetVolumeRef.current / 100
        if (audio.paused) {
          audio.play().then(
            () => setNeedsGestureHint(false),
            () => {}
          )
        } else {
          setNeedsGestureHint(false)
        }
        return
      }

      const player = ytPlayerRef.current
      if (!player) return

      try {
        if (player.isMuted?.()) {
          player.unMute()
        }
        const vol = targetVolumeRef.current
        currentVolumeRef.current = vol
        player.setVolume(vol)
        const state = player.getPlayerState?.()
        if (state !== 1) {
          player.playVideo()
        }
        setNeedsGestureHint(false)
      } catch {
        // Abaikan jika player sedang dimuat
      }
    }

    window.addEventListener('click', ensureAudioPlaying, { capture: true, passive: true })
    window.addEventListener('touchend', ensureAudioPlaying, { capture: true, passive: true })
    window.addEventListener('keydown', ensureAudioPlaying, { capture: true })

    return () => {
      isCancelled = true
      if (autoplayCheckId) window.clearTimeout(autoplayCheckId)
      window.removeEventListener('click', ensureAudioPlaying, { capture: true })
      window.removeEventListener('touchend', ensureAudioPlaying, { capture: true })
      window.removeEventListener('keydown', ensureAudioPlaying, { capture: true })

      if (audioRef.current) {
        audioRef.current.pause()
        audioRef.current.src = ''
        audioRef.current = null
      }
      try {
        ytPlayerRef.current?.destroy?.()
      } catch {
        // Abaikan error saat unmount
      }
      ytPlayerRef.current = null
      isReadyRef.current = false
      modeRef.current = 'none'
    }
  }, [videoId])

  // Matikan/jeda atau kecilkan lagu latar saat Spotify/video diputar, lalu otomatis setel lagi saat selesai
  useEffect(() => {
    const shouldSuspend = volumeMode === 'muted'
    const nextTarget = resolveTargetVolume(volumeMode, ducked)
    isSuspendedRef.current = shouldSuspend
    targetVolumeRef.current = nextTarget

    if (!isReadyRef.current) {
      currentVolumeRef.current = nextTarget
      return undefined
    }

    // Mode audio MP3 lokal
    if (modeRef.current === 'audio' && audioRef.current) {
      const audio = audioRef.current
      if (!shouldSuspend && audio.paused) {
        audio.play().catch(() => {})
      }

      const startVol = currentVolumeRef.current
      if (startVol === nextTarget) {
        if (shouldSuspend) audio.pause()
        return undefined
      }

      const steps = 5
      let step = 0
      const fadeId = window.setInterval(() => {
        step += 1
        const nextVol = Math.round(startVol + (nextTarget - startVol) * (step / steps))
        currentVolumeRef.current = nextVol
        audio.volume = Math.max(0, Math.min(1, nextVol / 100))
        if (step >= steps) {
          if (shouldSuspend) audio.pause()
          window.clearInterval(fadeId)
        }
      }, 35)

      return () => window.clearInterval(fadeId)
    }

    // Mode YouTube IFrame Player
    const player = ytPlayerRef.current
    if (!player || typeof player.setVolume !== 'function') {
      currentVolumeRef.current = nextTarget
      return undefined
    }

    if (!shouldSuspend) {
      try {
        if (player.isMuted?.()) {
          player.unMute()
        }
        const state = player.getPlayerState?.()
        if (state !== 1) {
          player.playVideo?.()
        }
      } catch {
        // Abaikan jika player belum siap
      }
    }

    const startVol = currentVolumeRef.current
    if (startVol === nextTarget) {
      if (shouldSuspend) {
        try {
          player.pauseVideo?.()
        } catch {
          // Abaikan jika player belum siap
        }
      }
      return undefined
    }

    const steps = 5
    let step = 0
    const fadeId = window.setInterval(() => {
      step += 1
      const progress = step / steps
      const nextVol = Math.round(startVol + (nextTarget - startVol) * progress)
      currentVolumeRef.current = nextVol
      try {
        player.setVolume(nextVol)
        if (step >= steps && shouldSuspend) {
          player.pauseVideo?.()
        }
      } catch {
        // Abaikan jika player belum siap
      }
      if (step >= steps) {
        window.clearInterval(fadeId)
      }
    }, 35)

    return () => window.clearInterval(fadeId)
  }, [ducked, volumeMode])

  return (
    <>
      <div
        ref={containerRef}
        aria-hidden="true"
        className="pointer-events-none fixed bottom-0 right-0 z-0 h-[200px] w-[200px] overflow-hidden opacity-[0.01]"
      />
      {needsGestureHint && volumeMode !== 'muted' && (
        <div
          aria-live="polite"
          className="pointer-events-none fixed left-1/2 top-3 z-50 -translate-x-1/2 rounded-full border border-[#E7DCD0] bg-[#FFFDF9]/95 px-3.5 py-1.5 text-[11px] font-medium text-[#9B2D20] shadow-sm"
        >
          <span className="inline-flex items-center gap-1.5">
            <Music className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Ketuk layar di mana saja untuk mengaktifkan musik</span>
          </span>
        </div>
      )}
    </>
  )
}

export default MusicPlayer
