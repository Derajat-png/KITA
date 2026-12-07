import { useEffect, useRef } from 'react'
import { loadYouTubeIframeAPI } from '../utils/youtubeApi'

const YOUTUBE_CANDIDATE_IDS = ['tGv7CUutzqU', '2X06s7g0LqE', '7h2KxZgE8vc']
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
 * Pemutar musik latar otomatis tanpa tampilan kontrol/widget.
 * Berputar penuh dari awal (0:00) hingga selesai lalu mengulang terus tanpa pernah dijeda.
 */
export function MusicPlayer({
  videoIds = YOUTUBE_CANDIDATE_IDS,
  ducked = false,
  volumeMode,
}) {
  const ytContainerRef = useRef(null)
  const ytPlayerRef = useRef(null)
  const audioRef = useRef(null)
  const modeRef = useRef('none') // 'audio' | 'youtube' | 'none'
  const isReadyRef = useRef(false)
  const hasAudibleStartedRef = useRef(false)

  const resolvedVolume = resolveTargetVolume(volumeMode, ducked)
  const targetVolumeRef = useRef(resolvedVolume)
  const currentVolumeRef = useRef(resolvedVolume)

  useEffect(() => {
    let isCancelled = false
    let autoplayCheckId = null

    const candidatePairs = []
    for (const id of videoIds) {
      candidatePairs.push({ id, host: 'https://www.youtube.com' })
      candidatePairs.push({ id, host: 'https://www.youtube-nocookie.com' })
    }
    let attemptIndex = 0

    const startHtml5Audio = () => {
      const audio = new Audio(LOCAL_AUDIO_PATH)
      audio.loop = true
      audio.preload = 'auto'
      audio.currentTime = 0
      audio.volume = targetVolumeRef.current / 100
      audioRef.current = audio
      modeRef.current = 'audio'
      isReadyRef.current = true

      audio.play().then(
        () => {
          if (!isCancelled) hasAudibleStartedRef.current = true
        },
        () => {
          // Akan langsung berputar penuh dari 0:00 pada sentuhan pertama jika browser memblokir autoplay awal
        }
      )
    }

    const createYouTubePlayer = (YT, pairIndex) => {
      if (isCancelled || !ytContainerRef.current) return
      const candidate = candidatePairs[pairIndex]
      if (!candidate) return

      try {
        ytPlayerRef.current?.destroy?.()
      } catch {
        // Abaikan error saat destroy
      }

      const mountEl = document.createElement('div')
      ytContainerRef.current.innerHTML = ''
      ytContainerRef.current.appendChild(mountEl)
      modeRef.current = 'youtube'

      ytPlayerRef.current = new YT.Player(mountEl, {
        width: '200',
        height: '200',
        host: candidate.host,
        videoId: candidate.id,
        playerVars: {
          autoplay: 1,
          mute: 1,
          controls: 0,
          disablekb: 1,
          fs: 0,
          loop: 1,
          playlist: candidate.id,
          modestbranding: 1,
          playsinline: 1,
          rel: 0,
          start: 0,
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
            if (initialVol === 0) {
              player.mute()
            } else {
              player.unMute()
            }
            player.playVideo()

            autoplayCheckId = window.setTimeout(() => {
              if (isCancelled) return
              try {
                const state = player.getPlayerState?.()
                if (state !== YT.PlayerState.PLAYING && state !== YT.PlayerState.BUFFERING) {
                  player.mute()
                  player.playVideo()
                } else if (!player.isMuted?.() || targetVolumeRef.current === 0) {
                  hasAudibleStartedRef.current = true
                }
              } catch {
                // Abaikan jika player belum siap
              }
            }, 450)
          },
          onStateChange: (event) => {
            if (isCancelled) return
            if (event.data === YT.PlayerState.PLAYING && !event.target.isMuted?.()) {
              hasAudibleStartedRef.current = true
            }
            if (targetVolumeRef.current === 0 && !event.target.isMuted?.()) {
              event.target.mute?.()
              event.target.setVolume?.(0)
            }
            if (event.data === YT.PlayerState.ENDED) {
              event.target.seekTo?.(0, true)
              event.target.playVideo()
              return
            }
            if (event.data === YT.PlayerState.PAUSED) {
              event.target.playVideo()
            }
          },
          onError: () => {
            if (isCancelled) return
            attemptIndex += 1
            if (attemptIndex < candidatePairs.length) {
              isReadyRef.current = false
              createYouTubePlayer(YT, attemptIndex)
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
        createYouTubePlayer(YT, attemptIndex)
      } catch {
        // Abaikan jika API YouTube gagal dimuat
      }
    }

    initMusic()

    const ensureAudioPlaying = () => {
      if (!isReadyRef.current) return

      if (modeRef.current === 'audio' && audioRef.current) {
        const audio = audioRef.current
        const targetVol = targetVolumeRef.current
        audio.muted = targetVol === 0
        audio.volume = targetVol / 100
        if (!hasAudibleStartedRef.current) {
          audio.currentTime = 0
          hasAudibleStartedRef.current = true
        }
        if (audio.paused) {
          audio.play().catch(() => {})
        }
        return
      }

      const player = ytPlayerRef.current
      if (!player) return

      try {
        const wasMuted = Boolean(player.isMuted?.())
        const state = player.getPlayerState?.()
        const targetVol = targetVolumeRef.current
        if (targetVol === 0) {
          player.mute?.()
          player.setVolume?.(0)
        } else if (!hasAudibleStartedRef.current || wasMuted) {
          player.unMute()
          currentVolumeRef.current = targetVol
          player.setVolume(targetVol)
          if (!hasAudibleStartedRef.current) {
            player.seekTo?.(0, true)
            hasAudibleStartedRef.current = true
          }
        }
        if (state !== 1) {
          player.playVideo()
        }
      } catch {
        // Abaikan jika player sedang dimuat
      }
    }

    // Penjaga agar lagu tidak pernah berhenti/terjeda dan status mute selalu sinkron
    const keepAliveId = window.setInterval(() => {
      if (isCancelled || !isReadyRef.current || !hasAudibleStartedRef.current) return
      if (modeRef.current === 'audio' && audioRef.current) {
        audioRef.current.muted = targetVolumeRef.current === 0
        if (audioRef.current.paused) {
          audioRef.current.play().catch(() => {})
        }
        return
      }
      const player = ytPlayerRef.current
      if (!player) return
      try {
        if (targetVolumeRef.current === 0) {
          if (!player.isMuted?.()) {
            player.mute?.()
            player.setVolume?.(0)
          }
        } else if (player.isMuted?.()) {
          player.unMute?.()
          player.setVolume?.(targetVolumeRef.current)
        }
        const state = player.getPlayerState?.()
        if (state === 0) {
          player.seekTo?.(0, true)
          player.playVideo()
        } else if (state === 2) {
          player.playVideo()
        }
      } catch {
        // Abaikan jika player belum siap
      }
    }, 2000)

    window.addEventListener('click', ensureAudioPlaying, { capture: true, passive: true })
    window.addEventListener('touchend', ensureAudioPlaying, { capture: true, passive: true })
    window.addEventListener('keydown', ensureAudioPlaying, { capture: true })

    return () => {
      isCancelled = true
      if (autoplayCheckId) window.clearTimeout(autoplayCheckId)
      window.clearInterval(keepAliveId)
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
      hasAudibleStartedRef.current = false
      modeRef.current = 'none'
    }
  }, [videoIds])

  // Matikan suara background langsung saat Spotify/video dimulai, lalu nyalakan lagi saat selesai
  useEffect(() => {
    const nextTarget = resolveTargetVolume(volumeMode, ducked)
    const shouldSilence = nextTarget === 0
    targetVolumeRef.current = nextTarget

    if (!isReadyRef.current) {
      currentVolumeRef.current = nextTarget
      return undefined
    }

    if (modeRef.current === 'audio' && audioRef.current) {
      const audio = audioRef.current
      if (audio.paused) {
        audio.play().catch(() => {})
      }
      currentVolumeRef.current = nextTarget
      audio.muted = shouldSilence
      audio.volume = Math.max(0, Math.min(1, nextTarget / 100))
      return undefined
    }

    const player = ytPlayerRef.current
    if (!player || typeof player.setVolume !== 'function') {
      currentVolumeRef.current = nextTarget
      return undefined
    }

    currentVolumeRef.current = nextTarget
    try {
      if (shouldSilence) {
        player.mute?.()
        player.setVolume(0)
      } else {
        if (hasAudibleStartedRef.current) {
          player.unMute?.()
        }
        player.setVolume(nextTarget)
        const state = player.getPlayerState?.()
        if (state !== 1 && hasAudibleStartedRef.current) {
          player.playVideo?.()
        }
      }
    } catch {
      // Abaikan jika player belum siap
    }

    return undefined
  }, [ducked, volumeMode])

  return (
    <div
      ref={ytContainerRef}
      aria-hidden="true"
      className="pointer-events-none fixed bottom-0 right-0 z-0 h-[200px] w-[200px] overflow-hidden opacity-[0.01]"
    />
  )
}

export default MusicPlayer
