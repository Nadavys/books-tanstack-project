import { createFileRoute } from '@tanstack/react-router'
import { useServerFn } from '@tanstack/react-start'
import { useEffect, useState, useMemo, useRef } from 'react'
import { useDebounce } from '../hooks/useDebounce'
import { getBooks, createBook, updateBookStatus, type Book, type SortKey } from '../functions/books'
import { Search, Plus, X, ArrowUpRight, LayoutGrid, AlignLeft } from 'lucide-react'

export const Route = createFileRoute('/')({
  validateSearch: (search: Record<string, unknown>) => ({
    q: typeof search.q === 'string' ? search.q : undefined,
    genre: typeof search.genre === 'string' ? search.genre : undefined,
    sort: (['title', 'author', 'year_asc', 'year_desc'] as SortKey[]).includes(search.sort as SortKey)
      ? (search.sort as SortKey)
      : undefined,
  }),
  loaderDeps: ({ search }) => ({ q: search.q, genre: search.genre, sort: search.sort }),
  loader: ({ deps }) => getBooks({ data: deps }),
  component: BookCatalog,
})

// ---------- PALETTE BY GENRE ----------
const GENRE_PALETTE: Record<string, [string, string, string]> = {
  Technology:   ['#0e1a2b', '#3a7ca5', '#f4efe6'],
  Fantasy:      ['#2a1a0a', '#d97a2e', '#efc275'],
  'Sci-Fi':     ['#0a0a1a', '#5a3a8c', '#c9a227'],
  History:      ['#e4dcc8', '#1c1c1c', '#c24a1e'],
  Psychology:   ['#f4efe6', '#1c1c1c', '#c24a1e'],
  Fiction:      ['#4a0e0e', '#c1392b', '#f4efe6'],
  'Non-Fiction':['#1a2a1a', '#a8c47a', '#f4efe6'],
  Philosophy:   ['#2a2418', '#b89752', '#f4efe6'],
  Other:        ['#1a1a1a', '#d94f2e', '#f4efe6'],
}

function paletteFor(genre: string): [string, string, string] {
  return GENRE_PALETTE[genre] ?? GENRE_PALETTE.Other
}

const STATUS_LABEL: Record<string, string> = {
  'to-read': 'To read',
  reading:   'Reading',
  read:      'Read',
}

// ---------- TYPOGRAPHIC COVER ----------
function Cover({ book, big = false }: { book: Book; big?: boolean }) {
  const [bg, fg, accent] = paletteFor(book.genre)
  const ratio = 1.5
  const titleClamp = big ? 3 : 4

  if (book.coverUrl) {
    return (
      <div className="relative w-full overflow-hidden" style={{ aspectRatio: `1 / ${ratio}` }}>
        <img
          src={book.coverUrl}
          alt={book.title}
          className="absolute inset-0 w-full h-full object-cover object-top"
          onError={(e) => { e.currentTarget.style.display = 'none' }}
        />
      </div>
    )
  }

  return (
    <div
      className="relative w-full overflow-hidden"
      style={{
        aspectRatio: `1 / ${ratio}`,
        background: bg,
        boxShadow: 'inset 0 0 0 1px rgba(0,0,0,.08), inset 0 0 80px rgba(0,0,0,.25)',
      }}
    >
      <div className="absolute inset-0 stripes pointer-events-none" />
      <div className="absolute inset-x-3 top-3 h-px" style={{ background: fg, opacity: 0.5 }} />
      <div className="absolute inset-x-3 bottom-3 h-px" style={{ background: fg, opacity: 0.5 }} />
      <div className="absolute inset-0 flex flex-col justify-between p-4">
        <div className="flex items-start justify-between" style={{ color: fg }}>
          <span className="mono text-[9px] tracking-[0.2em] uppercase opacity-70">
            № {String(book.id).padStart(3, '0')}
          </span>
          <span className="mono text-[9px] tracking-[0.2em] uppercase opacity-70">{book.year}</span>
        </div>
        <div>
          <div
            className="leading-[0.92] break-words"
            style={{
              color: fg,
              fontWeight: 800,
              fontSize: big ? '2.3rem' : 'min(1.6rem, 8cqw)',
              fontVariationSettings: '"opsz" 144',
              letterSpacing: '-0.02em',
              overflow: 'hidden',
              display: '-webkit-box',
              WebkitLineClamp: titleClamp,
              WebkitBoxOrient: 'vertical',
            } as React.CSSProperties}
          >
            {book.title}
          </div>
          <div className="mt-3 flex items-center gap-2" style={{ color: accent }}>
            <span className="block h-[2px] w-6" style={{ background: accent }} />
            <span className="italic text-[11px]" style={{ color: fg, opacity: 0.85 }}>{book.author}</span>
          </div>
        </div>
      </div>
    </div>
  )
}

// ---------- STATUS DOT ----------
function StatusDot({ status }: { status: string }) {
  const map: Record<string, { color: string; label: string }> = {
    reading: { color: 'var(--accent)', label: 'Reading' },
    read:    { color: '#e4dcc8',       label: 'Read' },
    'to-read': { color: '#3a3a3a',    label: 'Queued' },
  }
  const s = map[status] ?? map['to-read']
  return (
    <span className="mono shrink-0 text-[9px] tracking-[0.2em] uppercase text-neutral-500 inline-flex items-center gap-1.5 mt-1">
      <span className="w-1.5 h-1.5 rounded-full" style={{ background: s.color }} />
      {s.label}
    </span>
  )
}

// ---------- STACK CARD ----------
function StackCard({ book, onOpen }: { book: Book; onOpen: () => void }) {
  return (
    <button
      onClick={onOpen}
      className="group mb-8 block w-full text-left break-inside-avoid cover-wrap"
    >
      <div className="cover">
        <Cover book={book} />
      </div>
      <div className="mt-3 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="text-[17px] leading-tight text-white truncate" style={{ fontWeight: 400 }}>
            {book.title}
          </div>
          <div className="mono text-[10px] tracking-[0.2em] uppercase text-neutral-500 mt-1 truncate">
            {book.author} · {book.year}
          </div>
        </div>
        <StatusDot status={book.status} />
      </div>
      <div className="peek mt-2 mono text-[10px] tracking-[0.2em] uppercase text-neutral-600 flex items-center gap-2">
        <span>{book.genre}</span>
        <span>·</span>
        <span>{book.pages ? `${book.pages} pp` : '— pp'}</span>
        <span className="ml-auto inline-flex items-center gap-1 text-neutral-300">
          <ArrowUpRight size={11} /> Open entry
        </span>
      </div>
    </button>
  )
}

// ---------- LIST VIEW ----------
function ListView({ books, onOpen }: { books: Book[]; onOpen: (b: Book) => void }) {
  return (
    <div className="border-t hair-paper">
      {books.map((b) => (
        <button
          key={b.id}
          onClick={() => onOpen(b)}
          className="group w-full text-left grid items-center gap-4 py-5 border-b hair-paper hover:bg-white/[0.02]"
          style={{ gridTemplateColumns: '3rem 1fr 8rem 4rem 4rem 6rem 2rem' }}
        >
          <div className="mono text-[10px] tracking-[0.2em] uppercase text-neutral-600">
            № {String(b.id).padStart(3, '0')}
          </div>
          <div className="flex items-center gap-4 min-w-0">
            <div className="w-10 shrink-0"><Cover book={b} /></div>
            <div className="min-w-0">
              <div className="text-xl leading-tight text-white truncate" style={{ fontWeight: 400 }}>
                {b.title}
              </div>
              <div className="mono text-[10px] tracking-[0.2em] uppercase text-neutral-500 mt-1 truncate">
                {b.author}
              </div>
            </div>
          </div>
          <div className="mono text-[10px] tracking-[0.2em] uppercase text-neutral-400">{b.genre}</div>
          <div className="mono text-[10px] tracking-[0.2em] uppercase text-neutral-400">{b.year}</div>
          <div className="mono text-[10px] tracking-[0.2em] uppercase text-neutral-400">
            {b.pages ? `${b.pages} pp` : '—'}
          </div>
          <div><StatusDot status={b.status} /></div>
          <div className="flex justify-end">
            <ArrowUpRight size={14} className="text-neutral-600 group-hover:text-white" />
          </div>
        </button>
      ))}
    </div>
  )
}

// ---------- DETAIL DRAWER ----------
function DetailDrawer({
  book,
  onClose,
  onStatusChange,
}: {
  book: Book
  onClose: () => void
  onStatusChange: (book: Book) => void
}) {
  const updateStatus = useServerFn(updateBookStatus)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    requestAnimationFrame(() => setOpen(true))
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = '' }
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  async function handleStatus(s: 'to-read' | 'reading' | 'read') {
    const updated = await updateStatus({ data: { id: book.id, status: s } })
    onStatusChange(updated)
  }

  return (
    <div className="fixed inset-0 z-50">
      <div onClick={onClose} className="absolute inset-0 bg-black/70 backdrop-blur-sm" />
      <aside
        className={`drawer-panel ${open ? 'drawer-open' : ''} absolute right-0 top-0 h-full w-full md:w-[640px] bg-[#0d0d0d] border-l hair-paper overflow-y-auto`}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between px-6 h-14 border-b hair-paper bg-[#0d0d0d]/95 backdrop-blur">
          <div className="mono text-[10px] tracking-[0.3em] uppercase text-neutral-500">
            Entry / № {String(book.id).padStart(3, '0')}
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center border hair-paper hover:bg-white hover:text-black"
          >
            <X size={14} />
          </button>
        </div>

        <div className="px-6 pt-8 pb-4 border-b hair-paper">
          <div className="flex items-start gap-6">
            <div className="w-32 shrink-0 shadow-2xl"><Cover book={book} big /></div>
            <div className="min-w-0 flex-1">
              <div className="mono text-[10px] tracking-[0.3em] uppercase text-neutral-500">
                {book.genre} · {book.year}
              </div>
              <h2
                className="mt-2 text-white"
                style={{
                  fontSize: 'clamp(1.75rem,4vw,2.75rem)',
                  lineHeight: 0.95,
                  letterSpacing: '-0.02em',
                  fontWeight: 400,
                  fontVariationSettings: '"opsz" 144',
                }}
              >
                {book.title}
              </h2>
              <div className="italic text-lg text-neutral-300 mt-2">by {book.author}</div>
            </div>
          </div>
        </div>

        <div className="px-6 py-5 border-b hair-paper">
          <div className="mono text-[10px] tracking-[0.3em] uppercase text-neutral-500 mb-3">Status</div>
          <div className="flex gap-2">
            {(Object.keys(STATUS_LABEL) as Array<'to-read' | 'reading' | 'read'>).map((s) => (
              <button
                key={s}
                onClick={() => handleStatus(s)}
                className={`mono text-[10px] tracking-[0.2em] uppercase px-3 h-9 border hair-paper flex-1 ${
                  book.status === s
                    ? 'bg-white text-black border-white'
                    : 'text-neutral-300 hover:text-white'
                }`}
              >
                {STATUS_LABEL[s]}
              </button>
            ))}
          </div>
        </div>

        <div className="px-6 py-6 border-b hair-paper">
          <div className="mono text-[10px] tracking-[0.3em] uppercase text-neutral-500 mb-3">Summary</div>
          <p className="text-xl leading-snug text-neutral-200" style={{ fontWeight: 300 }}>
            {book.description}
          </p>
        </div>

        <div className="grid grid-cols-3 border-b hair-paper">
          {[
            ['Pages', book.pages ?? '—'],
            ['First ed.', book.year],
            ['Genre', book.genre],
          ].map(([k, v]) => (
            <div key={k} className="p-5 border-r hair-paper last:border-r-0">
              <div className="mono text-[9px] tracking-[0.3em] uppercase text-neutral-500">{k}</div>
              <div className="mt-2 text-2xl text-white" style={{ fontWeight: 300 }}>{v}</div>
            </div>
          ))}
        </div>

      </aside>
    </div>
  )
}

// ---------- ADD BOOK MODAL ----------
const GENRES = ['Technology', 'Fantasy', 'Sci-Fi', 'History', 'Psychology', 'Fiction', 'Non-Fiction', 'Philosophy', 'Other']

const PALETTE_PRESETS: [string, string, string][] = [
  ['#1a1a1a', '#d94f2e', '#f4efe6'],
  ['#e4dcc8', '#1c1c1c', '#c24a1e'],
  ['#0e1a2b', '#3a7ca5', '#f4efe6'],
  ['#2a1a0a', '#d97a2e', '#efc275'],
  ['#4a0e0e', '#c1392b', '#f4efe6'],
  ['#1a2a1a', '#a8c47a', '#f4efe6'],
]

function AddBookModal({ onClose, onAdd }: { onClose: () => void; onAdd: (b: Book) => void }) {
  const addBook = useServerFn(createBook)
  const [saving, setSaving] = useState(false)
  const [palette, setPalette] = useState<[string, string, string]>(PALETTE_PRESETS[0])
  const [f, setF] = useState({
    title: '', author: '', year: '', genre: 'Fiction', pages: '', description: '',
    status: 'to-read' as 'to-read' | 'reading' | 'read',
    coverUrl: '',
  })

  useEffect(() => {
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = '' }
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const previewBook: Book = {
    id: 0,
    title: f.title || 'Untitled',
    author: f.author || 'Unknown author',
    year: Number(f.year) || 2026,
    genre: f.genre,
    description: f.description,
    coverUrl: f.coverUrl || null,
    pages: Number(f.pages) || null,
    status: f.status,
  }

  const canSave = f.title.trim() && f.author.trim()

  async function handleSave() {
    if (!canSave || saving) return
    setSaving(true)
    try {
      const book = await addBook({
        data: {
          title: f.title.trim(),
          author: f.author.trim(),
          year: Number(f.year) || 2026,
          genre: f.genre,
          description: f.description.trim() || 'No summary yet.',
          coverUrl: f.coverUrl.trim() || null,
          pages: f.pages ? Number(f.pages) : null,
          status: f.status,
        },
      })
      onAdd(book)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div onClick={onClose} className="absolute inset-0 bg-black/70 backdrop-blur-sm" />
      <div className="relative w-full max-w-3xl bg-[#0d0d0d] border hair-paper grid md:grid-cols-12 max-h-[90vh] overflow-y-auto">
        {/* Preview column */}
        <div className="md:col-span-5 p-8 border-r hair-paper bg-[#0a0a0a] flex flex-col">
          <div className="mono text-[10px] tracking-[0.3em] uppercase text-neutral-500 mb-6">Preview</div>
          <div className="w-full max-w-[220px] self-center">
            <Cover book={previewBook} big />
          </div>
          <div className="mt-6">
            <div className="text-2xl leading-tight" style={{ fontWeight: 400 }}>
              {f.title || 'Untitled'}
            </div>
            <div className="mono text-[10px] tracking-[0.2em] uppercase text-neutral-500 mt-2">
              {f.author || 'Unknown author'}
            </div>
          </div>
          {!f.coverUrl && (
            <div className="mt-6">
              <div className="mono text-[10px] tracking-[0.3em] uppercase text-neutral-500 mb-2">Palette</div>
              <div className="grid grid-cols-6 gap-2">
                {PALETTE_PRESETS.map((p, i) => (
                  <button
                    key={i}
                    onClick={() => setPalette(p)}
                    className={`h-10 border ${JSON.stringify(p) === JSON.stringify(palette) ? 'border-white' : 'border-white/10'}`}
                  >
                    <div className="h-full flex">
                      {p.map((c, j) => <div key={j} className="flex-1" style={{ background: c }} />)}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Form column */}
        <div className="md:col-span-7 p-8">
          <div className="flex items-center justify-between mb-6">
            <div>
              <div className="mono text-[10px] tracking-[0.3em] uppercase text-neutral-500">New Acquisition</div>
              <h3 className="text-3xl mt-1" style={{ fontWeight: 400, letterSpacing: '-0.02em' }}>
                Add to the stacks
              </h3>
            </div>
            <button
              onClick={onClose}
              className="w-8 h-8 flex items-center justify-center border hair-paper hover:bg-white hover:text-black"
            >
              <X size={14} />
            </button>
          </div>

          <div className="space-y-4">
            <label className="block">
              <div className="mono text-[10px] tracking-[0.3em] uppercase text-neutral-500 mb-1.5">Title</div>
              <input
                value={f.title}
                onChange={(e) => setF({ ...f, title: e.target.value })}
                className="field"
                autoFocus
              />
            </label>
            <label className="block">
              <div className="mono text-[10px] tracking-[0.3em] uppercase text-neutral-500 mb-1.5">Author</div>
              <input value={f.author} onChange={(e) => setF({ ...f, author: e.target.value })} className="field" />
            </label>
            <div className="grid grid-cols-3 gap-4">
              <label className="block">
                <div className="mono text-[10px] tracking-[0.3em] uppercase text-neutral-500 mb-1.5">Year</div>
                <input
                  value={f.year}
                  onChange={(e) => setF({ ...f, year: e.target.value })}
                  className="field"
                  inputMode="numeric"
                />
              </label>
              <label className="block">
                <div className="mono text-[10px] tracking-[0.3em] uppercase text-neutral-500 mb-1.5">Pages</div>
                <input
                  value={f.pages}
                  onChange={(e) => setF({ ...f, pages: e.target.value })}
                  className="field"
                  inputMode="numeric"
                />
              </label>
              <label className="block">
                <div className="mono text-[10px] tracking-[0.3em] uppercase text-neutral-500 mb-1.5">Genre</div>
                <select
                  value={f.genre}
                  onChange={(e) => setF({ ...f, genre: e.target.value })}
                  className="field appearance-none cursor-pointer"
                >
                  {GENRES.map((g) => (
                    <option key={g} style={{ background: '#0a0a0a' }}>{g}</option>
                  ))}
                </select>
              </label>
            </div>
            <label className="block">
              <div className="mono text-[10px] tracking-[0.3em] uppercase text-neutral-500 mb-1.5">
                Summary
              </div>
              <textarea
                value={f.description}
                onChange={(e) => setF({ ...f, description: e.target.value })}
                rows={2}
                className="field resize-none"
              />
            </label>
            <label className="block">
              <div className="mono text-[10px] tracking-[0.3em] uppercase text-neutral-500 mb-1.5">
                Cover URL <span className="opacity-50 normal-case">(optional)</span>
              </div>
              <input
                value={f.coverUrl}
                onChange={(e) => setF({ ...f, coverUrl: e.target.value })}
                className="field"
                placeholder="https://…"
              />
            </label>
            <div>
              <div className="mono text-[10px] tracking-[0.3em] uppercase text-neutral-500 mb-1.5">Status</div>
              <div className="flex gap-2">
                {(Object.keys(STATUS_LABEL) as Array<'to-read' | 'reading' | 'read'>).map((s) => (
                  <button
                    key={s}
                    onClick={() => setF({ ...f, status: s })}
                    className={`mono text-[10px] tracking-[0.2em] uppercase px-3 h-9 border hair-paper flex-1 ${
                      f.status === s ? 'bg-white text-black border-white' : 'text-neutral-300 hover:text-white'
                    }`}
                  >
                    {STATUS_LABEL[s]}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-8 flex items-center justify-between gap-3">
            <div className="mono text-[10px] tracking-[0.3em] uppercase text-neutral-600">Esc to cancel</div>
            <div className="flex gap-2">
              <button
                onClick={onClose}
                className="mono text-[10px] tracking-[0.2em] uppercase px-4 h-10 border hair-paper hover:bg-white/5"
              >
                Cancel
              </button>
              <button
                disabled={!canSave || saving}
                onClick={handleSave}
                className="mono text-[10px] tracking-[0.2em] uppercase px-4 h-10 text-black disabled:opacity-30"
                style={{ background: 'var(--accent)' }}
              >
                {saving ? 'Saving…' : 'Catalog it →'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

// ---------- SORT OPTIONS ----------
const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: 'year_desc', label: 'Newest' },
  { value: 'year_asc',  label: 'Oldest' },
  { value: 'title',     label: 'Title A→Z' },
  { value: 'author',    label: 'Author' },
]

// ---------- MAIN CATALOG ----------
function BookCatalog() {
  const initialData = Route.useLoaderData()
  const { q, genre: activeGenre, sort: activeSort } = Route.useSearch()
  const navigate = Route.useNavigate()

  const [books, setBooks] = useState(initialData.books)
  const [genres] = useState(initialData.genres)

  const [inputVal, setInputVal] = useState(q ?? '')
  const debouncedQ = useDebounce(inputVal, 300)

  const [detail, setDetail] = useState<Book | null>(null)
  const [addOpen, setAddOpen] = useState(false)
  const [view, setView] = useState<'stacks' | 'list'>('stacks')

  const searchRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    navigate({ search: (prev) => ({ ...prev, q: debouncedQ || undefined }) })
  }, [debouncedQ])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { setDetail(null); setAddOpen(false) }
      if (e.key === '/' && document.activeElement?.tagName !== 'INPUT' && document.activeElement?.tagName !== 'TEXTAREA') {
        e.preventDefault()
        searchRef.current?.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const stats = useMemo(() => ({
    total: books.length,
    reading: books.filter((b) => b.status === 'reading').length,
    read: books.filter((b) => b.status === 'read').length,
    toRead: books.filter((b) => b.status === 'to-read').length,
    pages: books.reduce((s, b) => s + (b.pages ?? 0), 0),
  }), [books])

  const allGenres = useMemo(() => ['All', ...genres], [genres])

  function setGenre(g: string | undefined) {
    navigate({ search: (prev) => ({ ...prev, genre: g }) })
  }

  function setSort(s: SortKey) {
    navigate({ search: (prev) => ({ ...prev, sort: s }) })
  }

  function handleStatusChange(updated: Book) {
    setBooks((bs) => bs.map((b) => (b.id === updated.id ? updated : b)))
    setDetail(updated)
  }

  function handleBookAdded(book: Book) {
    setBooks((bs) => [book, ...bs])
    setAddOpen(false)
  }

  const currentlyReading = books.filter((b) => b.status === 'reading').slice(0, 3)

  return (
    <div className="min-h-screen grain">

      {/* ---- TOP NAV ---- */}
      <header className="border-b hair-paper">
        <div className="max-w-[1500px] mx-auto px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-8">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full" style={{ background: 'var(--accent)' }} />
              <span className="mono text-[11px] tracking-[0.3em] uppercase">Stacks</span>
              <span className="mono text-[10px] tracking-[0.2em] text-neutral-500">// A READING ARCHIVE</span>
            </div>
            <nav className="hidden md:flex items-center gap-6 mono text-[11px] tracking-[0.2em] uppercase text-neutral-400">
              <span className="text-white border-b border-white/60 pb-0.5">Catalog</span>
            </nav>
          </div>
          <div className="flex items-center gap-3">
            <div className="mono text-[10px] tracking-[0.2em] uppercase text-neutral-500 hidden md:block">
              <span className="text-neutral-300">{stats.reading}</span> reading ·{' '}
              <span className="text-neutral-300">{stats.read}</span> read ·{' '}
              <span className="text-neutral-300">{stats.toRead}</span> queued
            </div>
            <button
              onClick={() => setAddOpen(true)}
              className="inline-flex items-center gap-2 px-3 h-8 border border-white/80 hover:bg-white hover:text-black"
            >
              <Plus size={14} />
              <span className="mono text-[10px] tracking-[0.2em] uppercase">Acquire</span>
            </button>
          </div>
        </div>
      </header>

      {/* ---- MASTHEAD ---- */}
      <section className="border-b hair-paper">
        <div className="max-w-[1500px] mx-auto px-6 pt-6 pb-6 grid grid-cols-12 gap-6">
          <div className="col-span-12 md:col-span-8">
            <h1
              className="mt-1"
              style={{
                fontSize: 'clamp(1.8rem, 4vw, 3.5rem)',
                lineHeight: 0.95,
                letterSpacing: '-0.03em',
                fontWeight: 300,
                fontVariationSettings: '"opsz" 144',
              }}
            >
              The <em style={{ fontStyle: 'italic', fontWeight: 400 }}>private</em>{' '}
              <strong style={{ fontWeight: 800 }}>library</strong>{' '}
              <em style={{ fontStyle: 'italic', color: 'var(--accent)' }}>of a curious reader.</em>
            </h1>
            <p className="mt-3 text-neutral-500 text-sm mono tracking-[0.1em]">
              {stats.total} volumes · {stats.pages.toLocaleString()} pages · {stats.reading} in progress
            </p>
          </div>
          {currentlyReading.length > 0 && (
            <aside className="col-span-12 md:col-span-4 md:pl-8 md:border-l hair-paper flex flex-col justify-end">
              <div className="mono text-[10px] tracking-[0.3em] uppercase text-neutral-500 mb-3">Currently open</div>
              {currentlyReading.map((b) => (
                <button
                  key={b.id}
                  onClick={() => setDetail(b)}
                  className="group text-left py-3 border-t hair-paper flex items-center gap-4 hover:bg-white/[0.02] -mx-2 px-2"
                >
                  <div className="w-10 shrink-0"><Cover book={b} /></div>
                  <div className="flex-1 min-w-0">
                    <div className="text-lg leading-tight truncate" style={{ fontWeight: 400 }}>{b.title}</div>
                    <div className="mono text-[10px] tracking-[0.2em] uppercase text-neutral-500 mt-1 truncate">
                      {b.author}
                    </div>
                  </div>
                  <ArrowUpRight size={14} className="text-neutral-600 group-hover:text-white" />
                </button>
              ))}
            </aside>
          )}
        </div>
      </section>

      {/* ---- TICKER ---- */}
      <section className="border-b hair-paper overflow-hidden">
        <div className="marquee-track flex gap-10 py-3 mono text-[10px] tracking-[0.3em] uppercase text-neutral-500 whitespace-nowrap">
          {[0, 1].map((i) => (
            <span key={i} className="inline-flex gap-10">
              {books.map((b) => (
                <span key={`${i}-${b.id}`} className="inline-flex items-center gap-3">
                  <span className="text-neutral-300">{b.title}</span>
                  <span>—</span>
                  <span>{b.author}</span>
                  <span>·</span>
                  <span>{b.year}</span>
                  <span className="text-neutral-700">◆</span>
                </span>
              ))}
            </span>
          ))}
        </div>
      </section>

      {/* ---- CONTROLS ---- */}
      <section className="sticky top-0 z-40 border-b hair-paper" style={{ background: 'rgba(10,10,10,0.95)', backdropFilter: 'blur(8px)' }}>
        <div className="max-w-[1500px] mx-auto px-6 py-4 grid grid-cols-12 gap-4 items-center">
          <div className="col-span-12 lg:col-span-5 flex items-center gap-3 border hair-paper px-3 h-10">
            <Search size={14} className="text-neutral-500 shrink-0" />
            <input
              ref={searchRef}
              id="search-input"
              value={inputVal}
              onChange={(e) => setInputVal(e.target.value)}
              placeholder="Search by title or author…"
              className="flex-1 bg-transparent outline-none text-base placeholder:text-neutral-600"
              style={{ fontFamily: 'Fraunces, serif' }}
            />
            <kbd className="mono text-[10px] tracking-[0.2em] uppercase text-neutral-500 border hair-paper px-1.5 py-0.5">
              /
            </kbd>
          </div>

          <div className="col-span-12 lg:col-span-5 flex items-center gap-1 overflow-x-auto">
            {allGenres.map((g) => {
              const count = g === 'All' ? books.length : books.filter((b) => b.genre === g).length
              const active = g === 'All' ? !activeGenre : g === activeGenre
              return (
                <button
                  key={g}
                  onClick={() => setGenre(g === 'All' ? undefined : (g === activeGenre ? undefined : g))}
                  className={`shrink-0 mono text-[10px] tracking-[0.2em] uppercase px-3 h-8 border hair-paper ${
                    active ? 'bg-white text-black border-white' : 'text-neutral-400 hover:text-white'
                  }`}
                >
                  {g}
                  <span className="ml-2 text-[9px] opacity-60">{count}</span>
                </button>
              )
            })}
          </div>

          <div className="col-span-12 lg:col-span-2 flex items-center gap-2 justify-end">
            <div className="relative">
              <select
                value={activeSort ?? 'year_desc'}
                onChange={(e) => setSort(e.target.value as SortKey)}
                className="appearance-none bg-transparent border hair-paper h-8 pl-3 pr-8 mono text-[10px] tracking-[0.2em] uppercase text-neutral-300 cursor-pointer outline-none"
              >
                {SORT_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value} style={{ background: '#0a0a0a' }}>
                    {o.label}
                  </option>
                ))}
              </select>
              <span className="absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <polyline points="6 9 12 15 18 9" />
                </svg>
              </span>
            </div>
            <div className="flex border hair-paper h-8">
              <button
                onClick={() => setView('stacks')}
                className={`w-8 h-8 flex items-center justify-center ${view === 'stacks' ? 'bg-white text-black' : 'text-neutral-400 hover:text-white'}`}
              >
                <LayoutGrid size={14} />
              </button>
              <button
                onClick={() => setView('list')}
                className={`w-8 h-8 flex items-center justify-center border-l hair-paper ${view === 'list' ? 'bg-white text-black' : 'text-neutral-400 hover:text-white'}`}
              >
                <AlignLeft size={14} />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ---- MAIN GRID ---- */}
      <main className="max-w-[1500px] mx-auto px-6 py-10">
        <div className="flex items-baseline justify-between mb-6">
          <div className="mono text-[10px] tracking-[0.3em] uppercase text-neutral-500">
            Showing <span className="text-white">{books.length}</span> of {stats.total}
            {activeGenre && <> · <span className="text-white">{activeGenre}</span></>}
            {q && <> · matching <span className="text-white">"{q}"</span></>}
          </div>
        </div>

        {view === 'stacks' ? (
          <div className="columns-2 md:columns-3 lg:columns-4 xl:columns-5 gap-6">
            {books.map((b) => (
              <StackCard key={b.id} book={b} onOpen={() => setDetail(b)} />
            ))}
          </div>
        ) : (
          <ListView books={books} onOpen={setDetail} />
        )}

        {books.length === 0 && (
          <div className="py-24 text-center">
            <div className="text-4xl italic text-neutral-500" style={{ fontWeight: 300 }}>
              Nothing on these shelves.
            </div>
            <div className="mono text-[10px] tracking-[0.3em] uppercase text-neutral-600 mt-3">
              Try a different query or category.
            </div>
          </div>
        )}
      </main>

      {/* ---- FOOTER ---- */}
      <footer className="border-t hair-paper mt-20">
        <div className="max-w-[1500px] mx-auto px-6 py-8 flex items-center justify-between mono text-[10px] tracking-[0.3em] uppercase text-neutral-600">
          <div className="text-xl text-white" style={{ fontFamily: 'Fraunces, serif', fontWeight: 300, letterSpacing: '-0.02em' }}>
            Stacks<span style={{ color: 'var(--accent)' }}>.</span>
          </div>
        </div>
      </footer>

      {/* ---- DETAIL DRAWER ---- */}
      {detail && (
        <DetailDrawer
          book={detail}
          onClose={() => setDetail(null)}
          onStatusChange={handleStatusChange}
        />
      )}

      {/* ---- ADD MODAL ---- */}
      {addOpen && (
        <AddBookModal
          onClose={() => setAddOpen(false)}
          onAdd={handleBookAdded}
        />
      )}
    </div>
  )
}
