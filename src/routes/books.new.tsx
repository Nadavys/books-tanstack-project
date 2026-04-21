import { createFileRoute, Link, useRouter } from '@tanstack/react-router'
import { useServerFn } from '@tanstack/react-start'
import { createBook } from '../functions/books'
import type { SortKey } from '../functions/books'

const noSearch = { q: undefined as string | undefined, genre: undefined as string | undefined, sort: undefined as SortKey | undefined }

export const Route = createFileRoute('/books/new')({
  component: NewBook,
})

function NewBook() {
  const router = useRouter()
  const create = useServerFn(createBook)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    const coverUrl = (fd.get('coverUrl') as string).trim() || null
    const book = await create({
      data: {
        title: fd.get('title') as string,
        author: fd.get('author') as string,
        year: Number(fd.get('year')),
        genre: fd.get('genre') as string,
        description: fd.get('description') as string,
        coverUrl,
        pages: fd.get('pages') ? Number(fd.get('pages')) : null,
        status: (fd.get('status') as 'to-read' | 'reading' | 'read') ?? 'to-read',
      },
    })
    router.navigate({ to: '/books/$id', params: { id: String(book.id) }, search: (prev) => prev })
  }

  return (
    <main className="max-w-[1500px] mx-auto px-6 py-10">
      <Link to="/" search={noSearch} className="mono text-[10px] tracking-[0.3em] uppercase text-neutral-500 hover:text-white no-underline">
        ← Back to catalog
      </Link>
      <h1 className="mt-6 text-4xl" style={{ fontWeight: 400, letterSpacing: '-0.02em' }}>Add a book</h1>
      <form onSubmit={handleSubmit} className="mt-8 max-w-2xl space-y-4 border hair-paper p-8">
        {[
          { name: 'title', label: 'Title', required: true },
          { name: 'author', label: 'Author', required: true },
          { name: 'year', label: 'Year', type: 'number', required: true },
          { name: 'genre', label: 'Genre', required: true },
          { name: 'pages', label: 'Pages', type: 'number' },
          { name: 'coverUrl', label: 'Cover URL (optional)' },
        ].map(({ name, label, type, required }) => (
          <label key={name} className="block">
            <div className="mono text-[10px] tracking-[0.3em] uppercase text-neutral-500 mb-1.5">{label}</div>
            <input name={name} type={type ?? 'text'} required={required} className="field" />
          </label>
        ))}
        <label className="block">
          <div className="mono text-[10px] tracking-[0.3em] uppercase text-neutral-500 mb-1.5">Description</div>
          <textarea name="description" required rows={3} className="field resize-none" />
        </label>
        <label className="block">
          <div className="mono text-[10px] tracking-[0.3em] uppercase text-neutral-500 mb-1.5">Status</div>
          <select name="status" className="field appearance-none">
            <option value="to-read" style={{ background: '#0a0a0a' }}>To read</option>
            <option value="reading" style={{ background: '#0a0a0a' }}>Reading</option>
            <option value="read" style={{ background: '#0a0a0a' }}>Read</option>
          </select>
        </label>
        <button
          type="submit"
          className="mono text-[10px] tracking-[0.2em] uppercase px-6 h-10 text-black"
          style={{ background: 'var(--accent)' }}
        >
          Catalog it →
        </button>
      </form>
    </main>
  )
}
