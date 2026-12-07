import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react'
import { AnimatePresence, MotionConfig } from 'framer-motion'
import { CountdownGate } from './components/CountdownGate'
import { MusicPlayer } from './components/MusicPlayer'
import {
  fetchServerLockStatus,
  isBeforeAnnivUnlock,
} from './utils/countdown'
import {
  deletePersistedPhoto,
  loadPersistedGallery,
  saveCustomPhoto,
  updatePersistedPhoto,
} from './utils/galleryStorage'

const EnvelopeIntro = lazy(() => import('./components/EnvelopeIntro'))
const Dashboard = lazy(() => import('./components/Dashboard'))

export function App() {
  // Terkunci ketat sampai tanggal 6 Januari waktu server; Superadmin hanya aktif di memori tab
  const [serverClockAnchor, setServerClockAnchor] = useState(null)
  const [isLockChecked, setIsLockChecked] = useState(false)
  const [isTimeUnlocked, setIsTimeUnlocked] = useState(false)
  const [isSuperadmin, setIsSuperadmin] = useState(false)
  const [superadminToken, setSuperadminToken] = useState('')
  const [hasOpenedIntro, setHasOpenedIntro] = useState(false)

  const [starterImages, setStarterImages] = useState([])
  const [customPhotos, setCustomPhotos] = useState([])
  const [deletedIds, setDeletedIds] = useState([])
  const [storageMode, setStorageMode] = useState('browser')
  const [isMusicDucked, setIsMusicDucked] = useState(false)
  const [isSpotifyPlaying, setIsSpotifyPlaying] = useState(false)

  const canEnterSite = isLockChecked && (isTimeUnlocked || isSuperadmin)

  // Sinkronkan waktu tepercaya dari server sebelum menampilkan isi apa pun
  useEffect(() => {
    let isCancelled = false
    fetchServerLockStatus().then((status) => {
      if (isCancelled) return
      if (status) {
        setServerClockAnchor(status)
        setIsTimeUnlocked(status.isTimeUnlocked)
      } else {
        setIsTimeUnlocked(!isBeforeAnnivUnlock())
      }
      setIsLockChecked(true)
    })
    return () => {
      isCancelled = true
    }
  }, [])

  // Muat isi galeri & aset foto bawaan hanya setelah akses benar-benar terbuka
  useEffect(() => {
    if (!canEnterSite) {
      return undefined
    }

    let isCancelled = false
    Promise.all([
      import('./utils/galleryDefaults'),
      loadPersistedGallery(superadminToken),
    ]).then(([defaultsModule, persisted]) => {
      if (isCancelled) return
      setStarterImages(defaultsModule.INITIAL_GALLERY_IMAGES ?? [])
      setCustomPhotos(persisted.customPhotos ?? [])
      setDeletedIds(persisted.deletedIds ?? [])
      if (persisted.storageMode) {
        setStorageMode(persisted.storageMode)
      }
    })

    return () => {
      isCancelled = true
    }
  }, [canEnterSite, superadminToken])

  const galleryImages = useMemo(() => {
    if (!canEnterSite) return []
    const deletedSet = new Set(deletedIds)
    const customMap = new Map(customPhotos.map((item) => [item.id, item]))
    const mergedStarters = starterImages.map((item) => customMap.get(item.id) ?? item)
    const pureCustoms = customPhotos.filter(
      (item) => !starterImages.some((starter) => starter.id === item.id)
    )
    return [...mergedStarters, ...pureCustoms].filter((item) => !deletedSet.has(item.id))
  }, [canEnterSite, starterImages, customPhotos, deletedIds])

  const handleAddImage = (newImage) => {
    if (!canEnterSite) return
    const photoWithMeta = {
      ...newImage,
      isCustom: true,
      createdAt: Date.now(),
    }
    setCustomPhotos((prev) => [...prev, photoWithMeta])
    saveCustomPhoto(photoWithMeta, superadminToken).then((persistedItem) => {
      if (!persistedItem) return
      if (
        photoWithMeta.src?.startsWith('blob:') &&
        persistedItem.src &&
        persistedItem.src !== photoWithMeta.src
      ) {
        URL.revokeObjectURL(photoWithMeta.src)
      }
      setCustomPhotos((prev) =>
        prev.map((item) =>
          item.id === photoWithMeta.id
            ? {
              ...item,
              src: persistedItem.src ?? item.src,
              thumbSrc: persistedItem.thumbSrc ?? item.thumbSrc,
              fileHash: persistedItem.fileHash ?? item.fileHash,
              blob: undefined,
            }
            : item
        )
      )
    })
  }

  const handleUpdateImage = (updatedImage) => {
    if (!canEnterSite || !updatedImage?.id) return
    const existing = galleryImages.find((item) => item.id === updatedImage.id)
    if (!existing) return

    if (
      updatedImage.blob instanceof Blob &&
      existing.src?.startsWith('blob:') &&
      existing.src !== updatedImage.src
    ) {
      URL.revokeObjectURL(existing.src)
    }

    const merged = {
      ...existing,
      ...updatedImage,
      isCustom: true,
      createdAt: existing.createdAt ?? Date.now(),
    }

    setCustomPhotos((prev) => {
      const existsInCustom = prev.some((item) => item.id === merged.id)
      return existsInCustom
        ? prev.map((item) => (item.id === merged.id ? merged : item))
        : [...prev, merged]
    })

    updatePersistedPhoto(merged, superadminToken).then((persistedItem) => {
      if (!persistedItem) return
      if (
        merged.src?.startsWith('blob:') &&
        persistedItem.src &&
        persistedItem.src !== merged.src
      ) {
        URL.revokeObjectURL(merged.src)
      }
      setCustomPhotos((prev) =>
        prev.map((item) =>
          item.id === merged.id
            ? {
                ...item,
                ...persistedItem,
                src: persistedItem.src || item.src,
                thumbSrc: persistedItem.thumbSrc ?? item.thumbSrc,
                fileHash: persistedItem.fileHash ?? item.fileHash,
                blob: undefined,
              }
            : item
        )
      )
    })
  }

  const handleDeleteImage = (imageId) => {
    if (!canEnterSite) return
    const target = customPhotos.find((item) => item.id === imageId)
    if (target?.src?.startsWith('blob:')) {
      URL.revokeObjectURL(target.src)
    }
    if (target?.thumbSrc?.startsWith('blob:')) {
      URL.revokeObjectURL(target.thumbSrc)
    }
    const isCustom = Boolean(target)
    const isStarter = starterImages.some((item) => item.id === imageId)
    if (isCustom) {
      setCustomPhotos((prev) => prev.filter((item) => item.id !== imageId))
      deletePersistedPhoto(imageId, true, superadminToken)
    }
    if (isStarter || !isCustom) {
      setDeletedIds((prev) => (prev.includes(imageId) ? prev : [...prev, imageId]))
      deletePersistedPhoto(imageId, false, superadminToken)
    }
  }

  const handleUnlockGate = ({ mode, token } = {}) => {
    if (mode === 'superadmin') {
      setSuperadminToken(token ?? '')
      setIsSuperadmin(true)
    } else {
      setIsTimeUnlocked(true)
    }
  }

  const handleResetPlaylistBgmMute = useCallback(() => {
    setIsSpotifyPlaying(false)
  }, [])

  return (
    // Hormati preferensi aksesibilitas prefers-reduced-motion pengguna di seluruh komponen
    <MotionConfig reducedMotion="user">
      {/* Pemutar musik tetap aktif terus dari intro hingga Dashboard */}
      <MusicPlayer
        volumeMode={
          isSpotifyPlaying || isMusicDucked
            ? 'muted'
            : 'normal'
        }
      />

      <Suspense fallback={null}>
        <AnimatePresence mode="wait">
          {!isLockChecked ? (
            <div
              key="lock-checking"
              aria-hidden="true"
              className="min-h-svh w-full bg-[radial-gradient(circle_at_center,#F7F2E9_0%,#EBE2D3_100%)]"
            />
          ) : !canEnterSite ? (
            <CountdownGate
              key="countdown-gate"
              serverClockAnchor={serverClockAnchor}
              onUnlock={handleUnlockGate}
            />
          ) : !hasOpenedIntro ? (
            <EnvelopeIntro
              key="envelope-intro"
              onComplete={() => setHasOpenedIntro(true)}
            />
          ) : (
            <Dashboard
              key="dashboard"
              images={galleryImages}
              storageMode={storageMode}
              superadminToken={superadminToken}
              onAddImage={handleAddImage}
              onUpdateImage={handleUpdateImage}
              onDeleteImage={handleDeleteImage}
              onVideoPlayingChange={setIsMusicDucked}
              onSpotifyPlayingChange={setIsSpotifyPlaying}
              onResetPlaylistBgmMute={handleResetPlaylistBgmMute}
              onReplayIntro={() => {
                setIsMusicDucked(false)
                setIsSpotifyPlaying(false)
                setHasOpenedIntro(false)
              }}
            />
          )}
        </AnimatePresence>
      </Suspense>
    </MotionConfig>
  )
}

export default App
