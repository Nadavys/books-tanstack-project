import { createFileRoute, Link, useRouter } from '@tanstack/react-router'
import { useServerFn } from '@tanstack/react-start'
import { getBook, deleteBook } from '../functions/books'
import type { SortKey } from '../functions/books'

const noSearch = { q: undefined as string | undefined, genre: undefined as string | undefined, sort: undefined as SortKey | undefined }

export const Route = createFileRoute('/books/$id')({
  loader: ({ params }) => getBook({ data: Number(params.id) }),
  notFoundComponent: () => (
    <main className="max-w-[1500px] mx-auto px-6 py-16 text-center">
      <p className="mono text-[10px] tracking-[0.3em] uppercase text-neutral-500 mb-3">404</p>
      <h1 className="text-4xl" style={{ fontWeight: 400 }}>Book not found</h1>
      <Link to="/" search={noSearch} className="mono text-[10px] tracking-[0.2em] uppercase text-neutral-500 hover:text-white no-underline mt-4 inline-block">
        ← Back to catalog
      </Link>
    </main>
  ),
  component: BookDetail,
})

function BookDetail() {
  const book = Route.useLoaderData()
  const { id } = Route.useParams()
  const router = useRouter()
  const deleteFn = useServerFn(deleteBook)

  async function handleDelete() {
    if (!confirm(`Delete "${book.title}"?`)) return
    await deleteFn({ data: book.id })
    router.navigate({ to: '/', search: noSearch })
  }

  return (
    <main className="max-w-[1500px] mx-auto px-6 pb-16 pt-10">
      <div className="mb-8 flex items-center justify-between">
        <Link to="/" search={noSearch} className="mono text-[10px] tracking-[0.3em] uppercase text-neutral-500 hover:text-white no-underline">
          ← Back to catalog
        </Link>
        <div className="flex gap-3">
          <Link
            to="/books/$id/edit"
            params={{ id }}
            className="mono text-[10px] tracking-[0.2em] uppercase px-4 h-8 flex items-center border hair-paper text-neutral-300 hover:text-white no-underline"
          >
            Edit
          </Link>
          <button
            onClick={handleDelete}
            className="mono text-[10px] tracking-[0.2em] uppercase px-4 h-8 border text-red-500 hover:bg-red-500/10"
            style={{ borderColor: 'rgba(200,60,60,0.3)' }}
          >
            Delete
          </button>
        </div>
      </div>

      <article className="border hair-paper overflow-hidden">
        <div className="flex flex-col sm:flex-row">
          {book.coverUrl && (
            <div className="shrink-0 sm:w-52">
              <img
                src={book.coverUrl}
                alt={`${book.title} cover`}
                className="h-64 w-full object-cover object-top sm:h-full"
              />
            </div>
          )}
          <div className="flex flex-col justify-center p-8 sm:p-12">
            <div className="mono text-[10px] tracking-[0.3em] uppercase text-neutral-500 mb-3">
              {book.genre} · {book.year}
              {book.pages ? ` · ${book.pages} pp` : ''}
            </div>
            <h1
              className="text-4xl sm:text-5xl text-white mb-3"
              style={{ fontWeight: 400, lineHeight: 0.95, letterSpacing: '-0.02em' }}
            >
              {book.title}
            </h1>
            <p className="italic text-lg text-neutral-300 mb-8">by {book.author}</p>
            <p className="max-w-2xl text-lg leading-relaxed text-neutral-200" style={{ fontWeight: 300 }}>
              {book.description}
            </p>
          </div>
        </div>
      </article>
    </main>
  )
}
