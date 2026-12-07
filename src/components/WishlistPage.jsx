import { useEffect, useState } from 'react'
import { Check, Heart, Pencil, Plus, Sparkles, Trash2, X } from 'lucide-react'
import {
  DEFAULT_WISHLIST_ITEMS,
  loadWishlistItems,
  saveWishlistItems,
} from '../utils/wishlistStorage'
import { DaisySparkleSticker, KittyHeartSticker, RibbonBowSticker } from './CuteStickers'

const WISHLIST_CATEGORIES = ['Impian', 'Jalan-Jalan', 'Makanan', 'Hadiah']

/**
 * Halaman Wishlist untuk mencatat keinginan, rencana jalan-jalan, atau hal-hal
 * kecil yang ingin diwujudkan berdua.
 */
export function WishlistPage({ superadminToken = '' }) {
  const [items, setItems] = useState(DEFAULT_WISHLIST_ITEMS)
  const [isLoaded, setIsLoaded] = useState(false)
  const [filter, setFilter] = useState('all')

  // State form tambah wishlist baru
  const [draftTitle, setDraftTitle] = useState('')
  const [draftNote, setDraftNote] = useState('')
  const [draftCategory, setDraftCategory] = useState('Impian')
  const [formError, setFormError] = useState('')

  // State edit item inline
  const [editingId, setEditingId] = useState(null)
  const [editTitle, setEditTitle] = useState('')
  const [editNote, setEditNote] = useState('')
  const [editCategory, setEditCategory] = useState('Impian')

  useEffect(() => {
    let isCancelled = false
    loadWishlistItems(superadminToken).then((loaded) => {
      if (isCancelled) return
      setItems(loaded)
      setIsLoaded(true)
    })
    return () => {
      isCancelled = true
    }
  }, [superadminToken])

  const commitItems = (updater) => {
    setItems((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater
      saveWishlistItems(next, superadminToken)
      return next
    })
  }

  const handleAddWish = (event) => {
    event.preventDefault()
    const title = draftTitle.trim()
    if (!title) {
      setFormError('Tulis keinginan atau rencananya terlebih dahulu.')
      return
    }

    const newItem = {
      id: `wish-${Date.now()}`,
      title,
      note: draftNote.trim(),
      category: draftCategory,
      completed: false,
      createdAt: Date.now(),
    }

    commitItems((prev) => [newItem, ...prev])
    setDraftTitle('')
    setDraftNote('')
    setFormError('')
  }

  const handleToggleCompleted = (id) => {
    commitItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, completed: !item.completed } : item))
    )
  }

  const handleDeleteWish = (id) => {
    if (editingId === id) setEditingId(null)
    commitItems((prev) => prev.filter((item) => item.id !== id))
  }

  const startEditWish = (item) => {
    setEditingId(item.id)
    setEditTitle(item.title)
    setEditNote(item.note ?? '')
    setEditCategory(item.category ?? 'Impian')
  }

  const handleSaveEdit = (event, id) => {
    event.preventDefault()
    const trimmed = editTitle.trim()
    if (!trimmed) return

    commitItems((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              title: trimmed,
              note: editNote.trim(),
              category: editCategory,
            }
          : item
      )
    )
    setEditingId(null)
  }

  const completedCount = items.filter((item) => item.completed).length
  const pendingCount = items.length - completedCount
  const progressPercent = items.length > 0 ? Math.round((completedCount / items.length) * 100) : 0

  const filteredItems =
    filter === 'pending'
      ? items.filter((item) => !item.completed)
      : filter === 'done'
        ? items.filter((item) => item.completed)
        : items

  return (
    <div className="space-y-6">
      {/* Header Wishlist */}
      <header className="relative rounded-[20px] border-2 border-dashed border-[#CBB7E6] bg-[#FFFDF9] p-6 shadow-[0_18px_45px_-20px_rgba(92,68,54,0.14)] sm:p-8">
        <KittyHeartSticker className="pointer-events-none absolute -right-3 -top-5 h-13 w-13 rotate-12 sm:-right-4 sm:-top-6 sm:h-16 sm:w-16" />
        <RibbonBowSticker className="pointer-events-none absolute -bottom-3 -left-3 h-10 w-12 -rotate-12 sm:-left-4 sm:h-11 sm:w-13" />

        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F1EEE8] px-3 py-1 text-[11px] font-semibold tracking-wider text-[#9B2D20] uppercase">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Wishlist Kita</span>
            </span>
            <h1 className="mt-3 font-serif text-2xl font-bold tracking-tight text-[#2B211E] sm:text-3xl">
              Daftar Keinginan Berdua
            </h1>
            <p className="mt-1.5 text-sm leading-relaxed text-[#6E6560]">
              Catatan tempat, makanan, hadiah, dan impian kecil yang mau kita wujudkan bersama.
            </p>
          </div>

          <div className="min-w-[180px] rounded-2xl border border-[#EAE0D4] bg-[#FDF9F3] p-4">
            <div className="flex items-center justify-between text-xs font-semibold text-[#2B211E]">
              <span>Tercapai</span>
              <span className="text-[#9B2D20] tabular-nums">
                {completedCount} / {items.length}
              </span>
            </div>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#EFE7DB]">
              <div
                style={{ width: `${progressPercent}%` }}
                className="h-full rounded-full bg-[#9B2D20] transition-[width] duration-300"
              />
            </div>
          </div>
        </div>
      </header>

      {/* Form Tambah Wishlist Baru */}
      <section
        aria-label="Tambah wishlist baru"
        className="relative rounded-[22px] border border-[#E7DCD0] bg-[#FFFDF9] p-5 shadow-[0_14px_34px_-18px_rgba(92,68,54,0.14)] sm:p-6"
      >
        <DaisySparkleSticker className="pointer-events-none absolute -right-2 -top-3 h-9 w-9 rotate-12" />

        <form onSubmit={handleAddWish} className="space-y-4">
          <div className="grid gap-3.5 sm:grid-cols-2">
            <div>
              <label
                htmlFor="wishlist-title-input"
                className="mb-1.5 block text-xs font-semibold text-[#2B211E]"
              >
                Keinginan / Rencana
              </label>
              <input
                id="wishlist-title-input"
                type="text"
                value={draftTitle}
                onChange={(event) => {
                  setDraftTitle(event.target.value)
                  if (formError) setFormError('')
                }}
                placeholder="Contoh: Liburan ke Jogja bareng"
                className="w-full rounded-[12px] border border-[#DFD5C8] bg-white px-3.5 py-2.5 text-sm text-[#2B211E] placeholder:text-[#A39A94] focus:border-[#9B2D20] focus:outline-none focus:ring-2 focus:ring-[#9B2D20]/20"
              />
            </div>

            <div>
              <label
                htmlFor="wishlist-note-input"
                className="mb-1.5 block text-xs font-semibold text-[#2B211E]"
              >
                Catatan <span className="font-normal text-[#8E847D]">(opsional)</span>
              </label>
              <input
                id="wishlist-note-input"
                type="text"
                value={draftNote}
                onChange={(event) => setDraftNote(event.target.value)}
                placeholder="Contoh: Sambil cari kuliner malam"
                className="w-full rounded-[12px] border border-[#DFD5C8] bg-white px-3.5 py-2.5 text-sm text-[#2B211E] placeholder:text-[#A39A94] focus:border-[#9B2D20] focus:outline-none focus:ring-2 focus:ring-[#9B2D20]/20"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {WISHLIST_CATEGORIES.map((category) => (
                <button
                  key={category}
                  type="button"
                  onClick={() => setDraftCategory(category)}
                  className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-medium transition ${
                    draftCategory === category
                      ? 'border-[#9B2D20] bg-[#9B2D20] text-[#FDF9F3]'
                      : 'border-[#E7DCD0] bg-[#FAF6F0] text-[#6E6560] hover:border-[#D9A7B2] hover:text-[#2B211E]'
                  }`}
                >
                  {category}
                </button>
              ))}
            </div>

            <button
              type="submit"
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#9B2D20] px-5 py-2 text-xs font-medium text-[#FDF9F3] shadow-xs transition hover:bg-[#862419] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B2D20]"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Tambah Wishlist</span>
            </button>
          </div>

          {formError && (
            <p role="alert" className="text-xs font-medium text-[#9B2D20]">
              {formError}
            </p>
          )}
        </form>
      </section>

      {/* Filter & Daftar Wishlist */}
      <section aria-label="Daftar wishlist" className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: 'all', label: 'Semua', count: items.length },
            { id: 'pending', label: 'Belum Tercapai', count: pendingCount },
            { id: 'done', label: 'Sudah Tercapai', count: completedCount },
          ].map((tab) => {
            const active = filter === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                aria-pressed={active}
                onClick={() => setFilter(tab.id)}
                className={`inline-flex cursor-pointer items-center gap-2 rounded-full border px-4 py-1.5 text-xs font-medium transition ${
                  active
                    ? 'border-[#9B2D20] bg-[#9B2D20] text-[#FDF9F3]'
                    : 'border-[#E7DCD0] bg-[#FFFDF9] text-[#6E6560] hover:border-[#D9A7B2] hover:text-[#2B211E]'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums ${
                    active ? 'bg-white/20 text-[#FDF9F3]' : 'bg-[#F1EEE8] text-[#6E6560]'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            )
          })}
        </div>

        {isLoaded && filteredItems.length === 0 ? (
          <div className="rounded-[20px] border border-dashed border-[#D8CBB9] bg-[#FFFDF9]/90 p-8 text-center">
            <Heart className="mx-auto h-7 w-7 text-[#9B2D20]/60" aria-hidden="true" />
            <p className="mt-2 font-serif text-base font-bold text-[#2B211E]">
              {filter === 'done'
                ? 'Belum ada wishlist yang tercapai'
                : filter === 'pending'
                  ? 'Semua wishlist sudah tercapai!'
                  : 'Belum ada daftar wishlist'}
            </p>
            <p className="mt-1 text-xs text-[#6E6560]">
              Tambahkan rencana atau keinginan baru kalian di kotak atas.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredItems.map((item) => {
              const isEditing = editingId === item.id

              if (isEditing) {
                return (
                  <form
                    key={item.id}
                    onSubmit={(event) => handleSaveEdit(event, item.id)}
                    className="rounded-[18px] border border-[#CBB7E6] bg-[#FFFDF9] p-4 shadow-sm"
                  >
                    <div className="grid gap-3 sm:grid-cols-2">
                      <input
                        type="text"
                        value={editTitle}
                        onChange={(event) => setEditTitle(event.target.value)}
                        placeholder="Judul keinginan"
                        className="w-full rounded-xl border border-[#DFD5C8] bg-white px-3 py-2 text-sm text-[#2B211E] focus:border-[#9B2D20] focus:outline-none"
                      />
                      <input
                        type="text"
                        value={editNote}
                        onChange={(event) => setEditNote(event.target.value)}
                        placeholder="Catatan (opsional)"
                        className="w-full rounded-xl border border-[#DFD5C8] bg-white px-3 py-2 text-sm text-[#2B211E] focus:border-[#9B2D20] focus:outline-none"
                      />
                    </div>
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap gap-1.5">
                        {WISHLIST_CATEGORIES.map((category) => (
                          <button
                            key={category}
                            type="button"
                            onClick={() => setEditCategory(category)}
                            className={`cursor-pointer rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                              editCategory === category
                                ? 'border-[#9B2D20] bg-[#9B2D20] text-[#FDF9F3]'
                                : 'border-[#E7DCD0] bg-[#FAF6F0] text-[#6E6560]'
                            }`}
                          >
                            {category}
                          </button>
                        ))}
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[#F1EEE8] px-3.5 py-1.5 text-xs font-medium text-[#6E6560]"
                        >
                          <X className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Batal</span>
                        </button>
                        <button
                          type="submit"
                          className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[#9B2D20] px-4 py-1.5 text-xs font-medium text-[#FDF9F3]"
                        >
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Simpan</span>
                        </button>
                      </div>
                    </div>
                  </form>
                )
              }

              return (
                <article
                  key={item.id}
                  className={`flex items-start justify-between gap-3 rounded-[18px] border p-4 transition ${
                    item.completed
                      ? 'border-[#E7DCD0]/80 bg-[#FAF6F0]/80'
                      : 'border-[#E7DCD0] bg-[#FFFDF9] shadow-[0_10px_26px_-18px_rgba(92,68,54,0.16)]'
                  }`}
                >
                  <div className="flex min-w-0 flex-1 items-start gap-3">
                    <button
                      type="button"
                      onClick={() => handleToggleCompleted(item.id)}
                      aria-label={
                        item.completed
                          ? `Tandai "${item.title}" belum tercapai`
                          : `Tandai "${item.title}" sudah tercapai`
                      }
                      className={`mt-0.5 flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-full border transition ${
                        item.completed
                          ? 'border-[#9B2D20] bg-[#9B2D20] text-[#FDF9F3]'
                          : 'border-[#D9A7B2] bg-white text-transparent hover:border-[#9B2D20]'
                      }`}
                    >
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-[#F1EEE8] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#9B2D20]">
                          {item.category || 'Impian'}
                        </span>
                        {item.completed && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#F9E8E6] px-2 py-0.5 text-[10px] font-semibold text-[#9B2D20]">
                            <Heart className="h-2.5 w-2.5 fill-current" aria-hidden="true" />
                            <span>Tercapai</span>
                          </span>
                        )}
                      </div>

                      <h2
                        className={`mt-1.5 font-serif text-base font-bold sm:text-lg ${
                          item.completed ? 'text-[#8E847D] line-through' : 'text-[#2B211E]'
                        }`}
                      >
                        {item.title}
                      </h2>

                      {item.note && (
                        <p className="mt-0.5 text-xs leading-relaxed text-[#6E6560]">{item.note}</p>
                      )}
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => startEditWish(item)}
                      aria-label={`Edit wishlist ${item.title}`}
                      className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-[#6E6560] transition hover:bg-[#F1EEE8] hover:text-[#2B211E]"
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteWish(item.id)}
                      aria-label={`Hapus wishlist ${item.title}`}
                      className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-[#9B2D20]/80 transition hover:bg-[#F9E8E6] hover:text-[#9B2D20]"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}

export default WishlistPage
