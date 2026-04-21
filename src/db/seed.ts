import { db, schema } from './index.ts'
import booksData from '../data/books.json' with { type: 'json' }

await db.delete(schema.books)
await db.insert(schema.books).values(
  booksData.map(({ title, author, year, genre, description, coverUrl, pages, status }) => ({
    title, author, year, genre, description,
    coverUrl: coverUrl ?? null,
    pages: pages ?? null,
    status: (status as 'to-read' | 'reading' | 'read') ?? 'to-read',
  }))
)
console.log(`Seeded ${booksData.length} books.`)
