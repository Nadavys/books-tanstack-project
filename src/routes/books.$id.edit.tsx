import { createFileRoute, Link, useRouter } from '@tanstack/react-router'
import { useServerFn } from '@tanstack/react-start'
import { getBook, updateBook } from '../functions/books'

export const Route = createFileRoute('/books/$id/edit')({
  loader: ({ params }) => getBook({ data: Number(params.id) }),
  component: EditBook,
})

const GENRES = ['Technology', 'Fantasy', 'Sci-Fi', 'History', 'Psychology', 'Fiction', 'Non-Fiction', 'Philosophy', 'Other']

function EditBook() {
  const book = Route.useLoaderData()
  const { id } = Route.useParams()
  const router = useRouter()
  const update = useServerFn(updateBook)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    const coverUrl = (fd.get('coverUrl') as string).trim() || null
    await update({
      data: {
        id: book.id,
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
    router.navigate({ to: '/books/$id', params: { id } })
  }

  return (
    <main className="max-w-[1500px] mx-auto px-6 py-10">
      <Link to="/books/$id" params={{ id }} className="mono text-[10px] tracking-[0.3em] uppercase text-neutral-500 hover:text-white no-underline">
        ← Back to book
      </Link>
      <h1 className="mt-6 text-4xl" style={{ fontWeight: 400, letterSpacing: '-0.02em' }}>
        Edit "{book.title}"
      </h1>
      <form onSubmit={handleSubmit} className="mt-8 max-w-2xl space-y-4 border hair-paper p-8">
        {[
          { name: 'title', label: 'Title', required: true, defaultValue: book.title },
          { name: 'author', label: 'Author', required: true, defaultValue: book.author },
          { name: 'year', label: 'Year', type: 'number', required: true, defaultValue: String(book.year) },
          { name: 'pages', label: 'Pages', type: 'number', defaultValue: book.pages ? String(book.pages) : '' },
          { name: 'coverUrl', label: 'Cover URL (optional)', defaultValue: book.coverUrl ?? '' },
        ].map(({ name, label, type, required, defaultValue }) => (
          <label key={name} className="block">
            <div className="mono text-[10px] tracking-[0.3em] uppercase text-neutral-500 mb-1.5">{label}</div>
            <input name={name} type={type ?? 'text'} required={required} defaultValue={defaultValue} className="field" />
          </label>
        ))}
        <label className="block">
          <div className="mono text-[10px] tracking-[0.3em] uppercase text-neutral-500 mb-1.5">Genre</div>
          <select name="genre" defaultValue={book.genre} className="field appearance-none">
            {GENRES.map((g) => <option key={g} style={{ background: '#0a0a0a' }}>{g}</option>)}
          </select>
        </label>
        <label className="block">
          <div className="mono text-[10px] tracking-[0.3em] uppercase text-neutral-500 mb-1.5">Description</div>
          <textarea name="description" required rows={3} defaultValue={book.description} className="field resize-none" />
        </label>
        <label className="block">
          <div className="mono text-[10px] tracking-[0.3em] uppercase text-neutral-500 mb-1.5">Status</div>
          <select name="status" defaultValue={book.status} className="field appearance-none">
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
          Save changes →
        </button>
      </form>
    </main>
  )
}
