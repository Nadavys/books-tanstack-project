# Stacks — A Reading Archive

![Stacks catalog](public/demo/home-page.png)

A dark-themed personal book catalog built with TanStack Start, React 19, and SQLite. Demonstrates SSR, server functions, file-based routing, and a Drizzle ORM data layer.

## Stack

| Layer | Technology |
|-------|-----------|
| Framework | [TanStack Start](https://tanstack.com/start) + [TanStack Router](https://tanstack.com/router) |
| UI | React 19, Tailwind CSS 4 |
| Database | SQLite via [better-sqlite3](https://github.com/WiseLibs/better-sqlite3) + [Drizzle ORM](https://orm.drizzle.team) |
| Icons | [Lucide React](https://lucide.dev) |
| Build | Vite 8 |
| Tests | Vitest |

## Features

- **SSR catalog** — books loaded server-side via `createServerFn`, URL-driven search, genre filter, and sort
- **Masonry grid** — CSS columns layout with 3D cover tilt on hover
- **Detail drawer** — right-side slide-in panel with live status toggle (persisted to DB)
- **Add / Edit / Delete** — full CRUD with inline modal and form routes
- **Typographic covers** — genre-coloured fallback when no cover image is available
- **Status tracking** — per-book `to-read / reading / read` state

## Requirements

Node.js **22.12+** (Vite 8 constraint). If you use nvm:

```bash
nvm install 22
nvm use 22
```

## Setup

```bash
npm install

# Create the database and run migrations
npm run db:migrate

# Seed with 24 sample books
npm run db:seed

# Start dev server (http://localhost:3000)
npm run dev
```

## Scripts

| Script | Description |
|--------|-------------|
| `npm run dev` | Dev server on port 3000 |
| `npm run build` | Production build |
| `npm run preview` | Preview production build |
| `npm run test` | Run Vitest tests |
| `npm run db:migrate` | Apply Drizzle migrations |
| `npm run db:seed` | Seed the database from `src/data/books.json` |
| `npm run db:covers` | Fetch cover image URLs from Wikipedia (one-off) |

## How SSR works in this project

TanStack Start renders pages on the server before sending HTML to the browser. Here's how the three moving parts connect:

### 1. Server functions (`createServerFn`)

`src/functions/books.ts` defines functions that **only run on the server**. They have direct access to the SQLite database and never ship to the client bundle.

```ts
// src/functions/books.ts
export const getBooks = createServerFn({ method: 'GET' })
  .inputValidator((data: BookQuery) => data)
  .handler(async ({ data }) => {
    // runs on the server — full DB access
    return db.select().from(schema.books).where(...).all()
  })
```

### 2. Route loaders

Each route can declare a `loader` that TanStack Router calls **before rendering**, on the server for the first request and on the client for subsequent navigations. The loader calls a server function and the result is available via `Route.useLoaderData()`.

```ts
// src/routes/index.tsx
export const Route = createFileRoute('/')({
  validateSearch: (raw) => ({ q: raw.q ?? '', genre: raw.genre ?? '', sort: raw.sort ?? 'title' }),
  loaderDeps: ({ search }) => search,          // re-fetch when search params change
  loader: ({ deps }) => getBooks({ data: deps }),  // runs on server for first load
  component: BookCatalog,
})

function BookCatalog() {
  const books = Route.useLoaderData()  // already populated — no loading state on first render
  ...
}
```

### 3. URL-driven search

Search, genre filter, and sort are stored in the URL (`?q=dune&genre=Fiction&sort=year`). Because `loaderDeps` maps search params to loader inputs, changing a URL param triggers a server-side re-fetch automatically — no client-side fetch logic needed.

```
Browser navigates to /?q=dune
  → Router reads search params
  → Calls loader({ deps: { q: 'dune', genre: '', sort: 'title' } })
  → Loader calls getBooks() on the server
  → Server queries SQLite, returns filtered books
  → Component renders with real data (no spinner)
```

This means the catalog is fully crawlable and shareable — every filter state has its own URL.

---

## Project Structure

```
src/
  routes/
    index.tsx          # Catalog page (SSR, search, filter, masonry grid)
    books.$id.tsx      # Book detail page
    books.$id.edit.tsx # Edit form
    books.new.tsx      # Add book form
    __root.tsx         # Root shell
  functions/
    books.ts           # Server functions (getBooks, createBook, updateBook, deleteBook…)
  db/
    schema.ts          # Drizzle schema (books table)
    index.ts           # DB connection
    seed.ts            # Seed script
    fetch-covers.ts    # Wikipedia cover URL fetcher
  data/
    books.json         # Seed data (24 books)
  hooks/
    useDebounce.ts
  styles.css
```
