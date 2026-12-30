"use strict";

const path = require("path");
const sqlite3 = require("sqlite3").verbose();
const seed = require("./data/seed.json");

const DB_PATH = process.env.DB_PATH || path.join(__dirname, "art.db");

const db = new sqlite3.Database(DB_PATH);

// ---- Promise helpers -------------------------------------------------------
const get = (sql, params = []) =>
  new Promise((resolve, reject) =>
    db.get(sql, params, (err, row) => (err ? reject(err) : resolve(row))),
  );

const all = (sql, params = []) =>
  new Promise((resolve, reject) =>
    db.all(sql, params, (err, rows) => (err ? reject(err) : resolve(rows))),
  );

const run = (sql, params = []) =>
  new Promise((resolve, reject) =>
    db.run(sql, params, function onRun(err) {
      if (err) return reject(err);
      resolve({ lastID: this.lastID, changes: this.changes });
    }),
  );

// ---- Schema ----------------------------------------------------------------
const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS artists (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    name        TEXT NOT NULL,
    location    TEXT,
    bio         TEXT,
    profile_img TEXT
  )`,
  `CREATE TABLE IF NOT EXISTS artworks (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    artist_id   INTEGER NOT NULL REFERENCES artists(id),
    title       TEXT NOT NULL,
    type        TEXT,
    location    TEXT,
    status      TEXT DEFAULT 'Available',
    year        TEXT,
    description TEXT,
    image       TEXT,
    price       REAL NOT NULL DEFAULT 0,
    created_at  TEXT
  )`,
  `CREATE TABLE IF NOT EXISTS cart (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    client_id  TEXT,
    artwork_id INTEGER NOT NULL REFERENCES artworks(id),
    title      TEXT,
    price      REAL,
    date_added TEXT
  )`,
  `CREATE TABLE IF NOT EXISTS favorites (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    client_id  TEXT NOT NULL,
    artwork_id INTEGER NOT NULL REFERENCES artworks(id),
    date_added TEXT,
    UNIQUE (client_id, artwork_id)
  )`,
  `CREATE TABLE IF NOT EXISTS reviews (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    artwork_id INTEGER NOT NULL REFERENCES artworks(id),
    client_id  TEXT NOT NULL,
    name       TEXT,
    rating     INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
    review     TEXT,
    date       TEXT
  )`,
  `CREATE TABLE IF NOT EXISTS comments (
    id        INTEGER PRIMARY KEY AUTOINCREMENT,
    client_id TEXT,
    name      TEXT NOT NULL,
    comment   TEXT NOT NULL,
    date      TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS contact (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    firstName    TEXT,
    lastName     TEXT,
    gender       TEXT,
    phone        TEXT,
    email        TEXT,
    comment      TEXT,
    reasons      TEXT,
    satisfaction INTEGER,
    date         TEXT
  )`,
];

// Columns added after the first version of the project. Older art.db files are
// upgraded in place so nobody has to delete their database.
const COLUMN_MIGRATIONS = [
  ["artworks", "description", "TEXT"],
  ["artworks", "year", "TEXT"],
  ["artworks", "created_at", "TEXT"],
  ["cart", "client_id", "TEXT"],
  ["comments", "client_id", "TEXT"],
  ["contact", "gender", "TEXT"],
  ["contact", "phone", "TEXT"],
];

const INDEXES = [
  "CREATE INDEX IF NOT EXISTS idx_artworks_artist ON artworks(artist_id)",
  "CREATE INDEX IF NOT EXISTS idx_cart_client ON cart(client_id)",
  "CREATE UNIQUE INDEX IF NOT EXISTS idx_cart_client_artwork ON cart(client_id, artwork_id)",
  "CREATE INDEX IF NOT EXISTS idx_favorites_client ON favorites(client_id)",
  "CREATE INDEX IF NOT EXISTS idx_reviews_artwork ON reviews(artwork_id)",
  // One review per visitor per artwork (a second submission updates the first).
  "CREATE UNIQUE INDEX IF NOT EXISTS idx_reviews_unique_client_artwork ON reviews(client_id, artwork_id)",
];

async function addMissingColumns() {
  for (const [table, column, type] of COLUMN_MIGRATIONS) {
    const cols = await all(`PRAGMA table_info(${table})`);
    if (!cols.some((c) => c.name === column)) {
      await run(`ALTER TABLE ${table} ADD COLUMN ${column} ${type}`);
    }
  }
}

// Early versions declared artworks.price as TEXT and stored values such as
// "4500 Birr", which broke price sorting and rendered as "NaN" in the UI.
// SQLite can't change a column type in place, so the table is rebuilt once.
async function migratePriceColumnToReal() {
  const cols = await all("PRAGMA table_info(artworks)");
  const price = cols.find((c) => c.name === "price");
  if (!price || price.type.toUpperCase() === "REAL") return;

  await run("PRAGMA foreign_keys = OFF");
  await run("BEGIN");
  try {
    // Create-copy-drop-rename (not rename-first) so foreign keys in cart,
    // favorites and reviews keep pointing at "artworks".
    await run(
      SCHEMA[1].replace(
        "CREATE TABLE IF NOT EXISTS artworks",
        "CREATE TABLE artworks_new",
      ),
    );
    await run(
      `INSERT INTO artworks_new
         (id, artist_id, title, type, location, status, year, description, image, price, created_at)
       SELECT id, artist_id, title, type, location, status, year, description,
              image, CAST(price AS REAL), created_at
       FROM artworks`,
    );
    await run("DROP TABLE artworks");
    await run("ALTER TABLE artworks_new RENAME TO artworks");
    await run("COMMIT");
  } catch (err) {
    await run("ROLLBACK");
    throw err;
  } finally {
    await run("PRAGMA foreign_keys = ON");
  }
  console.log("Migrated artworks.price from TEXT to REAL.");
}

async function normaliseCartPrices() {
  await run(
    "UPDATE cart SET price = CAST(price AS REAL) WHERE typeof(price) = 'text'",
  );
}

// Older databases have no year/description/created_at for the sample artworks.
async function backfillSampleDetails() {
  for (const w of seed.artworks) {
    const createdAt = new Date(Date.UTC(Number(w.year), 0, w.id)).toISOString();
    await run(
      `UPDATE artworks
       SET year = COALESCE(year, ?),
           description = COALESCE(description, ?),
           created_at = COALESCE(created_at, ?)
       WHERE id = ? AND title = ?`,
      [w.year, w.description, createdAt, w.id, w.title],
    );
  }
}

async function seedIfEmpty() {
  const { n } = await get("SELECT COUNT(*) AS n FROM artists");
  if (n > 0) return;

  for (const a of seed.artists) {
    await run(
      "INSERT INTO artists (id, name, location, bio, profile_img) VALUES (?, ?, ?, ?, ?)",
      [a.id, a.name, a.location, a.bio, a.profile_img],
    );
  }
  for (const w of seed.artworks) {
    const createdAt = new Date(Date.UTC(Number(w.year), 0, w.id)).toISOString();
    await run(
      `INSERT INTO artworks
         (id, artist_id, title, type, location, status, year, description, image, price, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        w.id,
        w.artist_id,
        w.title,
        w.type,
        w.location,
        w.status,
        w.year,
        w.description,
        w.image,
        w.price,
        createdAt,
      ],
    );
  }
  console.log(
    `Seeded ${seed.artists.length} artists and ${seed.artworks.length} artworks.`,
  );
}

async function init() {
  await run("PRAGMA foreign_keys = ON");
  for (const sql of SCHEMA) await run(sql);
  await addMissingColumns();
  await migratePriceColumnToReal();
  await normaliseCartPrices();
  await backfillSampleDetails();
  for (const sql of INDEXES) {
    try {
      await run(sql);
    } catch (err) {
      // A legacy database with duplicate rows can't get a unique index.
      console.warn(`Skipped index (${err.message}): ${sql}`);
    }
  }
  await seedIfEmpty();
}

module.exports = { db, get, all, run, init, DB_PATH };
