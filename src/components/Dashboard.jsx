import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  CalendarHeart,
  Clock,
  Disc3,
  Download,
  Film,
  Heart,
  Image as ImageIcon,
  ImagePlus,
  LayoutDashboard,
  LayoutGrid,
  MailOpen,
  MoreVertical,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  Send,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react'
import { CassettePlaylist } from './CassettePlaylist'
import { ChatWidget } from './ChatWidget'
import { WishlistPage } from './WishlistPage'
import {
  CatPawSticker,
  CuteStickers,
  DaisySparkleSticker,
  HappyKittySticker,
  HeartSparkleSticker,
  KittyHeartSticker,
  PlushieHeartDoll,
  RibbonBowSticker,
} from './CuteStickers'
import { computeMediaFingerprint } from '../utils/mediaHash'
import { getCountdownToJan6, padTwo } from '../utils/countdown'

const WHATSAPP_NUMBER = '6287818895273'
const MAX_VIDEO_DURATION_SECONDS = 300

function formatDuration(totalSeconds) {
  if (!Number.isFinite(totalSeconds) || totalSeconds < 0) return '00:00'
  const rounded = Math.round(totalSeconds)
  const minutes = Math.floor(rounded / 60)
  const seconds = rounded % 60
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
}

function getMediaDownloadName(item) {
  const safeBase =
    (item?.title || 'kenangan')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'kenangan'

  const mime = item?.blob?.type || ''
  if (mime.includes('/')) {
    const rawExt = mime.split('/')[1].split(';')[0]
    const ext = rawExt === 'jpeg' ? 'jpg' : rawExt
    return `${safeBase}.${ext}`
  }

  if (typeof item?.src === 'string') {
    const dataMatch = item.src.match(/^data:[^/]+\/([^;]+);/)
    if (dataMatch) {
      const ext = dataMatch[1] === 'jpeg' ? 'jpg' : dataMatch[1]
      return `${safeBase}.${ext}`
    }
    const urlMatch = item.src.match(/\.([a-z0-9]{2,5})(?:\?|#|$)/i)
    if (urlMatch) {
      return `${safeBase}.${urlMatch[1].toLowerCase()}`
    }
  }

  return item?.mediaType === 'video' ? `${safeBase}.mp4` : `${safeBase}.jpg`
}

const MONTH_OPTIONS = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
]

const DAY_OPTIONS = Array.from({ length: 31 }, (_, idx) => String(idx + 1))

const WEEKDAY_OPTIONS = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu']

function getIndonesianWeekday(yearStr, monthName, dayStr) {
  const year = Number(yearStr)
  const monthIdx = MONTH_OPTIONS.indexOf(monthName)
  const day = Number(dayStr)
  if (!/^\d{4}$/.test(String(yearStr).trim()) || monthIdx < 0 || !day) return ''

  const parsed = new Date(year, monthIdx, day)
  if (
    parsed.getFullYear() !== year ||
    parsed.getMonth() !== monthIdx ||
    parsed.getDate() !== day
  ) {
    return ''
  }

  return new Intl.DateTimeFormat('id-ID', { weekday: 'long' }).format(parsed)
}

/**
 * Membuat tautan WhatsApp otomatis ke nomor 087818895273 berurutan dari Tahun, Bulan, Tanggal, Hari, dan Jam.
 */
function buildWhatsAppMeetingUrl({ activity, year, month, day, weekday, time }) {
  const lines = [
    'Halo sayang, ini jadwal rencana ketemu kita ❤️',
    '',
    `✨ Kegiatan Ketemu: ${activity}`,
    `📆 Tahun: ${year}`,
    `🗓️ Bulan: ${month}`,
    `📅 Tanggal: ${day}`,
    `🌤️ Hari: ${weekday}`,
    `⏰ Jam: ${time} WIB`,
  ]
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(lines.join('\n'))}`
}

const STORY_PARAGRAPHS = [
  'Lucu ya, dari seorang yang awalnya ngeselin ini ternyata bisa jatuh cinta sama seseorang yang justru memberanikan diri untuk confess duluan.',
  'Dulu kita dipertemukan lewat Maps Bocah Kampung. Saat itu aku masih menjadi seseorang yang ngeselin dan kita sama-sama punya seseorang yang sedang diperjuangkan, sampai akhirnya kita sama-sama NT. Setelah itu, tanpa sengaja kita dipertemukan lagi di Malang. Jujur, waktu itu menyenangkan banget. Bahkan, aku masih ingat ketika kamu memberanikan diri mengusap kepalaku.',
  'Setelah kamu berencana pergi ke Jakarta, kamu mencoba menghubungi aku lagi. Dari situ, kita mulai bercerita lewat Discord sampai akhirnya kamu memberanikan diri untuk confess. Jujur, aku cukup kaget, tapi aku juga memberanikan diri untuk mengungkapkan perasaanku.',
  'Kamu tahu kenapa waktu itu aku membeli buku 3726 MDPL? Karena ada seseorang yang aku taruh di dalamnya, (Kamu). Dulu aku sempat berpikir bahwa kamu adalah seseorang yang cukup dikagumi, bukan untuk dimiliki. Tapi lucunya, ternyata aku bisa memiliki seseorang yang dulu hanya berani aku kagumi.',
  'Aku juga masih ingat first date kita di Jakarta. Aku senang melihat kamu begitu bahagia, apalagi ketika kamu memperkenalkan aku kepada keluargamu. Dari situ aku merasa bahwa kamu benar-benar serius menjalani hubungan ini.',
  'Sampai akhirnya kita sempat berpisah dan dipertemukan kembali di Malang. Banyak sekali kenangan yang masih aku ingat selama di Malang dan Sidoarjo. Aku juga berterima kasih karena kamu sudah memperkenalkan aku kepada keluarga besarmu. Maaf kalau sampai sekarang aku belum bisa melakukan hal yang sama karena jarak dan keadaan.',
]

/**
 * Menu titik tiga (⋮) yang menampilkan 3 aksi media:
 * Edit Foto/Video, Simpan/Unduh Foto/Video, dan Hapus Foto/Video.
 */
function MediaActionMenu({
  item,
  isOpen,
  onToggle,
  onEdit,
  onDownload,
  onDelete,
  direction = 'down',
  buttonClassName = '',
}) {
  const isVideo = item?.mediaType === 'video'

  return (
    <div
      className="relative"
      onClick={(event) => event.stopPropagation()}
      onPointerDown={(event) => event.stopPropagation()}
    >
      <button
        type="button"
        onClick={onToggle}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-label={`Menu opsi ${item?.title ?? 'media'}`}
        className={`flex cursor-pointer items-center justify-center rounded-full border border-[#E7DCD0] bg-[#FFFDF9]/95 text-[#2B211E] shadow-sm transition hover:border-[#9B2D20]/40 hover:bg-[#9B2D20] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B2D20] ${buttonClassName}`}
      >
        <MoreVertical className="h-4 w-4" aria-hidden="true" />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            role="menu"
            aria-label="Opsi media"
            initial={{ opacity: 0, scale: 0.94, y: direction === 'up' ? 6 : -6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: direction === 'up' ? 4 : -4 }}
            transition={{ duration: 0.14 }}
            className={`absolute right-0 z-40 w-44 rounded-2xl border border-[#E7DCD0] bg-[#FFFDF9] p-1.5 shadow-xl ${
              direction === 'up' ? 'bottom-full mb-2' : 'top-full mt-1.5'
            }`}
          >
            {onEdit && (
              <button
                type="button"
                role="menuitem"
                onClick={() => onEdit(item)}
                className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium text-[#2B211E] transition hover:bg-[#F5F1EA] hover:text-[#9B2D20]"
              >
                <Pencil className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{isVideo ? 'Edit Video' : 'Edit Foto'}</span>
              </button>
            )}

            <button
              type="button"
              role="menuitem"
              onClick={() => onDownload?.(item)}
              className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium text-[#2B211E] transition hover:bg-[#F5F1EA] hover:text-[#9B2D20]"
            >
              <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{isVideo ? 'Simpan / Unduh Video' : 'Simpan / Unduh Foto'}</span>
            </button>

            {onDelete && (
              <button
                type="button"
                role="menuitem"
                onClick={() => onDelete(item.id)}
                className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium text-[#9B2D20] transition hover:bg-[#F9E8E6]"
              >
                <Trash2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{isVideo ? 'Hapus Video' : 'Hapus Foto'}</span>
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

/**
 * Halaman utama setelah surat selesai dibuka, dilengkapi navbar untuk berpindah
 * antara tampilan Dashboard dan galeri Image.
 */
export function Dashboard({
  images = [],
  storageMode = 'browser',
  superadminToken = '',
  onAddImage,
  onUpdateImage,
  onDeleteImage,
  onVideoPlayingChange,
  onSpotifyPlayingChange,
  onResetPlaylistBgmMute,
  onReplayIntro,
}) {
  const prefersReducedMotion = useReducedMotion()
  const [activeTab, setActiveTab] = useState('dashboard')
  const [selectedImage, setSelectedImage] = useState(null)
  const [showDollSpeech, setShowDollSpeech] = useState(true)
  const activeSelectedImage = selectedImage
    ? (images.find((item) => item.id === selectedImage.id) ?? selectedImage)
    : null

  // State untuk pop-up tambah / edit foto & video (maks. 5 menit) di tab Image
  const [isAddModalOpen, setIsAddModalOpen] = useState(false)
  const [editingPhoto, setEditingPhoto] = useState(null)
  const [openMenuKey, setOpenMenuKey] = useState(null)
  const [mediaFilter, setMediaFilter] = useState('all')
  const [draftTitle, setDraftTitle] = useState('')
  const [draftCaption, setDraftCaption] = useState('')
  const [draftPreview, setDraftPreview] = useState('')
  const [draftFile, setDraftFile] = useState(null)
  const [draftMediaType, setDraftMediaType] = useState('image')
  const [draftDuration, setDraftDuration] = useState(null)
  const [draftFileHash, setDraftFileHash] = useState('')
  const [duplicateAlert, setDuplicateAlert] = useState(null)
  const [isValidatingMedia, setIsValidatingMedia] = useState(false)
  const [formError, setFormError] = useState('')
  const [isDragOver, setIsDragOver] = useState(false)
  const fileInputRef = useRef(null)
  const draftPreviewRef = useRef('')
  const mediaHashCacheRef = useRef(new Map())

  // Hitung mundur real-time menuju tanggal 6 Januari
  const [countdown, setCountdown] = useState(() => getCountdownToJan6())

  // State kotak input Schedule Rencana Maen -> langsung kirim ke WA 087818895273
  const [meetingActivity, setMeetingActivity] = useState('')
  const [meetingYear, setMeetingYear] = useState('')
  const [meetingMonth, setMeetingMonth] = useState('')
  const [meetingDay, setMeetingDay] = useState('')
  const [meetingWeekday, setMeetingWeekday] = useState('')
  const [meetingTime, setMeetingTime] = useState('')
  const [planError, setPlanError] = useState('')
  const [lastWaUrl, setLastWaUrl] = useState('')

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      setCountdown(getCountdownToJan6())
    }, 1000)
    return () => window.clearInterval(intervalId)
  }, [])

  // Balon bicara boneka muncul 3 detik lalu hilang 3 detik secara bergantian
  useEffect(() => {
    const intervalId = window.setInterval(() => {
      setShowDollSpeech((prev) => !prev)
    }, 3000)
    return () => window.clearInterval(intervalId)
  }, [])

  // Kembalikan suara musik latar bila pengguna keluar dari tab Playlist
  useEffect(() => {
    if (activeTab !== 'playlist') {
      onResetPlaylistBgmMute?.()
    }
  }, [activeTab, onResetPlaylistBgmMute])

  // Pastikan volume musik kembali normal saat pratinjau video ditutup atau diganti
  const hasActiveVideoPlayer =
    activeSelectedImage?.mediaType === 'video' ||
    (isAddModalOpen && draftMediaType === 'video')
  useEffect(() => {
    if (!hasActiveVideoPlayer) {
      onVideoPlayingChange?.(false)
    }
  }, [hasActiveVideoPlayer, onVideoPlayingChange])

  useEffect(() => {
    return () => {
      onVideoPlayingChange?.(false)
    }
  }, [onVideoPlayingChange])

  const syncWeekdayFromDate = (nextYear, nextMonth, nextDay) => {
    const autoWeekday = getIndonesianWeekday(nextYear, nextMonth, nextDay)
    if (autoWeekday) {
      setMeetingWeekday(autoWeekday)
    }
  }

  const handleSendMeetingToWa = (event) => {
    event.preventDefault()
    const trimmedActivity = meetingActivity.trim()
    const trimmedYear = meetingYear.trim()

    if (!trimmedActivity) {
      setPlanError('Isi kegiatan ketemu terlebih dahulu.')
      return
    }
    if (!trimmedYear || !/^\d{4}$/.test(trimmedYear)) {
      setPlanError('Masukkan tahun 4 digit yang valid (contoh: 2026).')
      return
    }
    if (!meetingMonth) {
      setPlanError('Pilih bulan terlebih dahulu.')
      return
    }
    if (!meetingDay) {
      setPlanError('Pilih tanggal terlebih dahulu.')
      return
    }
    if (!meetingWeekday) {
      setPlanError('Pilih hari terlebih dahulu.')
      return
    }
    if (!meetingTime) {
      setPlanError('Isi jam ketemu terlebih dahulu.')
      return
    }

    setPlanError('')
    const waUrl = buildWhatsAppMeetingUrl({
      activity: trimmedActivity,
      year: trimmedYear,
      month: meetingMonth,
      day: meetingDay,
      weekday: meetingWeekday,
      time: meetingTime,
    })
    setLastWaUrl(waUrl)
    window.open(waUrl, '_blank', 'noopener,noreferrer')
  }

  const resetModalDraft = (revokePreview = true) => {
    if (revokePreview && draftPreviewRef.current?.startsWith('blob:')) {
      URL.revokeObjectURL(draftPreviewRef.current)
    }
    draftPreviewRef.current = ''
    setEditingPhoto(null)
    setDraftTitle('')
    setDraftCaption('')
    setDraftPreview('')
    setDraftFile(null)
    setDraftMediaType('image')
    setDraftDuration(null)
    setDraftFileHash('')
    setIsValidatingMedia(false)
    setFormError('')
    setIsDragOver(false)
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const findDuplicateMedia = async (candidateHash, excludeId = null) => {
    if (!candidateHash) return null
    for (const item of images) {
      if (excludeId && item.id === excludeId) continue
      let itemHash = item.fileHash || mediaHashCacheRef.current.get(item.id)
      if (!itemHash && item.src) {
        try {
          const response = await fetch(item.src)
          if (response.ok) {
            const blob = await response.blob()
            itemHash = await computeMediaFingerprint(blob)
            if (itemHash) {
              mediaHashCacheRef.current.set(item.id, itemHash)
            }
          }
        } catch {
          // Lewati item jika tidak dapat dibaca
        }
      }
      if (itemHash && itemHash === candidateHash) {
        return item
      }
    }
    return null
  }

  useEffect(() => {
    if (!openMenuKey) return undefined
    const closeMenu = () => setOpenMenuKey(null)
    window.addEventListener('pointerdown', closeMenu)
    return () => window.removeEventListener('pointerdown', closeMenu)
  }, [openMenuKey])

  useEffect(() => {
    if (!selectedImage && !isAddModalOpen && !duplicateAlert && !openMenuKey) return
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        if (openMenuKey) {
          setOpenMenuKey(null)
        } else if (duplicateAlert) {
          setDuplicateAlert(null)
        } else if (isAddModalOpen) {
          setIsAddModalOpen(false)
          resetModalDraft(true)
        } else {
          setSelectedImage(null)
        }
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [selectedImage, isAddModalOpen, duplicateAlert, openMenuKey])

  const openAddModal = () => {
    resetModalDraft(true)
    setIsAddModalOpen(true)
  }

  const openEditModal = (photo) => {
    if (!photo) return
    setOpenMenuKey(null)
    setSelectedImage(null)
    resetModalDraft(true)
    setEditingPhoto(photo)
    setDraftTitle(photo.title ?? '')
    setDraftCaption(photo.caption ?? '')
    setDraftPreview(photo.src ?? '')
    setDraftMediaType(photo.mediaType ?? 'image')
    setDraftDuration(photo.durationSeconds ?? null)
    setDraftFileHash(photo.fileHash ?? '')
    setIsAddModalOpen(true)
  }

  const handleCancelAdd = () => {
    setIsAddModalOpen(false)
    resetModalDraft(true)
  }

  const readMediaFile = async (file) => {
    if (!file) return
    const isImage = file.type.startsWith('image/')
    const isVideo = file.type.startsWith('video/')

    if (!isImage && !isVideo) {
      setFormError('Pilih file foto atau video yang valid (JPG, PNG, WEBP, MP4, MOV, WEBM).')
      return
    }

    // Periksa sidik jari isi file agar foto atau video yang sama tidak bisa diinput ulang
    setIsValidatingMedia(true)
    setFormError('')
    const fingerprint = await computeMediaFingerprint(file)
    const duplicateItem = await findDuplicateMedia(fingerprint, editingPhoto?.id ?? null)

    if (duplicateItem) {
      setIsValidatingMedia(false)
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
      setDuplicateAlert({
        title: duplicateItem.title,
        mediaType: isVideo ? 'video' : 'image',
      })
      return
    }

    if (draftPreviewRef.current?.startsWith('blob:')) {
      URL.revokeObjectURL(draftPreviewRef.current)
      draftPreviewRef.current = ''
    }

    const nextObjectUrl = URL.createObjectURL(file)

    if (isImage) {
      draftPreviewRef.current = nextObjectUrl
      setDraftPreview(nextObjectUrl)
      setDraftFile(file)
      setDraftMediaType('image')
      setDraftDuration(null)
      setDraftFileHash(fingerprint)
      setIsValidatingMedia(false)
      setFormError('')
      return
    }

    // Validasi durasi video maksimal 5 menit (300 detik)
    const probeVideo = document.createElement('video')
    probeVideo.preload = 'metadata'
    probeVideo.src = nextObjectUrl

    probeVideo.onloadedmetadata = () => {
      const duration = probeVideo.duration
      setIsValidatingMedia(false)

      if (!Number.isFinite(duration) || duration <= 0) {
        URL.revokeObjectURL(nextObjectUrl)
        setFormError('Durasi video tidak terbaca. Coba pilih video MP4 atau WEBM lain.')
        return
      }

      if (duration > MAX_VIDEO_DURATION_SECONDS) {
        URL.revokeObjectURL(nextObjectUrl)
        setFormError(
          `Durasi video maksimal 5 menit (video ini ${formatDuration(duration)}).`
        )
        return
      }

      draftPreviewRef.current = nextObjectUrl
      setDraftPreview(nextObjectUrl)
      setDraftFile(file)
      setDraftMediaType('video')
      setDraftDuration(duration)
      setDraftFileHash(fingerprint)
      setFormError('')
    }

    probeVideo.onerror = () => {
      URL.revokeObjectURL(nextObjectUrl)
      setIsValidatingMedia(false)
      setFormError('Video gagal dimuat. Pastikan formatnya MP4, MOV, atau WEBM.')
    }
  }

  const handleFileInputChange = (event) => {
    readMediaFile(event.target.files?.[0])
  }

  const handleDropFile = (event) => {
    event.preventDefault()
    setIsDragOver(false)
    readMediaFile(event.dataTransfer.files?.[0])
  }

  const handleSaveImage = async (event) => {
    event.preventDefault()
    const trimmedTitle = draftTitle.trim()
    const trimmedCaption = draftCaption.trim()

    if (isValidatingMedia) {
      setFormError('Sedang memeriksa file, tunggu sebentar.')
      return
    }
    if (!trimmedTitle) {
      setFormError('Silakan isi judul terlebih dahulu.')
      return
    }

    // Mode Edit foto/video yang sudah ada
    if (editingPhoto) {
      if (draftFile) {
        const activeHash = draftFileHash || (await computeMediaFingerprint(draftFile))
        const duplicateItem = await findDuplicateMedia(activeHash, editingPhoto.id)
        if (duplicateItem) {
          setDuplicateAlert({
            title: duplicateItem.title,
            mediaType: draftMediaType,
          })
          return
        }
        if (activeHash) {
          mediaHashCacheRef.current.set(editingPhoto.id, activeHash)
        }
        onUpdateImage?.({
          id: editingPhoto.id,
          src: draftPreview,
          blob: draftFile,
          mediaType: draftMediaType,
          durationSeconds: draftDuration,
          fileHash: activeHash,
          title: trimmedTitle,
          caption:
            trimmedCaption ||
            (draftMediaType === 'video'
              ? `Video kenangan (${formatDuration(draftDuration)}).`
              : editingPhoto.caption),
        })
        setIsAddModalOpen(false)
        resetModalDraft(false)
        return
      }

      onUpdateImage?.({
        id: editingPhoto.id,
        title: trimmedTitle,
        caption: trimmedCaption,
      })
      setIsAddModalOpen(false)
      resetModalDraft(true)
      return
    }

    // Mode Tambah foto/video baru
    if (!draftPreview || !draftFile) {
      setFormError('Silakan pilih atau taruh foto atau video terlebih dahulu.')
      return
    }

    const activeHash = draftFileHash || (await computeMediaFingerprint(draftFile))
    const duplicateItem = await findDuplicateMedia(activeHash)
    if (duplicateItem) {
      setDuplicateAlert({
        title: duplicateItem.title,
        mediaType: draftMediaType,
      })
      return
    }

    const newId = `custom-${Date.now()}`
    if (activeHash) {
      mediaHashCacheRef.current.set(newId, activeHash)
    }

    onAddImage?.({
      id: newId,
      src: draftPreview,
      blob: draftFile,
      mediaType: draftMediaType,
      durationSeconds: draftDuration,
      fileHash: activeHash,
      title: trimmedTitle,
      caption:
        trimmedCaption ||
        (draftMediaType === 'video'
          ? `Video kenangan (${formatDuration(draftDuration)}).`
          : 'Kenangan baru yang ditambahkan.'),
      date: '6 Januari 2025 – 6 Januari 2026',
    })

    setIsAddModalOpen(false)
    resetModalDraft(false)
  }

  const handleDeletePhoto = (photoId) => {
    setOpenMenuKey(null)
    onDeleteImage?.(photoId)
    if (selectedImage?.id === photoId) {
      setSelectedImage(null)
    }
  }

  const handleDownloadMedia = (item) => {
    if (!item?.src) return
    setOpenMenuKey(null)
    const link = document.createElement('a')
    link.href = item.src
    link.download = getMediaDownloadName(item)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'image', label: 'Image', icon: ImageIcon },
    { id: 'playlist', label: 'Playlist', icon: Disc3 },
    { id: 'wishlist', label: 'Wishlist', icon: Sparkles },
  ]

  const photoCount = images.filter((item) => item.mediaType !== 'video').length
  const videoCount = images.filter((item) => item.mediaType === 'video').length
  const filteredImages =
    mediaFilter === 'image'
      ? images.filter((item) => item.mediaType !== 'video')
      : mediaFilter === 'video'
        ? images.filter((item) => item.mediaType === 'video')
        : images

  const filterOptions = [
    { id: 'all', label: 'Semua', count: images.length, icon: LayoutGrid },
    { id: 'image', label: 'Foto', count: photoCount, icon: ImageIcon },
    { id: 'video', label: 'Video', count: videoCount, icon: Film },
  ]

  return (
    <motion.div
      initial={{ opacity: 0, y: prefersReducedMotion ? 0 : 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: prefersReducedMotion ? 0.25 : 0.55, ease: [0.22, 1, 0.36, 1] }}
      className="relative min-h-svh w-full bg-[#FDF9F3] text-[#2B211E]"
    >
      {/* Stiker lucu di latar halaman Dashboard / Image */}
      <CuteStickers variant={activeTab === 'image' ? 'image' : 'dashboard'} />

      {/* Navbar utama Dashboard & Image */}
      <nav
        aria-label="Navigasi utama"
        className="sticky top-0 z-30 border-b border-[#E7DCD0]/90 bg-[#FDF9F3]/96"
      >
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-4 py-3 sm:px-8">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#9B2D20] text-[#FDF9F3] shadow-xs">
              <Heart className="h-4 w-4 fill-current" aria-hidden="true" />
            </span>
            <span className="hidden font-serif text-sm font-bold tracking-tight text-[#2B211E] sm:inline">
              Tahun Kita
            </span>
          </div>

          <div
            role="tablist"
            aria-label="Pilih halaman"
            className="flex max-w-full items-center gap-0.5 overflow-x-auto rounded-full border border-[#E5DDD2] bg-[#FFFDF9] p-1 shadow-[0_6px_18px_-10px_rgba(92,68,54,0.16)] sm:gap-1"
          >
            {navItems.map((item) => {
              const Icon = item.icon
              const isActive = activeTab === item.id

              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveTab(item.id)}
                  className={`relative flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B2D20] sm:gap-2 sm:px-4 sm:text-sm ${isActive ? 'text-[#FDF9F3]' : 'text-[#6E6560] hover:text-[#2B211E]'
                    }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="dashboard-nav-pill"
                      transition={
                        prefersReducedMotion
                          ? { duration: 0.15 }
                          : { type: 'spring', stiffness: 420, damping: 32 }
                      }
                      className="absolute inset-0 rounded-full bg-[#9B2D20] shadow-xs"
                    />
                  )}
                  <Icon className="relative z-10 h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
                  <span className="relative z-10">{item.label}</span>
                </button>
              )
            })}
          </div>

          {onReplayIntro ? (
            <button
              type="button"
              onClick={onReplayIntro}
              aria-label="Buka ulang surat"
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#D9A7B2] bg-[#F1EEE8] px-3 py-1.5 text-xs font-medium text-[#9B2D20] transition hover:scale-[1.03] hover:bg-[#EAE3D7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B2D20] focus-visible:ring-offset-2 sm:px-3.5"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Buka Ulang Surat</span>
            </button>
          ) : (
            <div className="w-8 sm:w-28" aria-hidden="true" />
          )}
        </div>
      </nav>

      {/* Konten berdasarkan tab yang dipilih */}
      <main className="relative z-20 mx-auto max-w-4xl px-4 py-7 sm:px-8 sm:py-10">
        <AnimatePresence mode="wait">
          {activeTab === 'dashboard' ? (
            <motion.div
              key="tab-dashboard"
              role="tabpanel"
              initial={{ opacity: 0, y: prefersReducedMotion ? 0 : 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: prefersReducedMotion ? 0 : -8 }}
              transition={{ duration: prefersReducedMotion ? 0.2 : 0.3 }}
            >
              {/* Header Dashboard */}
              <header className="relative flex flex-col gap-4 rounded-[20px] border-2 border-dashed border-[#CBB7E6] bg-[#FFFDF9] p-6 shadow-[0_18px_45px_-20px_rgba(92,68,54,0.14)] sm:flex-row sm:items-center sm:justify-between sm:p-8">
                <KittyHeartSticker className="pointer-events-none absolute -right-3 -top-5 h-13 w-13 rotate-12 sm:-right-4 sm:-top-6 sm:h-16 sm:w-16" />
                <div>
                  <div className="mb-2 inline-flex items-center gap-2 rounded-full bg-[#F1EEE8] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#9B2D20]">
                    <CalendarHeart className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>6 Januari 2025 – 6 Januari 2026</span>
                  </div>
                  <h1 className="font-serif text-2xl font-bold tracking-tight text-[#2B211E] sm:text-3xl">
                    Halaman Pertama Tahun Kita
                  </h1>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#6E6560]">
                    Selamat datang di dashboard kenangan kita. Semua cerita dimulai dari surat kecil
                    tadi.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setActiveTab('image')}
                  className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 self-start rounded-full bg-[#9B2D20] px-5 py-2.5 text-xs font-medium text-[#FDF9F3] shadow-[0_10px_24px_-10px_rgba(155,45,32,0.5)] transition hover:scale-[1.03] hover:bg-[#862419] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B2D20] focus-visible:ring-offset-2 sm:self-center"
                >
                  <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Lihat Galeri Image</span>
                </button>
              </header>

              {/* Kotak Schedule Rencana Maen (langsung kirim ke WA 087818895273) */}
              <section
                aria-label="Schedule rencana maen"
                className="mt-6 rounded-[20px] border border-[#E7DCD0] bg-[#FFFDF9] p-5 shadow-[0_12px_30px_-18px_rgba(92,68,54,0.12)] sm:p-6"
              >
                <div>
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#9B2D20]">
                    <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Rencana Ketemu</span>
                  </span>
                  <h2 className="mt-1 font-serif text-xl font-bold text-[#2B211E] sm:text-2xl">
                    Schedule Rencana Maen
                  </h2>
                  <p className="mt-0.5 text-xs text-[#6E6560]">
                    Isi rencana ketemuan kita di bawah ini untuk langsung dikirim ke WhatsApp.
                  </p>
                </div>

                <form
                  onSubmit={handleSendMeetingToWa}
                  className="mt-4 grid gap-3.5 rounded-[16px] border border-[#EAE0D4] bg-[#FDF9F3] p-4 sm:grid-cols-5 sm:p-5"
                >
                  <div className="sm:col-span-5">
                    <label
                      htmlFor="meeting-activity-input"
                      className="mb-1.5 block text-xs font-semibold text-[#2B211E]"
                    >
                      Kegiatan Ketemu
                    </label>
                    <input
                      id="meeting-activity-input"
                      type="text"
                      value={meetingActivity}
                      onChange={(event) => {
                        setMeetingActivity(event.target.value)
                        if (planError) setPlanError('')
                      }}
                      placeholder="Contoh: Ngopi bareng, Nonton bioskop, Jalan sore"
                      className="w-full rounded-[10px] border border-[#DFD5C8] bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-[#2B211E] placeholder:text-[#A39A94] focus:border-[#9B2D20] focus:outline-none focus:ring-2 focus:ring-[#9B2D20]/20"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="meeting-year-input"
                      className="mb-1.5 block text-xs font-semibold text-[#2B211E]"
                    >
                      Tahun
                    </label>
                    <input
                      id="meeting-year-input"
                      type="number"
                      min="2025"
                      max="2100"
                      inputMode="numeric"
                      value={meetingYear}
                      onChange={(event) => {
                        const nextYear = event.target.value
                        setMeetingYear(nextYear)
                        syncWeekdayFromDate(nextYear, meetingMonth, meetingDay)
                        if (planError) setPlanError('')
                      }}
                      placeholder="Contoh: 2026"
                      className="w-full rounded-[10px] border border-[#DFD5C8] bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-[#2B211E] placeholder:text-[#A39A94] focus:border-[#9B2D20] focus:outline-none focus:ring-2 focus:ring-[#9B2D20]/20"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="meeting-month-select"
                      className="mb-1.5 block text-xs font-semibold text-[#2B211E]"
                    >
                      Bulan
                    </label>
                    <select
                      id="meeting-month-select"
                      value={meetingMonth}
                      onChange={(event) => {
                        const nextMonth = event.target.value
                        setMeetingMonth(nextMonth)
                        syncWeekdayFromDate(meetingYear, nextMonth, meetingDay)
                        if (planError) setPlanError('')
                      }}
                      className="w-full rounded-[10px] border border-[#DFD5C8] bg-[#FFFFFF] px-3 py-2.5 text-sm text-[#2B211E] focus:border-[#9B2D20] focus:outline-none focus:ring-2 focus:ring-[#9B2D20]/20"
                    >
                      <option value="">Pilih bulan</option>
                      {MONTH_OPTIONS.map((month) => (
                        <option key={month} value={month}>
                          {month}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="meeting-day-select"
                      className="mb-1.5 block text-xs font-semibold text-[#2B211E]"
                    >
                      Tanggal
                    </label>
                    <select
                      id="meeting-day-select"
                      value={meetingDay}
                      onChange={(event) => {
                        const nextDay = event.target.value
                        setMeetingDay(nextDay)
                        syncWeekdayFromDate(meetingYear, meetingMonth, nextDay)
                        if (planError) setPlanError('')
                      }}
                      className="w-full rounded-[10px] border border-[#DFD5C8] bg-[#FFFFFF] px-3 py-2.5 text-sm text-[#2B211E] focus:border-[#9B2D20] focus:outline-none focus:ring-2 focus:ring-[#9B2D20]/20"
                    >
                      <option value="">Pilih tanggal</option>
                      {DAY_OPTIONS.map((day) => (
                        <option key={day} value={day}>
                          {day}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="meeting-weekday-select"
                      className="mb-1.5 block text-xs font-semibold text-[#2B211E]"
                    >
                      Hari
                    </label>
                    <select
                      id="meeting-weekday-select"
                      value={meetingWeekday}
                      onChange={(event) => {
                        setMeetingWeekday(event.target.value)
                        if (planError) setPlanError('')
                      }}
                      className="w-full rounded-[10px] border border-[#DFD5C8] bg-[#FFFFFF] px-3 py-2.5 text-sm text-[#2B211E] focus:border-[#9B2D20] focus:outline-none focus:ring-2 focus:ring-[#9B2D20]/20"
                    >
                      <option value="">Pilih hari</option>
                      {WEEKDAY_OPTIONS.map((weekday) => (
                        <option key={weekday} value={weekday}>
                          {weekday}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="meeting-time-input"
                      className="mb-1.5 block text-xs font-semibold text-[#2B211E]"
                    >
                      Jam
                    </label>
                    <input
                      id="meeting-time-input"
                      type="time"
                      value={meetingTime}
                      onChange={(event) => {
                        setMeetingTime(event.target.value)
                        if (planError) setPlanError('')
                      }}
                      className="w-full rounded-[10px] border border-[#DFD5C8] bg-[#FFFFFF] px-3 py-2.5 text-sm text-[#2B211E] focus:border-[#9B2D20] focus:outline-none focus:ring-2 focus:ring-[#9B2D20]/20"
                    />
                  </div>

                  {planError && (
                    <p role="alert" className="text-xs font-medium text-[#9B2D20] sm:col-span-5">
                      {planError}
                    </p>
                  )}

                  {lastWaUrl && !planError && (
                    <p className="text-xs text-[#6E6560] sm:col-span-5">
                      Pesan siap dikirim ke WhatsApp. Jika tidak terbuka otomatis,{' '}
                      <a
                        href={lastWaUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-semibold text-[#9B2D20] underline"
                      >
                        klik di sini untuk buka WA
                      </a>
                      .
                    </p>
                  )}

                  <div className="flex justify-end sm:col-span-5">
                    <button
                      type="submit"
                      className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#9B2D20] px-6 py-2.5 text-xs font-medium text-[#FDF9F3] shadow-[0_10px_24px_-10px_rgba(155,45,32,0.5)] transition hover:scale-[1.02] hover:bg-[#862419] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B2D20] focus-visible:ring-offset-2 sm:w-auto"
                    >
                      <Send className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Kirim ke WA</span>
                    </button>
                  </div>
                </form>
              </section>

              {/* Hitung Mundur Menuju 6 Januari */}
              <section
                aria-label="Hitung mundur menuju 6 Januari"
                className="mt-6 rounded-[20px] border border-[#E7DCD0] bg-[#FFFDF9] p-5 shadow-[0_12px_30px_-18px_rgba(92,68,54,0.12)] sm:p-6"
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#9B2D20]">
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Hitung Mundur</span>
                    </span>
                    <h2 className="mt-1 font-serif text-xl font-bold text-[#2B211E] sm:text-2xl">
                      {countdown.isToday
                        ? 'Hari Ini 6 Januari — Happy Anniversary!'
                        : `Menuju 6 Januari ${countdown.targetYear}`}
                    </h2>
                    <p className="mt-0.5 text-xs text-[#6E6560]">
                      {countdown.isToday
                        ? 'Selamat merayakan hari spesial kita hari ini.'
                        : 'Setiap detik yang berjalan membawa kita makin dekat ke tanggal spesial kita.'}
                    </p>
                  </div>

                  <div className="grid grid-cols-4 gap-2.5 sm:gap-3">
                    {[
                      { label: 'Hari', value: padTwo(countdown.days) },
                      { label: 'Jam', value: padTwo(countdown.hours) },
                      { label: 'Menit', value: padTwo(countdown.minutes) },
                      { label: 'Detik', value: padTwo(countdown.seconds) },
                    ].map((unit) => (
                      <div
                        key={unit.label}
                        className="flex min-w-[60px] flex-col items-center justify-center rounded-[14px] border border-[#EAE0D4] bg-[#FDF9F3] px-2.5 py-2.5 text-center sm:min-w-[70px] sm:px-3"
                      >
                        <span className="font-serif text-xl font-bold tabular-nums text-[#9B2D20] sm:text-2xl">
                          {unit.value}
                        </span>
                        <span className="mt-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#6E6560]">
                          {unit.label}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </section>

              {/* Cerita Kita (satu kartu utuh) */}
              <section aria-label="Cerita perjalanan kita" className="mt-6">
                <motion.article
                  initial={{ opacity: 0, y: prefersReducedMotion ? 0 : 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: prefersReducedMotion ? 0.2 : 0.45, delay: 0.14 }}
                  className="relative rounded-[20px] border border-[#E7DCD0] bg-[#FFFDF9] p-6 shadow-[0_12px_30px_-18px_rgba(92,68,54,0.12)] sm:p-8"
                >
                  <RibbonBowSticker className="pointer-events-none absolute -right-2 -top-4 h-10 w-12 rotate-12 sm:-right-3 sm:h-12 sm:w-14" />
                  <CatPawSticker className="pointer-events-none absolute -bottom-3 -right-2 h-11 w-11 -rotate-12 sm:-bottom-4 sm:-right-3 sm:h-13 sm:w-13" />
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#9B2D20]">
                    <MailOpen className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Cerita Kita</span>
                  </span>

                  <div className="mt-4 space-y-4 text-sm leading-relaxed text-[#4E443F] sm:text-[15px] sm:leading-loose">
                    {STORY_PARAGRAPHS.map((paragraph, idx) => (
                      <p
                        key={paragraph}
                        className={
                          idx === 0
                            ? 'font-serif text-base italic text-[#2B211E] sm:text-lg'
                            : undefined
                        }
                      >
                        {paragraph}
                      </p>
                    ))}
                  </div>

                  <div className="mt-6 border-t border-[#F1EEE8] pt-3.5 text-xs font-medium text-[#9B2D20]/80">
                    6 Januari 2025 – 6 Januari 2026
                  </div>
                </motion.article>
              </section>
            </motion.div>
          ) : activeTab === 'image' ? (
            <motion.div
              key="tab-image"
              role="tabpanel"
              initial={{ opacity: 0, y: prefersReducedMotion ? 0 : 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: prefersReducedMotion ? 0 : -8 }}
              transition={{ duration: prefersReducedMotion ? 0.2 : 0.3 }}
            >
              {/* Header Galeri Image dengan tombol + */}
              <header className="relative mb-6 flex flex-col gap-4 rounded-[20px] border-2 border-dashed border-[#CBB7E6] bg-[#FFFDF9] p-6 shadow-[0_18px_45px_-20px_rgba(92,68,54,0.14)] sm:flex-row sm:items-center sm:justify-between sm:p-8">
                <HappyKittySticker className="pointer-events-none absolute -right-3 -top-5 h-13 w-13 rotate-12 sm:-right-4 sm:-top-6 sm:h-16 sm:w-16" />
                <DaisySparkleSticker className="pointer-events-none absolute -bottom-4 -left-3 h-10 w-10 -rotate-12 sm:-left-4 sm:h-12 sm:w-12" />
                <div>
                  <div className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-[#E7DCD0] bg-[#F5F1EA] px-3 py-1 text-[11px] font-medium text-[#6E6560]">
                    <span
                      aria-hidden="true"
                      className={`h-2 w-2 rounded-full ${storageMode === 'server' ? 'bg-emerald-600' : 'bg-amber-500'}`}
                    />
                    <span>
                      {storageMode === 'server'
                        ? 'Server Database Lokal Aktif (Streaming Ringan)'
                        : 'Penyimpanan Browser Aktif'}
                    </span>
                  </div>
                  <h1 className="font-serif text-2xl font-bold tracking-tight text-[#2B211E] sm:text-3xl">
                    Potret Kenangan Berdua
                  </h1>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#6E6560]">
                    Klik foto atau video untuk memperbesar, atau tekan tanda + untuk menambah kenangan baru.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={openAddModal}
                  aria-label="Tambah foto atau video baru"
                  className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 self-start rounded-full bg-[#9B2D20] px-5 py-2.5 text-xs font-medium text-[#FDF9F3] shadow-[0_10px_24px_-10px_rgba(155,45,32,0.5)] transition hover:scale-[1.03] hover:bg-[#862419] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B2D20] focus-visible:ring-offset-2 sm:self-center"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span>Tambah Kenangan</span>
                </button>
              </header>

              {/* Filter Foto, Video, atau Semua */}
              <div
                role="group"
                aria-label="Filter jenis media"
                className="mb-5 flex flex-wrap items-center gap-2"
              >
                {filterOptions.map((option) => {
                  const FilterIcon = option.icon
                  const isActive = mediaFilter === option.id
                  return (
                    <button
                      key={option.id}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => {
                        setOpenMenuKey(null)
                        setMediaFilter(option.id)
                      }}
                      className={`inline-flex cursor-pointer items-center gap-2 rounded-full border px-4 py-1.5 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B2D20] ${
                        isActive
                          ? 'border-[#9B2D20] bg-[#9B2D20] text-[#FDF9F3] shadow-xs'
                          : 'border-[#E7DCD0] bg-[#FFFDF9] text-[#6E6560] hover:border-[#D9A7B2] hover:text-[#2B211E]'
                      }`}
                    >
                      <FilterIcon className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{option.label}</span>
                      <span
                        className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums ${
                          isActive
                            ? 'bg-white/20 text-[#FDF9F3]'
                            : 'bg-[#F1EEE8] text-[#6E6560]'
                        }`}
                      >
                        {option.count}
                      </span>
                    </button>
                  )
                })}
              </div>

              {/* Grid Galeri Foto (thumbnail ringan di grid, resolusi penuh/streaming saat dibuka) */}
              <section
                aria-label="Daftar foto kenangan"
                className="columns-1 gap-5 sm:columns-2 lg:columns-3"
              >
                {/* Kartu tanda + di posisi paling atas kiri agar langsung mudah menambah foto/video */}
                <motion.button
                  type="button"
                  onClick={openAddModal}
                  aria-label="Tambah foto atau video kenangan baru"
                  whileHover={prefersReducedMotion ? undefined : { y: -4 }}
                  whileTap={prefersReducedMotion ? undefined : { scale: 0.99 }}
                  className="group relative mb-5 flex min-h-[240px] w-full break-inside-avoid cursor-pointer flex-col items-center justify-center rounded-[18px] border-2 border-dashed border-[#CBB7E6] bg-[#FFFDF9]/80 p-6 text-center transition hover:border-[#9B2D20]/50 hover:bg-[#FFFDF9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B2D20]"
                >
                  <HeartSparkleSticker className="pointer-events-none absolute -bottom-3 -right-2 h-10 w-10 rotate-12" />
                  <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[#F1EEE8] text-[#9B2D20] transition group-hover:scale-110 group-hover:bg-[#9B2D20] group-hover:text-[#FDF9F3]">
                    <Plus className="h-7 w-7" aria-hidden="true" />
                  </span>
                  <span className="mt-3 font-serif text-base font-bold text-[#2B211E]">
                    Tambah Foto / Video
                  </span>
                  <span className="mt-1 text-xs text-[#6E6560]">
                    Foto atau video maks. 5 menit
                  </span>
                </motion.button>

                {filteredImages.length === 0 && (
                  <div className="mb-5 flex min-h-[240px] w-full break-inside-avoid flex-col items-center justify-center rounded-[18px] border border-[#E7DCD0] bg-[#FFFDF9]/90 p-6 text-center">
                    <p className="font-serif text-base font-bold text-[#2B211E]">
                      {mediaFilter === 'video'
                        ? 'Belum ada video kenangan'
                        : mediaFilter === 'image'
                          ? 'Belum ada foto kenangan'
                          : 'Belum ada kenangan'}
                    </p>
                    <p className="mt-1 text-xs text-[#6E6560]">
                      Tekan tombol Tambah Foto / Video di samping untuk menambahkan.
                    </p>
                  </div>
                )}

                {filteredImages.map((photo) => {
                  const cardMenuKey = `card-${photo.id}`
                  const isCardMenuOpen = openMenuKey === cardMenuKey

                  return (
                    <article
                      key={photo.id}
                      className={`group relative mb-5 flex break-inside-avoid flex-col overflow-visible rounded-[18px] border border-[#E7DCD0] bg-[#FFFDF9] p-3 text-left shadow-[0_14px_34px_-18px_rgba(92,68,54,0.18)] transition-[transform,border-color] duration-200 hover:-translate-y-1 hover:border-[#D9A7B2] ${
                        isCardMenuOpen ? 'z-30' : ''
                      }`}
                    >
                      {/* Menu titik tiga (⋮) di pojok kanan atas kartu: Edit, Simpan/Unduh, Hapus */}
                      <div className="absolute right-5 top-5 z-20">
                        <MediaActionMenu
                          item={photo}
                          isOpen={isCardMenuOpen}
                          direction="down"
                          buttonClassName="h-8 w-8"
                          onToggle={() =>
                            setOpenMenuKey((prev) => (prev === cardMenuKey ? null : cardMenuKey))
                          }
                          onEdit={onUpdateImage ? openEditModal : undefined}
                          onDownload={handleDownloadMedia}
                          onDelete={onDeleteImage ? handleDeletePhoto : undefined}
                        />
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setOpenMenuKey(null)
                          setSelectedImage(photo)
                        }}
                        className="flex w-full cursor-pointer flex-col rounded-[12px] text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B2D20]"
                      >
                      <div className="relative w-full overflow-hidden rounded-[12px] bg-[#F5F1EA]">
                        {photo.mediaType === 'video' ? (
                          <>
                            {photo.thumbSrc ? (
                              <img
                                src={photo.thumbSrc}
                                alt={photo.title}
                                loading="lazy"
                                decoding="async"
                                className="block h-auto w-full rounded-[12px]"
                              />
                            ) : (
                              <video
                                src={photo.src}
                                preload="metadata"
                                muted
                                playsInline
                                disablePictureInPicture
                                className="block h-auto w-full rounded-[12px]"
                              />
                            )}
                            <span className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/15 transition group-hover:bg-black/25">
                              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#FFFDF9]/95 text-[#9B2D20] shadow-md">
                                <Play className="h-5 w-5 translate-x-[1px] fill-current" aria-hidden="true" />
                              </span>
                            </span>
                            {photo.durationSeconds != null && (
                              <span className="pointer-events-none absolute bottom-2 right-2 rounded-full bg-[#1F1815]/85 px-2.5 py-0.5 text-[10px] font-medium text-white">
                                {formatDuration(photo.durationSeconds)}
                              </span>
                            )}
                          </>
                        ) : (
                          <img
                            src={photo.thumbSrc || photo.src}
                            alt={photo.title}
                            loading="lazy"
                            decoding="async"
                            className="block h-auto w-full transition-transform duration-300 group-hover:scale-[1.02]"
                          />
                        )}
                      </div>
                      <div className="px-1 pt-3 pb-1">
                        <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#9B2D20]/80">
                          {photo.date}
                        </p>
                        <h2 className="mt-1 font-serif text-lg font-bold text-[#2B211E]">
                          {photo.title}
                        </h2>
                        <p className="mt-1 text-xs leading-relaxed text-[#6E6560]">
                          {photo.caption}
                        </p>
                      </div>
                    </button>
                  </article>
                  )
                })}
              </section>
            </motion.div>
          ) : activeTab === 'playlist' ? (
            <motion.div
              key="tab-playlist"
              role="tabpanel"
              initial={{ opacity: 0, y: prefersReducedMotion ? 0 : 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: prefersReducedMotion ? 0 : -8 }}
              transition={{ duration: prefersReducedMotion ? 0.2 : 0.3 }}
            >
              <CassettePlaylist onSpotifyPlayingChange={onSpotifyPlayingChange} />
            </motion.div>
          ) : activeTab === 'wishlist' ? (
            <motion.div
              key="tab-wishlist"
              role="tabpanel"
              initial={{ opacity: 0, y: prefersReducedMotion ? 0 : 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: prefersReducedMotion ? 0 : -8 }}
              transition={{ duration: prefersReducedMotion ? 0.2 : 0.3 }}
            >
              <WishlistPage superadminToken={superadminToken} />
            </motion.div>
          ) : (
            <motion.div
              key="tab-next"
              role="tabpanel"
              initial={{ opacity: 0, y: prefersReducedMotion ? 0 : 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: prefersReducedMotion ? 0 : -8 }}
              transition={{ duration: prefersReducedMotion ? 0.2 : 0.35 }}
              className="flex min-h-[62svh] items-center justify-center py-6"
            >
              <section className="relative w-full max-w-xl rounded-[24px] border-2 border-dashed border-[#CBB7E6] bg-[#FFFDF9] p-8 text-center shadow-[0_20px_50px_-24px_rgba(92,68,54,0.18)] sm:p-12">
                <HeartSparkleSticker className="pointer-events-none absolute -left-3 -top-4 h-11 w-11 -rotate-12" />
                <RibbonBowSticker className="pointer-events-none absolute -right-3 -top-4 h-11 w-12 rotate-12" />

                <div className="mx-auto flex w-fit flex-col items-center">
                  <motion.div
                    animate={
                      prefersReducedMotion
                        ? undefined
                        : { y: [0, -6, 0], rotate: [-1.5, 1.5, -1.5] }
                    }
                    transition={
                      prefersReducedMotion
                        ? undefined
                        : { duration: 4.2, repeat: Infinity, ease: 'easeInOut' }
                    }
                  >
                    <PlushieHeartDoll className="h-28 w-28 drop-shadow-[0_12px_20px_rgba(92,68,54,0.16)] sm:h-32 sm:w-32" />
                  </motion.div>

                  <span className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#F1EEE8] px-3 py-1 text-[11px] font-semibold tracking-widest text-[#9B2D20] uppercase">
                    <Heart className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                    Segera Hadir
                  </span>

                  <h1 className="mt-4 font-serif text-3xl font-bold tracking-tight text-[#2B211E] sm:text-4xl">
                    Halaman Selanjutnya
                  </h1>

                  <p className="mt-3 max-w-md text-sm leading-relaxed text-[#6E6560]">
                    Halaman ini masih kosong dan belum dibuat isinya. Nanti saat kamu siap, kita
                    bisa menambahkan cerita, kejutan, atau kenangan baru di sini.
                  </p>

                  <button
                    type="button"
                    onClick={() => setActiveTab('dashboard')}
                    className="mt-7 inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#9B2D20] px-5 py-2.5 text-sm font-medium text-[#FDF9F3] shadow-sm transition hover:scale-[1.03] hover:bg-[#862419] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B2D20] focus-visible:ring-offset-2"
                  >
                    <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                    <span>Kembali ke Dashboard</span>
                  </button>
                </div>
              </section>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Pop-up Tambah Foto (Image + Judul, dengan tombol Simpan & Batal) */}
      <AnimatePresence>
        {isAddModalOpen && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="add-photo-title"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleCancelAdd}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F1815]/72 p-4"
          >
            <motion.form
              onSubmit={handleSaveImage}
              initial={{ scale: prefersReducedMotion ? 1 : 0.94, opacity: 0, y: 10 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: prefersReducedMotion ? 1 : 0.96, opacity: 0, y: 8 }}
              transition={{ duration: 0.22 }}
              onClick={(event) => event.stopPropagation()}
              className="max-h-[90svh] w-full max-w-md overflow-y-auto rounded-[22px] border border-[#E7DCD0] bg-[#FFFDF9] p-6 shadow-2xl"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2
                    id="add-photo-title"
                    className="font-serif text-xl font-bold text-[#2B211E]"
                  >
                    {editingPhoto
                      ? editingPhoto.mediaType === 'video'
                        ? 'Edit Video Kenangan'
                        : 'Edit Foto Kenangan'
                      : 'Tambah Foto atau Video'}
                  </h2>
                  <p className="mt-1 text-xs text-[#6E6560]">
                    {editingPhoto
                      ? 'Ubah judul, keterangan, atau ganti file foto/video jika diinginkan.'
                      : 'Pilih foto atau video (maks. 5 menit) lalu tulis judulnya.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleCancelAdd}
                  aria-label="Tutup pop-up"
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-[#F1EEE8] text-[#6E6560] transition hover:bg-[#EAE3D7] hover:text-[#2B211E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B2D20]"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              {/* Input / Area Drop Taruh Foto atau Video */}
              <div className="mt-5">
                <label className="mb-1.5 block text-xs font-semibold text-[#2B211E]">
                  Foto atau Video (Maks. 5 Menit)
                </label>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*,video/*"
                  onChange={handleFileInputChange}
                  className="hidden"
                />
                {draftPreview ? (
                  <div className="relative flex w-full items-center justify-center overflow-hidden rounded-[14px] border-2 border-dashed border-[#CBB7E6] bg-[#F5F1EA] p-2">
                    {draftMediaType === 'video' ? (
                      <video
                        src={draftPreview}
                        controls
                        playsInline
                        onPlay={() => onVideoPlayingChange?.(true)}
                        onPause={() => onVideoPlayingChange?.(false)}
                        onEnded={() => onVideoPlayingChange?.(false)}
                        className="block max-h-[50svh] w-full rounded-[10px] bg-black"
                      />
                    ) : (
                      <img
                        src={draftPreview}
                        alt="Pratinjau foto"
                        className="block max-h-[50svh] w-auto max-w-full rounded-[10px] object-contain"
                      />
                    )}
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="absolute right-3 top-3 cursor-pointer rounded-full bg-[#1F1815]/75 px-3 py-1 text-[11px] font-medium text-white backdrop-blur-xs transition hover:bg-[#9B2D20]"
                    >
                      Ganti File
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    onDragOver={(event) => {
                      event.preventDefault()
                      setIsDragOver(true)
                    }}
                    onDragLeave={() => setIsDragOver(false)}
                    onDrop={handleDropFile}
                    className={`flex w-full cursor-pointer flex-col items-center justify-center overflow-hidden rounded-[14px] border-2 border-dashed px-4 py-8 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B2D20] ${isDragOver
                        ? 'border-[#9B2D20] bg-[#F1EEE8]'
                        : 'border-[#CBB7E6] bg-[#FDF9F3] hover:border-[#9B2D20]/50'
                      }`}
                  >
                    <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#F1EEE8] text-[#9B2D20]">
                      <ImagePlus className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span className="mt-2.5 text-xs font-medium text-[#2B211E]">
                      {isValidatingMedia
                        ? 'Memeriksa durasi video...'
                        : 'Klik untuk pilih foto/video atau seret ke sini'}
                    </span>
                    <span className="mt-1 text-[11px] text-[#6E6560]">
                      Foto (JPG, PNG, WEBP) atau Video (MP4, MOV, WEBM maks. 5 menit)
                    </span>
                  </button>
                )}
              </div>

              {/* Input Judul */}
              <div className="mt-4">
                <label
                  htmlFor="photo-title-input"
                  className="mb-1.5 block text-xs font-semibold text-[#2B211E]"
                >
                  Judul
                </label>
                <input
                  id="photo-title-input"
                  type="text"
                  value={draftTitle}
                  onChange={(event) => {
                    setDraftTitle(event.target.value)
                    if (formError) setFormError('')
                  }}
                  placeholder="Contoh: Jalan Sore di Jakarta"
                  className="w-full rounded-[12px] border border-[#DFD5C8] bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-[#2B211E] placeholder:text-[#A39A94] focus:border-[#9B2D20] focus:outline-none focus:ring-2 focus:ring-[#9B2D20]/20"
                />
              </div>

              {/* Input Keterangan */}
              <div className="mt-3.5">
                <label
                  htmlFor="photo-caption-input"
                  className="mb-1.5 block text-xs font-semibold text-[#2B211E]"
                >
                  Keterangan <span className="font-normal text-[#8E847D]">(opsional)</span>
                </label>
                <input
                  id="photo-caption-input"
                  type="text"
                  value={draftCaption}
                  onChange={(event) => setDraftCaption(event.target.value)}
                  placeholder="Contoh: Momen serunya kita berdua hari itu"
                  className="w-full rounded-[12px] border border-[#DFD5C8] bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-[#2B211E] placeholder:text-[#A39A94] focus:border-[#9B2D20] focus:outline-none focus:ring-2 focus:ring-[#9B2D20]/20"
                />
              </div>

              {formError && (
                <p role="alert" className="mt-2.5 text-xs font-medium text-[#9B2D20]">
                  {formError}
                </p>
              )}

              {/* Tombol Batal & Simpan */}
              <div className="mt-6 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={handleCancelAdd}
                  className="cursor-pointer rounded-full border border-[#DFD5C8] bg-[#F1EEE8] px-5 py-2 text-xs font-medium text-[#6E6560] transition hover:bg-[#EAE3D7] hover:text-[#2B211E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B2D20]"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="cursor-pointer rounded-full bg-[#9B2D20] px-5 py-2 text-xs font-medium text-[#FDF9F3] shadow-[0_8px_18px_-8px_rgba(155,45,32,0.55)] transition hover:bg-[#862419] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B2D20]"
                >
                  {editingPhoto ? 'Simpan Perubahan' : 'Simpan'}
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Lightbox untuk memperbesar foto/video yang dipilih tanpa efek blur berat */}
      <AnimatePresence>
        {activeSelectedImage && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={activeSelectedImage.title}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={() => setSelectedImage(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F1815]/84 p-4"
          >
            <motion.div
              initial={{ scale: prefersReducedMotion ? 1 : 0.96, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: prefersReducedMotion ? 1 : 0.97, opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={(event) => event.stopPropagation()}
              className="relative w-full max-w-xl overflow-visible rounded-[20px] border border-[#E7DCD0] bg-[#FFFDF9] p-4 shadow-2xl sm:p-5"
            >
              <button
                type="button"
                onClick={() => setSelectedImage(null)}
                aria-label="Tutup pratinjau foto"
                className="absolute right-6 top-6 z-10 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-[#FFFDF9]/95 text-[#2B211E] shadow-md transition hover:bg-[#9B2D20] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B2D20]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
              <div className="max-h-[70svh] w-full overflow-hidden rounded-[14px] bg-[#F5F1EA]">
                {activeSelectedImage.mediaType === 'video' ? (
                  <video
                    key={activeSelectedImage.src}
                    src={activeSelectedImage.src}
                    controls
                    autoPlay
                    playsInline
                    preload="auto"
                    onPlay={() => onVideoPlayingChange?.(true)}
                    onPause={() => onVideoPlayingChange?.(false)}
                    onEnded={() => onVideoPlayingChange?.(false)}
                    className="max-h-[70svh] w-full rounded-[14px] bg-black"
                  />
                ) : (
                  <img
                    src={activeSelectedImage.src}
                    alt={activeSelectedImage.title}
                    decoding="async"
                    className="max-h-[70svh] w-full object-contain"
                  />
                )}
              </div>
              <div className="mt-3 flex items-end justify-between gap-3 px-1">
                <div className="min-w-0">
                  <p className="font-serif text-xl font-bold text-[#2B211E]">
                    {activeSelectedImage.title}
                  </p>
                  <p className="mt-1 text-sm text-[#6E6560]">{activeSelectedImage.caption}</p>
                </div>
                <MediaActionMenu
                  item={activeSelectedImage}
                  isOpen={openMenuKey === 'lightbox'}
                  direction="up"
                  buttonClassName="h-9 w-9"
                  onToggle={() =>
                    setOpenMenuKey((prev) => (prev === 'lightbox' ? null : 'lightbox'))
                  }
                  onEdit={onUpdateImage ? openEditModal : undefined}
                  onDownload={handleDownloadMedia}
                  onDelete={onDeleteImage ? handleDeletePhoto : undefined}
                />
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Pop-up peringatan ketika foto atau video yang dipilih sudah pernah diinput */}
      <AnimatePresence>
        {duplicateAlert && (
          <motion.div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="duplicate-media-title"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={() => setDuplicateAlert(null)}
            className="fixed inset-0 z-[60] flex items-center justify-center bg-[#1F1815]/75 p-4"
          >
            <motion.div
              initial={{ scale: prefersReducedMotion ? 1 : 0.94, opacity: 0, y: 8 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: prefersReducedMotion ? 1 : 0.96, opacity: 0, y: 6 }}
              transition={{ duration: 0.2 }}
              onClick={(event) => event.stopPropagation()}
              className="w-full max-w-sm rounded-[22px] border border-[#E7DCD0] bg-[#FFFDF9] p-6 text-center shadow-2xl"
            >
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#F9E8E6] text-[#9B2D20]">
                <AlertCircle className="h-6 w-6" aria-hidden="true" />
              </div>

              <h3
                id="duplicate-media-title"
                className="mt-4 font-serif text-xl font-bold text-[#2B211E]"
              >
                {duplicateAlert.mediaType === 'video'
                  ? 'Video Sudah Pernah Diinput'
                  : 'Foto Sudah Pernah Diinput'}
              </h3>

              <p className="mt-2 text-sm leading-relaxed text-[#6E6560]">
                {duplicateAlert.mediaType === 'video' ? 'Video' : 'Foto'} ini sudah pernah diinput
                sebelumnya
                {duplicateAlert.title ? (
                  <>
                    {' '}
                    dengan judul <strong className="text-[#2B211E]">"{duplicateAlert.title}"</strong>
                  </>
                ) : null}
                , jadi tidak bisa diinput lagi ya.
              </p>

              <button
                type="button"
                onClick={() => setDuplicateAlert(null)}
                className="mt-5 inline-flex w-full cursor-pointer items-center justify-center rounded-full bg-[#9B2D20] px-5 py-2.5 text-sm font-medium text-[#FDF9F3] shadow-sm transition hover:bg-[#862419] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B2D20] focus-visible:ring-offset-2"
              >
                Oke, Mengerti
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Kolom chatting pengunjung di pojok kiri bawah */}
      <ChatWidget superadminToken={superadminToken} />

      {/* Boneka kecil memegang hati dengan balon bicara di pojok kanan bawah */}
      {activeTab !== 'next' && (
        <motion.button
          type="button"
          onClick={() => {
            setActiveTab('next')
            window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' })
          }}
          aria-label="Isi Hati Derajat Hari Ini, buka halaman selanjutnya"
          initial={{ opacity: 0, scale: prefersReducedMotion ? 1 : 0.85, y: 12 }}
          animate={
            prefersReducedMotion
              ? { opacity: 1, scale: 1, y: 0 }
              : {
                opacity: 1,
                scale: 1,
                y: [0, -5, 0],
              }
          }
          transition={
            prefersReducedMotion
              ? { duration: 0.25 }
              : {
                opacity: { duration: 0.4 },
                scale: { duration: 0.4 },
                y: { duration: 3.6, repeat: Infinity, ease: 'easeInOut' },
              }
          }
          whileHover={prefersReducedMotion ? undefined : { scale: 1.06, y: -4 }}
          whileTap={prefersReducedMotion ? undefined : { scale: 0.96 }}
          className="group fixed bottom-4 right-4 z-30 flex cursor-pointer flex-col items-end rounded-2xl p-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B2D20] sm:bottom-6 sm:right-6"
        >
          {/* Balon teks muncul 3 detik lalu hilang 3 detik seolah boneka sedang berbicara */}
          <AnimatePresence>
            {showDollSpeech && (
              <motion.div
                initial={{ opacity: 0, scale: prefersReducedMotion ? 1 : 0.88, y: prefersReducedMotion ? 0 : 6 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: prefersReducedMotion ? 1 : 0.88, y: prefersReducedMotion ? 0 : 6 }}
                transition={{ duration: prefersReducedMotion ? 0.2 : 0.35, ease: [0.22, 1, 0.36, 1] }}
                className="absolute bottom-full right-1 mb-2 w-max max-w-[164px] rounded-2xl border-2 border-[#5A3E2E]/85 bg-[#FFFDF9] px-3 py-1.5 text-center shadow-[0_10px_22px_-8px_rgba(92,68,54,0.28)] sm:max-w-[184px] sm:px-3.5 sm:py-2"
              >
                <span className="block text-[10px] font-bold leading-snug tracking-wide text-[#9B2D20] sm:text-[11px]">
                  ISI HATI DERAJAT HARI INI
                </span>
                {/* Ekor balon bicara mengarah ke boneka */}
                <span
                  aria-hidden="true"
                  className="absolute -bottom-[7px] right-7 h-3 w-3 rotate-45 border-r-2 border-b-2 border-[#5A3E2E]/85 bg-[#FFFDF9]"
                />
              </motion.div>
            )}
          </AnimatePresence>

          <div className="flex flex-col items-center">
            <PlushieHeartDoll className="h-20 w-20 drop-shadow-[0_10px_18px_rgba(92,68,54,0.2)] transition-transform group-hover:-rotate-3 sm:h-24 sm:w-24" />
            <span className="-mt-1.5 inline-flex items-center gap-1 rounded-full border border-[#E7DCD0] bg-[#FFFDF9]/95 px-2.5 py-0.5 text-[11px] font-semibold text-[#9B2D20] shadow-sm backdrop-blur-xs transition group-hover:border-[#9B2D20]/40 group-hover:bg-[#9B2D20] group-hover:text-[#FDF9F3]">
              <span>Selanjutnya</span>
              <ArrowRight className="h-3 w-3" aria-hidden="true" />
            </span>
          </div>
        </motion.button>
      )}
    </motion.div>
  )
}

export default Dashboard
