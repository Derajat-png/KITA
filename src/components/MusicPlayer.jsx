import { useEffect, useRef } from 'react'

const YOUTUBE_VIDEO_ID = 'tGv7CUutzqU'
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

  ytApiPromise = new Promise((resolve) => {
    const previousReady = window.onYouTubeIframeAPIReady
    window.onYouTubeIframeAPIReady = () => {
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
      document.head.appendChild(tag)
    }
  })

  return ytApiPromise
}

/**
 * Pemutar musik latar otomatis tanpa tombol kontrol/pause.
 * Dipasang di App.jsx agar lagu "About You – The 1975" langsung berputar
 * sejak halaman dibuka dan terus berjalan tanpa henti hingga ke Dashboard.
 */
export function MusicPlayer({ videoId = YOUTUBE_VIDEO_ID, ducked = false, volumeMode }) {
  const containerRef = useRef(null)
  const playerRef = useRef(null)
  const isReadyRef = useRef(false)
  const resolvedVolume = resolveTargetVolume(volumeMode, ducked)
  const targetVolumeRef = useRef(resolvedVolume)
  const currentVolumeRef = useRef(resolvedVolume)
  const isSuspendedRef = useRef(volumeMode === 'muted')

  useEffect(() => {
    let isCancelled = false
    let autoplayCheckId = null

    const initPlayer = async () => {
      try {
        const YT = await loadYouTubeIframeAPI()
        if (isCancelled || !containerRef.current) return

        const mountEl = document.createElement('div')
        containerRef.current.innerHTML = ''
        containerRef.current.appendChild(mountEl)

        playerRef.current = new YT.Player(mountEl, {
          width: '200',
          height: '200',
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
            origin: window.location.origin,
          },
          events: {
            onReady: (event) => {
              if (isCancelled) return
              isReadyRef.current = true
              const player = event.target
              const initialVol = targetVolumeRef.current
              currentVolumeRef.current = initialVol
              player.setVolume(initialVol)
              if (isSuspendedRef.current) {
                player.pauseVideo?.()
                return
              }
              player.unMute()
              player.playVideo()

              // Jika browser memblokir autoplay bersuara sebelum ada gestur pengguna,
              // mulai secara muted lalu otomatis aktifkan suara pada interaksi pertama
              autoplayCheckId = window.setTimeout(() => {
                if (isCancelled || isSuspendedRef.current) return
                try {
                  const state = player.getPlayerState?.()
                  if (state !== YT.PlayerState.PLAYING && state !== YT.PlayerState.BUFFERING) {
                    player.mute()
                    player.playVideo()
                  }
                } catch {
                  // Abaikan jika player belum siap
                }
              }, 500)
            },
            onStateChange: (event) => {
              if (isCancelled || isSuspendedRef.current) return
              if (
                event.data === YT.PlayerState.ENDED ||
                event.data === YT.PlayerState.PAUSED
              ) {
                event.target.playVideo()
              }
            },
          },
        })
      } catch {
        // Abaikan jika API YouTube gagal dimuat
      }
    }

    initPlayer()

    // Pada sentuhan/klik/ketukan pertama di mana saja, aktifkan suara & pastikan terus berputar
    const ensureAudioPlaying = () => {
      if (!isReadyRef.current || isSuspendedRef.current) return
      const player = playerRef.current
      if (!player) return

      try {
        if (player.isMuted?.()) {
          player.unMute()
          const vol = targetVolumeRef.current
          currentVolumeRef.current = vol
          player.setVolume(vol)
        }
        const state = player.getPlayerState?.()
        if (state !== 1) {
          player.playVideo()
        }
      } catch {
        // Abaikan jika player sedang dimuat
      }
    }

    window.addEventListener('pointerdown', ensureAudioPlaying, { capture: true, passive: true })
    window.addEventListener('touchstart', ensureAudioPlaying, { capture: true, passive: true })
    window.addEventListener('click', ensureAudioPlaying, { capture: true, passive: true })
    window.addEventListener('keydown', ensureAudioPlaying, { capture: true })

    return () => {
      isCancelled = true
      if (autoplayCheckId) window.clearTimeout(autoplayCheckId)
      window.removeEventListener('pointerdown', ensureAudioPlaying, { capture: true })
      window.removeEventListener('touchstart', ensureAudioPlaying, { capture: true })
      window.removeEventListener('click', ensureAudioPlaying, { capture: true })
      window.removeEventListener('keydown', ensureAudioPlaying, { capture: true })

      try {
        playerRef.current?.destroy?.()
      } catch {
        // Abaikan error saat unmount
      }
      playerRef.current = null
      isReadyRef.current = false
    }
  }, [videoId])

  // Matikan/jeda atau kecilkan lagu latar saat Spotify/video diputar, lalu otomatis setel lagi saat selesai
  useEffect(() => {
    const shouldSuspend = volumeMode === 'muted'
    const nextTarget = resolveTargetVolume(volumeMode, ducked)
    isSuspendedRef.current = shouldSuspend
    targetVolumeRef.current = nextTarget

    const player = playerRef.current
    if (!isReadyRef.current || !player || typeof player.setVolume !== 'function') {
      currentVolumeRef.current = nextTarget
      return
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
      return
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
    <div
      ref={containerRef}
      aria-hidden="true"
      className="pointer-events-none fixed bottom-0 right-0 -z-10 h-[200px] w-[200px] overflow-hidden opacity-0"
    />
  )
}

export default MusicPlayer
