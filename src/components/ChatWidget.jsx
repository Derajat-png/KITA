import { memo, useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { MessageCircle, Send, Trash2, X } from 'lucide-react'
import {
  addChatMessage,
  deleteChatMessage,
  getSavedChatAuthorName,
  loadChatMessages,
} from '../utils/chatStorage'

const CHAT_TIME_FORMAT = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
})

const TOAST_DURATION_MS = 5000

/**
 * Widget chatting di pojok kiri bawah agar pengunjung yang mampir
 * dapat menuliskan nama & komentar dan otomatis tersimpan.
 */
export const ChatWidget = memo(function ChatWidget({ superadminToken = '' }) {
  const prefersReducedMotion = useReducedMotion()
  const [isOpen, setIsOpen] = useState(false)
  const [messages, setMessages] = useState([])
  const [senderName, setSenderName] = useState(() => getSavedChatAuthorName())
  const [commentText, setCommentText] = useState('')
  const [errorText, setErrorText] = useState('')
  const [isSending, setIsSending] = useState(false)
  const [toastIndex, setToastIndex] = useState(0)

  const listEndRef = useRef(null)

  useEffect(() => {
    let isCancelled = false
    loadChatMessages(superadminToken).then((loaded) => {
      if (!isCancelled) setMessages(loaded)
    })
    return () => {
      isCancelled = true
    }
  }, [superadminToken])

  // Sinkronkan pesan terbaru secara berkala (baik saat terbuka maupun saat tertutup)
  // agar komentar baru dari pengunjung lain otomatis ikut tampil di rotasi pop-up
  useEffect(() => {
    const intervalMs = isOpen ? 10_000 : 15_000
    const timerId = window.setInterval(() => {
      loadChatMessages(superadminToken).then((loaded) => {
        setMessages((prev) => {
          if (
            prev.length === loaded.length &&
            prev.every((item, index) => item.id === loaded[index]?.id)
          ) {
            return prev
          }
          return loaded
        })
      })
    }, intervalMs)
    return () => window.clearInterval(timerId)
  }, [isOpen, superadminToken])

  // Gulir otomatis ke komentar paling bawah saat dibuka atau ada pesan masuk
  useEffect(() => {
    if (isOpen) {
      listEndRef.current?.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth' })
    }
  }, [isOpen, messages.length, prefersReducedMotion])

  // Rotasi otomatis pop-up komentar di atas tombol Chat: tiap komentar 5 detik lalu lanjut ke berikutnya
  useEffect(() => {
    if (isOpen || messages.length <= 1) return undefined

    const timerId = window.setTimeout(() => {
      setToastIndex((prev) => (prev + 1) % messages.length)
    }, TOAST_DURATION_MS)

    return () => window.clearTimeout(timerId)
  }, [isOpen, toastIndex, messages.length])

  useEffect(() => {
    if (!isOpen) return undefined
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        setIsOpen(false)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [isOpen])

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (isSending) return

    const trimmedName = senderName.trim()
    const trimmedComment = commentText.trim()

    if (!trimmedName) {
      setErrorText('Isi nama kamu dulu ya.')
      return
    }
    if (!trimmedComment) {
      setErrorText('Tuliskan komentar kamu dulu ya.')
      return
    }

    setErrorText('')
    setIsSending(true)
    const updated = await addChatMessage(
      { name: trimmedName, message: trimmedComment },
      superadminToken
    )
    setMessages(updated)
    setCommentText('')
    setIsSending(false)
  }

  const handleDelete = async (messageId) => {
    const updated = await deleteChatMessage(messageId, superadminToken)
    setMessages(updated)
    setToastIndex((prev) => (updated.length > 0 ? prev % updated.length : 0))
  }

  const handleTogglePanel = () => {
    setIsOpen((prev) => {
      const next = !prev
      if (!next) {
        setToastIndex(0)
      }
      return next
    })
  }

  const activeToastIndex = messages.length > 0 ? toastIndex % messages.length : 0
  const activeToastMessage = !isOpen && messages.length > 0 ? messages[activeToastIndex] : null

  return (
    <div className="fixed bottom-4 left-4 z-30 sm:bottom-6 sm:left-6">
      <AnimatePresence>
        {isOpen && (
          <motion.section
            aria-label="Kolom chat pengunjung"
            initial={{ opacity: 0, y: prefersReducedMotion ? 0 : 10, scale: prefersReducedMotion ? 1 : 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: prefersReducedMotion ? 0 : 8, scale: prefersReducedMotion ? 1 : 0.96 }}
            transition={{ duration: 0.2 }}
            className="absolute bottom-full left-0 mb-3 flex w-[calc(100vw-2rem)] max-w-[340px] flex-col overflow-hidden rounded-[22px] border border-[#E7DCD0] bg-[#FFFDF9] shadow-[0_24px_50px_-14px_rgba(58,44,32,0.28)]"
          >
            {/* Header Panel Chat */}
            <div className="flex items-center justify-between gap-2 border-b border-[#EAE0D4] bg-[#FAF4EB] px-4 py-3">
              <div>
                <h2 className="font-serif text-base font-bold text-[#2B211E]">
                  Titip Pesan &amp; Chat
                </h2>
                <p className="text-[11px] text-[#6E6560]">
                  Tulis komentar kamu, otomatis tersimpan ❤️
                </p>
              </div>
              <button
                type="button"
                onClick={handleTogglePanel}
                aria-label="Tutup kolom chat"
                className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-[#F1EEE8] text-[#6E6560] transition hover:bg-[#9B2D20] hover:text-white"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>

            {/* Daftar Pesan */}
            <div className="max-h-[250px] min-h-[140px] space-y-2.5 overflow-y-auto px-4 py-3">
              {messages.length === 0 ? (
                <p className="py-8 text-center text-xs text-[#8E847D]">
                  Belum ada pesan yang masuk. Yuk tulis komentar pertamamu di bawah!
                </p>
              ) : (
                messages.map((item) => (
                  <div
                    key={item.id}
                    className="group relative rounded-2xl rounded-tl-sm border border-[#EAE0D4] bg-[#FAF6F0] px-3.5 py-2.5 pr-8"
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="truncate text-xs font-bold text-[#9B2D20]">
                        {item.name}
                      </span>
                      <span className="shrink-0 text-[10px] text-[#8E847D]">
                        {item.createdAt ? CHAT_TIME_FORMAT.format(new Date(item.createdAt)) : ''}
                      </span>
                    </div>
                    <p className="mt-1 whitespace-pre-wrap break-words text-xs leading-relaxed text-[#2B211E]">
                      {item.message}
                    </p>
                    <button
                      type="button"
                      onClick={() => handleDelete(item.id)}
                      aria-label={`Hapus komentar dari ${item.name}`}
                      className="absolute right-2 top-2 flex h-6 w-6 cursor-pointer items-center justify-center rounded-full text-[#8E847D] opacity-70 transition hover:bg-[#F9E8E6] hover:text-[#9B2D20] hover:opacity-100 sm:opacity-0 sm:group-hover:opacity-100"
                    >
                      <Trash2 className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </div>
                ))
              )}
              <div ref={listEndRef} />
            </div>

            {/* Form Input Nama - Tuliskan Komentar Kamu */}
            <form
              onSubmit={handleSubmit}
              className="space-y-2 border-t border-[#EAE0D4] bg-[#FFFDF9] p-3"
            >
              <input
                type="text"
                value={senderName}
                onChange={(event) => {
                  setSenderName(event.target.value)
                  if (errorText) setErrorText('')
                }}
                placeholder="Nama kamu..."
                aria-label="Nama kamu"
                maxLength={60}
                className="w-full rounded-xl border border-[#DFD5C8] bg-white px-3 py-2 text-xs text-[#2B211E] placeholder:text-[#A39A94] focus:border-[#9B2D20] focus:outline-none focus:ring-2 focus:ring-[#9B2D20]/20"
              />

              <div className="flex items-end gap-2">
                <textarea
                  rows={2}
                  value={commentText}
                  onChange={(event) => {
                    setCommentText(event.target.value)
                    if (errorText) setErrorText('')
                  }}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' && !event.shiftKey) {
                      event.preventDefault()
                      handleSubmit(event)
                    }
                  }}
                  placeholder="Tuliskan komentar kamu..."
                  aria-label="Tuliskan komentar kamu"
                  maxLength={600}
                  className="w-full resize-none rounded-xl border border-[#DFD5C8] bg-white px-3 py-2 text-xs text-[#2B211E] placeholder:text-[#A39A94] focus:border-[#9B2D20] focus:outline-none focus:ring-2 focus:ring-[#9B2D20]/20"
                />
                <button
                  type="submit"
                  disabled={isSending}
                  aria-label="Kirim komentar"
                  className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-[#9B2D20] text-[#FDF9F3] shadow-xs transition hover:bg-[#862419] disabled:opacity-60"
                >
                  <Send className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              {errorText && (
                <p role="alert" className="text-[11px] font-medium text-[#9B2D20]">
                  {errorText}
                </p>
              )}
            </form>
          </motion.section>
        )}
      </AnimatePresence>

      {/* Pop-up komentar pengunjung di atas tombol Chat (1 -> 2 -> 3 -> 4 tiap 5 detik) */}
      {activeToastMessage && (
        <motion.button
          key={`${activeToastMessage.id}-${activeToastIndex}`}
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label={`Lihat pesan dari ${activeToastMessage.name}`}
          initial={{ opacity: 0, y: prefersReducedMotion ? 0 : 8, scale: prefersReducedMotion ? 1 : 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: prefersReducedMotion ? 0.16 : 0.28, ease: [0.22, 1, 0.36, 1] }}
          className="absolute bottom-full left-0 mb-2.5 w-max max-w-[215px] cursor-pointer overflow-visible rounded-2xl border border-[#E7DCD0] bg-[#FFFDF9]/96 px-3.5 py-2 text-left shadow-[0_12px_28px_-10px_rgba(92,68,54,0.26)] transition hover:border-[#D9A7B2] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B2D20] sm:max-w-[270px] sm:py-2.5"
        >
          <div className="flex items-center justify-between gap-2.5">
            <span className="truncate text-[11px] font-bold text-[#9B2D20]">
              {activeToastMessage.name}
            </span>
            {messages.length > 1 && (
              <span className="shrink-0 text-[9px] font-medium tabular-nums text-[#8E847D]">
                {activeToastIndex + 1}/{messages.length}
              </span>
            )}
          </div>
          <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-[#2B211E]">
            {activeToastMessage.message}
          </p>

          {/* Indikator progres 5 detik menuju komentar berikutnya */}
          {messages.length > 1 && !prefersReducedMotion && (
            <span className="mt-1.5 block h-0.5 w-full overflow-hidden rounded-full bg-[#EFE6D8]">
              <motion.span
                key={`bar-${activeToastMessage.id}-${activeToastIndex}`}
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: TOAST_DURATION_MS / 1000, ease: 'linear' }}
                style={{ transformOrigin: 'left' }}
                className="block h-full w-full bg-[#9B2D20]/60"
              />
            </span>
          )}

          <span
            aria-hidden="true"
            className="absolute -bottom-[6px] left-5 h-2.5 w-2.5 rotate-45 border-r border-b border-[#E7DCD0] bg-[#FFFDF9]"
          />
        </motion.button>
      )}

      {/* Tombol Chat Mengambang di Pojok Kiri Bawah */}
      <button
        type="button"
        onClick={handleTogglePanel}
        aria-expanded={isOpen}
        aria-label={isOpen ? 'Tutup chat pengunjung' : 'Buka chat pengunjung'}
        className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#D9A7B2] bg-[#FFFDF9]/95 px-4 py-2.5 text-xs font-semibold text-[#9B2D20] shadow-[0_12px_28px_-10px_rgba(92,68,54,0.28)] transition hover:scale-[1.03] hover:bg-[#9B2D20] hover:text-[#FDF9F3] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B2D20]"
      >
        <MessageCircle className="h-4 w-4" aria-hidden="true" />
        <span>Chat</span>
        {messages.length > 0 && (
          <span className="rounded-full bg-[#F9E8E6] px-1.5 py-0.5 text-[10px] font-bold tabular-nums text-[#9B2D20]">
            {messages.length}
          </span>
        )}
      </button>
    </div>
  )
})

export default ChatWidget
