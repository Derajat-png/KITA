import { useEffect, useRef, useState } from 'react'
import { Music } from 'lucide-react'
import { loadSpotifyIframeAPI } from '../utils/spotifyApi'

const SPOTIFY_TRACK_ID = '3hEfpBHxgieRLz4t3kLNEg'
const SPOTIFY_TRACK_URI = `spotify:track:${SPOTIFY_TRACK_ID}`
const LOCAL_AUDIO_PATH = '/music/about-you.mp3'
const DEFAULT_VOLUME = 70
const DUCKED_VOLUME = 10
const MUTED_VOLUME = 0

function resolveTargetVolume(volumeMode, ducked) {
  if (volumeMode === 'muted') return MUTED_VOLUME
  if (volumeMode === 'ducked' || ducked) return DUCKED_VOLUME
  return DEFAULT_VOLUME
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
 * Pemutar musik latar ("About You – The 1975"):
 * 1) Memprioritaskan `/music/about-you.mp3` jika tersedia di `public/music/`.
 * 2) Memutar langsung dari link Spotify (`3hEfpBHxgieRLz4t3kLNEg`) melalui Spotify IFrame API
 *    agar terhindar dari pemblokiran embed YouTube di Vercel/HTTPS.
 * Otomatis berhenti saat video atau lagu di tab Playlist diputar, dan menyala lagi setelah selesai.
 */
export function MusicPlayer({
  spotifyUri = SPOTIFY_TRACK_URI,
  ducked = false,
  volumeMode,
}) {
  const containerRef = useRef(null)
  const spotifyControllerRef = useRef(null)
  const audioRef = useRef(null)
  const modeRef = useRef('none') // 'audio' | 'spotify' | 'none'
  const isReadyRef = useRef(false)
  const isPlayingRef = useRef(false)
  const hasStartedSpotifyRef = useRef(false)
  const resolvedVolume = resolveTargetVolume(volumeMode, ducked)
  const targetVolumeRef = useRef(resolvedVolume)
  const currentVolumeRef = useRef(resolvedVolume)
  const isSuspendedRef = useRef(volumeMode === 'muted' || volumeMode === 'ducked' || ducked)

  const [needsGestureHint, setNeedsGestureHint] = useState(false)

  useEffect(() => {
    let isCancelled = false
    let autoplayCheckId = null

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
            if (isCancelled) return
            isPlayingRef.current = true
            setNeedsGestureHint(false)
          },
          () => {
            if (!isCancelled) setNeedsGestureHint(true)
          }
        )
      }
    }

    const startSpotifyEmbed = async () => {
      try {
        const IFrameAPI = await loadSpotifyIframeAPI()
        if (isCancelled || !containerRef.current) return

        const hostEl = document.createElement('div')
        containerRef.current.innerHTML = ''
        containerRef.current.appendChild(hostEl)
        modeRef.current = 'spotify'

        IFrameAPI.createController(
          hostEl,
          {
            uri: spotifyUri,
            width: '280',
            height: '80',
          },
          (controller) => {
            if (isCancelled) {
              controller?.destroy?.()
              return
            }
            spotifyControllerRef.current = controller
            isReadyRef.current = true

            controller.addListener('ready', () => {
              if (isCancelled || isSuspendedRef.current) return
              try {
                controller.play?.()
              } catch {
                // Abaikan jika browser butuh interaksi pertama
              }

              // Jika browser HTTPS/mobile menahan autoplay sebelum ada ketukan,
              // tampilkan mini-kartu Spotify sekali ketuk agar musik pasti bisa dinyalakan
              autoplayCheckId = window.setTimeout(() => {
                if (isCancelled || isSuspendedRef.current) return
                if (!isPlayingRef.current) {
                  setNeedsGestureHint(true)
                }
              }, 900)
            })

            controller.addListener('playback_update', (event) => {
              if (isCancelled) return
              const data = event?.data
              if (!data) return

              const playing = !data.isPaused
              isPlayingRef.current = playing

              if (playing) {
                hasStartedSpotifyRef.current = true
                setNeedsGestureHint(false)
              }

              // Putar ulang otomatis saat lagu selesai jika tidak sedang dijeda oleh video/playlist
              if (
                data.isPaused &&
                !isSuspendedRef.current &&
                data.duration > 0 &&
                data.position >= data.duration - 400
              ) {
                try {
                  controller.seek?.(0)
                  controller.play?.()
                } catch {
                  // Abaikan jika controller sedang transisi
                }
              }
            })
          }
        )
      } catch {
        // Abaikan jika Spotify API gagal dimuat
      }
    }

    const initMusic = async () => {
      const hasMp3 = await checkLocalAudioExists()
      if (isCancelled) return

      if (hasMp3) {
        startHtml5Audio()
      } else {
        await startSpotifyEmbed()
      }
    }

    initMusic()

    const ensureAudioPlaying = () => {
      if (!isReadyRef.current || isSuspendedRef.current) return

      if (modeRef.current === 'audio' && audioRef.current) {
        const audio = audioRef.current
        audio.volume = targetVolumeRef.current / 100
        if (audio.paused) {
          audio.play().then(
            () => {
              isPlayingRef.current = true
              setNeedsGestureHint(false)
            },
            () => {}
          )
        } else {
          setNeedsGestureHint(false)
        }
        return
      }

      if (modeRef.current === 'spotify' && spotifyControllerRef.current && !isPlayingRef.current) {
        try {
          spotifyControllerRef.current.play?.()
        } catch {
          // Abaikan jika browser meminta ketukan langsung di tombol Play mini Spotify
        }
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
        spotifyControllerRef.current?.destroy?.()
      } catch {
        // Abaikan error saat unmount
      }
      spotifyControllerRef.current = null
      isReadyRef.current = false
      isPlayingRef.current = false
      hasStartedSpotifyRef.current = false
      modeRef.current = 'none'
    }
  }, [spotifyUri])

  // Pause/resume musik latar saat video di Image atau lagu di Playlist Spotify sedang berputar
  useEffect(() => {
    const shouldMuteAudio = volumeMode === 'muted'
    const shouldPauseSpotify = volumeMode === 'muted' || volumeMode === 'ducked' || ducked
    const nextTarget = resolveTargetVolume(volumeMode, ducked)
    isSuspendedRef.current = modeRef.current === 'spotify' ? shouldPauseSpotify : shouldMuteAudio
    targetVolumeRef.current = nextTarget

    if (!isReadyRef.current) {
      currentVolumeRef.current = nextTarget
      return undefined
    }

    // Mode MP3 lokal mendukung kontrol volume halus
    if (modeRef.current === 'audio' && audioRef.current) {
      const audio = audioRef.current
      if (!shouldMuteAudio && audio.paused) {
        audio.play().catch(() => {})
      }

      const startVol = currentVolumeRef.current
      if (startVol === nextTarget) {
        if (shouldMuteAudio) audio.pause()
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
          if (shouldMuteAudio) audio.pause()
          window.clearInterval(fadeId)
        }
      }, 35)

      return () => window.clearInterval(fadeId)
    }

    // Mode Spotify Embed tidak punya setVolume API, jadi dijeda & dilanjutkan otomatis
    const controller = spotifyControllerRef.current
    if (modeRef.current === 'spotify' && controller) {
      try {
        if (shouldPauseSpotify) {
          if (isPlayingRef.current) {
            controller.pause?.()
          }
        } else if (!isPlayingRef.current && hasStartedSpotifyRef.current) {
          controller.resume?.()
        }
      } catch {
        // Abaikan jika controller belum siap
      }
    }

    return undefined
  }, [ducked, volumeMode])

  const showPromptBox = needsGestureHint && volumeMode !== 'muted' && !ducked

  return (
    <div
      className={
        showPromptBox
          ? 'fixed bottom-4 left-4 z-40 rounded-2xl border border-[#E7DCD0] bg-[#FFFDF9]/95 p-2.5 shadow-xl sm:bottom-6 sm:left-6'
          : 'pointer-events-none fixed bottom-0 left-0 z-0 h-[80px] w-[280px] overflow-hidden opacity-[0.01]'
      }
    >
      {showPromptBox && (
        <div className="mb-1.5 flex items-center gap-1.5 px-1 text-[11px] font-semibold text-[#9B2D20]">
          <Music className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Tekan Play untuk memutar lagu latar</span>
        </div>
      )}
      <div ref={containerRef} className="h-[80px] w-[280px] overflow-hidden rounded-xl" />
    </div>
  )
}

export default MusicPlayer
