import { int, sqliteTable, text } from 'drizzle-orm/sqlite-core'

export const books = sqliteTable('books', {
  id: int('id').primaryKey({ autoIncrement: true }),
  title: text('title').notNull(),
  author: text('author').notNull(),
  year: int('year').notNull(),
  genre: text('genre').notNull(),
  description: text('description').notNull(),
  coverUrl: text('cover_url'),
  pages: int('pages'),
  status: text('status', { enum: ['to-read', 'reading', 'read'] }).notNull().default('to-read'),
})

export type Book = typeof books.$inferSelect
export type NewBook = typeof books.$inferInsert
