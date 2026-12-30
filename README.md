# ArtHub

A full-stack art marketplace. Browse artworks, filter and sort them, save favorites, build a cart, leave ratings and reviews, and meet the artists behind the work.

Built with **React 19 + Vite** on the front end and a dependency-light **Node.js + SQLite** REST API on the back end (no Express, just the built-in `http` module).

<!-- Add a screenshot or GIF here, e.g. ![ArtHub marketplace](docs/marketplace.png) -->

## Features

- **Marketplace** with debounced search, filtering by medium and availability, and six sort orders. All of it runs server-side as SQL queries.
- **Artwork pages** with details, artist bio, average rating, and reviews. One review per visitor; posting again updates yours.
- **Favorites and cart** scoped to the browser through an anonymous client ID (no sign-up needed). Items can't be added twice.
- **Artists** directory with search and per-artist galleries.
- **Comments** on the home page. Only the author's browser can edit or delete a comment, and this is enforced by the API.
- **Contact form** with server-side validation.
- **Accessible, responsive UI**: keyboard-friendly navigation, skip link, labelled controls, reduced-motion support, mobile menu, toast notifications and proper loading, empty and error states.

## Tech stack

| Layer    | Tools                                                           |
| -------- | --------------------------------------------------------------- |
| Frontend | React 19, React Router 7, Vite 7, plain CSS, ESLint             |
| Backend  | Node.js (built-in `http`), SQLite via `sqlite3`                 |
| Data     | Seeded automatically on first start; schema migrates old databases |

## Getting started

**Requirements:** Node.js 18 or newer.

```bash
# 1. install everything
npm run setup

# 2. start the API (http://localhost:5001), in one terminal
npm run dev:api

# 3. start the web app (http://localhost:5173), in another terminal
npm run dev:web
```

The database (`backend/art.db`) is created and seeded with sample artists and artworks the first time the API starts. Delete the file to reset it.

During development Vite proxies `/api` to the API, so there is no CORS setup and no hard-coded host. For a production build:

```bash
npm run build                      # outputs frontend/dist
```

If the API is hosted on a different origin, build with `VITE_API_URL=https://your-api.example.com/api` and start the API with `CORS_ORIGIN=https://your-site.example.com`.

### Environment variables

| Variable       | Where    | Default                  | Purpose                              |
| -------------- | -------- | ------------------------ | ------------------------------------ |
| `PORT`         | backend  | `5001`                   | API port                             |
| `DB_PATH`      | backend  | `backend/art.db`         | SQLite file location                 |
| `CORS_ORIGIN`  | backend  | `*`                      | Allowed origin for browser requests  |
| `VITE_API_URL` | frontend | `/api` (dev proxy)       | API base URL for deployed builds     |

## API

All routes are under `/api` and return JSON. Errors look like `{ "error": "message" }`.

| Method | Route                       | Description                                                                 |
| ------ | --------------------------- | --------------------------------------------------------------------------- |
| GET    | `/artworks`                 | List artworks. Query: `search`, `type`, `status`, `artist_id`, `sort`, `limit` |
| GET    | `/artworks/:id`             | One artwork with average rating and review count                            |
| GET    | `/artists`, `/artists/:id`  | Artists                                                                     |
| GET    | `/cart?client_id=`          | Cart for a visitor                                                          |
| POST   | `/cart`                     | Add `{ client_id, artwork_id }` (idempotent)                                |
| DELETE | `/cart/:id?client_id=`      | Remove one item                                                             |
| DELETE | `/cart?client_id=`          | Clear the cart                                                              |
| GET    | `/favorites?client_id=`     | Favorites with artwork details                                              |
| POST / DELETE | `/favorites`         | Add or remove `{ client_id, artwork_id }`                                   |
| GET    | `/reviews?artwork_id=`      | Reviews for an artwork                                                      |
| POST   | `/reviews`                  | Create or update a visitor's review (`rating` 1 to 5)                       |
| GET / POST | `/comments`             | List (adds `is_owner`) or create comments                                   |
| PUT / DELETE | `/comments/:id`       | Edit or delete, only by the comment's author                                |
| POST   | `/contact`                  | Submit the contact form (validated)                                         |

`sort` accepts `newest`, `rating`, `price_asc`, `price_desc`, `title_asc` and `title_desc`.

## Project structure

```
backend/
  server.js          router, validation, and all route handlers
  db.js              connection, schema, migrations, seeding
  data/seed.json     sample artists and artworks
frontend/src/
  api.js             API client (one place for every request)
  hooks/             useAsync, useDebounce, useFavorites, ...
  context/           cart and toast providers
  Components/        ArtCard, Navbar, Footer, Feedback, Comments, ...
  Pages/             one component per route
  utils/format.js    price, rating and date formatting
```

## Design notes

- **Race-free data loading.** `useAsync` aborts stale requests, so a slow response to an old search can't overwrite a newer one.
- **Safe SQL.** Every query is parameterised, `LIKE` wildcards in user input are escaped, sort options are whitelisted, and request bodies are size-limited.
- **Self-healing database.** On start the API adds missing columns, converts older text prices (`"4500 Birr"`) to numbers, and backfills sample details, so an old `art.db` keeps working.
- **No accounts, by design.** Identity is a random ID stored in `localStorage`. That's fine for a demo, but it is not authentication, so a real deployment would need proper auth.
- **Checkout is a stub.** The button explains that no payment is processed.

## Sample content

Artwork images are placeholders. Before publishing the site, replace them with images you own or have a licence for, and update `backend/data/seed.json` and `frontend/public/images/` accordingly.
