import { createServerFn } from '@tanstack/react-start'
import { notFound } from '@tanstack/react-router'
import { and, asc, desc, eq, like, or, SQL } from 'drizzle-orm'
import { db, schema } from '../db/index'

// Defined here (not re-exported from schema) to keep drizzle out of the client bundle
export type Book = {
  id: number
  title: string
  author: string
  year: number
  genre: string
  description: string
  coverUrl: string | null
  pages: number | null
  status: 'to-read' | 'reading' | 'read'
}

export type SortKey = 'title' | 'author' | 'year_asc' | 'year_desc'

export const getBooks = createServerFn({ method: 'GET' })
  .inputValidator((data: { q?: string; genre?: string; sort?: SortKey } | undefined) => data)
  .handler(async ({ data }) => {
    const q = data?.q?.trim()
    const genre = data?.genre?.trim()
    const sort = data?.sort ?? 'title'

    const conditions: SQL[] = []
    if (q) {
      const pattern = `%${q}%`
      conditions.push(
        or(
          like(schema.books.title, pattern),
          like(schema.books.author, pattern),
        )!,
      )
    }
    if (genre) conditions.push(eq(schema.books.genre, genre))

    const orderBy =
      sort === 'author'   ? asc(schema.books.author) :
      sort === 'year_asc' ? asc(schema.books.year)   :
      sort === 'year_desc'? desc(schema.books.year)  :
                            asc(schema.books.title)

    const books = db
      .select()
      .from(schema.books)
      .where(conditions.length ? (conditions.length === 1 ? conditions[0] : and(...conditions)) : undefined)
      .orderBy(orderBy)
      .all()

    const genres = db
      .selectDistinct({ genre: schema.books.genre })
      .from(schema.books)
      .orderBy(asc(schema.books.genre))
      .all()
      .map((r) => r.genre)

    return { books, genres }
  })

export const getBook = createServerFn({ method: 'GET' })
  .inputValidator((data: number) => data)
  .handler(async ({ data: id }) => {
    const book = db.select().from(schema.books).where(eq(schema.books.id, id)).get()
    if (!book) throw notFound()
    return book
  })

export const createBook = createServerFn({ method: 'POST' })
  .inputValidator((data: { title: string; author: string; year: number; genre: string; description: string; coverUrl?: string | null; pages?: number | null; status?: 'to-read' | 'reading' | 'read' }) => data)
  .handler(async ({ data }) => {
    return db.insert(schema.books).values(data).returning().get()
  })

export const updateBook = createServerFn({ method: 'POST' })
  .inputValidator((data: { id: number; title: string; author: string; year: number; genre: string; description: string; coverUrl?: string | null; pages?: number | null; status?: 'to-read' | 'reading' | 'read' }) => data)
  .handler(async ({ data: { id, ...fields } }) => {
    const book = db.update(schema.books).set(fields).where(eq(schema.books.id, id)).returning().get()
    if (!book) throw notFound()
    return book
  })

export const updateBookStatus = createServerFn({ method: 'POST' })
  .inputValidator((data: { id: number; status: 'to-read' | 'reading' | 'read' }) => data)
  .handler(async ({ data: { id, status } }) => {
    const book = db.update(schema.books).set({ status }).where(eq(schema.books.id, id)).returning().get()
    if (!book) throw notFound()
    return book
  })

export const deleteBook = createServerFn({ method: 'POST' })
  .inputValidator((data: number) => data)
  .handler(async ({ data: id }) => {
    db.delete(schema.books).where(eq(schema.books.id, id)).run()
  })
