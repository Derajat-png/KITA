let ytApiPromise = null

/**
 * Memuat YouTube IFrame Player API sekali saja agar MusicPlayer dan CassettePlaylist
 * dapat memakainya bersamaan tanpa saling menimpa callback global.
 */
export function loadYouTubeIframeAPI() {
  if (typeof window === 'undefined') return Promise.reject(new Error('No window'))
  if (window.YT && window.YT.Player) return Promise.resolve(window.YT)
  if (ytApiPromise) return ytApiPromise

  ytApiPromise = new Promise((resolve, reject) => {
    const timeoutId = window.setTimeout(() => {
      ytApiPromise = null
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
        ytApiPromise = null
        reject(new Error('Gagal memuat YouTube IFrame API'))
      }
      document.head.appendChild(tag)
    }
  })

  return ytApiPromise
}
