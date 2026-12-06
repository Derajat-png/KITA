let spotifyIframeApiPromise = null
let cachedSpotifyIFrameApi = null

/**
 * Memuat Spotify Embed IFrame API sekali saja agar MusicPlayer dan CassettePlaylist
 * dapat memakainya bersamaan tanpa saling menimpa callback global.
 */
export function loadSpotifyIframeAPI() {
  if (typeof window === 'undefined') return Promise.reject(new Error('No window'))
  if (cachedSpotifyIFrameApi) return Promise.resolve(cachedSpotifyIFrameApi)
  if (spotifyIframeApiPromise) return spotifyIframeApiPromise

  spotifyIframeApiPromise = new Promise((resolve, reject) => {
    const timeoutId = window.setTimeout(() => {
      spotifyIframeApiPromise = null
      reject(new Error('Timeout memuat Spotify IFrame API'))
    }, 8000)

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
        spotifyIframeApiPromise = null
        reject(new Error('Gagal memuat Spotify IFrame API'))
      }
      document.head.appendChild(tag)
    }
  })

  return spotifyIframeApiPromise
}
