import Database from 'better-sqlite3'
import { drizzle } from 'drizzle-orm/better-sqlite3'
import { eq } from 'drizzle-orm'
import * as schema from './schema.ts'

const sqlite = new Database('sqlite.db')
const db = drizzle(sqlite, { schema })

const WIKI_API = 'https://en.wikipedia.org/w/api.php'
const SKIP = ['OOjs', 'Edit-clear', 'Symbol_', 'Wikiquote', 'Commons-logo', 'Wiki-', 'Question_', 'Nuvola', 'Portal-']

async function wikiGet(params: Record<string, string>) {
  const url = new URL(WIKI_API)
  Object.entries({ ...params, format: 'json', origin: '*' }).forEach(([k, v]) => url.searchParams.set(k, v))
  const res = await fetch(url.toString(), { headers: { 'User-Agent': 'BookCatalog/1.0' } })
  return res.json() as Promise<any>
}

async function findCoverUrl(title: string, author: string): Promise<string | null> {
  // 1. Search for the Wikipedia page
  const search = await wikiGet({ action: 'query', list: 'search', srsearch: `${title} ${author} novel`, srlimit: '3' })
  const hits: any[] = search?.query?.search ?? []
  if (!hits.length) return null

  // Try each search result until we find a cover
  for (const hit of hits) {
    const pageTitle = hit.title

    // 2. Get images listed on that page
    const imgData = await wikiGet({ action: 'query', titles: pageTitle, prop: 'images', imlimit: '20' })
    const pages = Object.values(imgData?.query?.pages ?? {}) as any[]
    const images: string[] = pages[0]?.images?.map((i: any) => i.title as string) ?? []

    // 3. Filter to plausible covers
    const candidates = images.filter((f) => {
      if (f.endsWith('.svg')) return false
      if (SKIP.some((s) => f.includes(s))) return false
      return true
    })

    if (!candidates.length) continue

    // Prefer filenames that mention the title or "cover/edition"
    const titleWords = title.toLowerCase().split(/\s+/).filter((w) => w.length > 3)
    const preferred = candidates.find((f) => {
      const fl = f.toLowerCase()
      return fl.includes('cover') || fl.includes('edition') || titleWords.some((w) => fl.includes(w))
    }) ?? candidates[0]

    // 4. Resolve File: → direct URL
    const info = await wikiGet({ action: 'query', titles: preferred, prop: 'imageinfo', iiprop: 'url' })
    const infoPages = Object.values(info?.query?.pages ?? {}) as any[]
    const url = infoPages[0]?.imageinfo?.[0]?.url as string | undefined
    if (url) return url
  }

  return null
}

const books = db.select().from(schema.books).all()
console.log(`Fetching covers for ${books.length} books...\n`)

for (const book of books) {
  const url = await findCoverUrl(book.title, book.author)
  if (url) {
    db.update(schema.books).set({ coverUrl: url }).where(eq(schema.books.id, book.id)).run()
    console.log(`✓ ${book.title}`)
    console.log(`  ${url}`)
  } else {
    console.log(`✗ ${book.title} — not found`)
  }
}

console.log('\nDone.')
