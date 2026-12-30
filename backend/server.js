"use strict";

const http = require("http");
const db = require("./db");

const PORT = Number(process.env.PORT) || 5001;
const CORS_ORIGIN = process.env.CORS_ORIGIN || "*";
const MAX_BODY_BYTES = 100 * 1024;

// ---- Small helpers ---------------------------------------------------------
class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const sendJson = (res, status, payload) => {
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(JSON.stringify(payload));
};

const readJson = (req) =>
  new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(new HttpError(413, "Request body too large"));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => {
      const raw = Buffer.concat(chunks).toString("utf8").trim();
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new HttpError(400, "Invalid JSON"));
      }
    });
    req.on("error", reject);
  });

/** Required positive integer (ids). */
const intField = (value, name) => {
  const n = Number(value);
  if (!Number.isInteger(n) || n <= 0) {
    throw new HttpError(400, `${name} must be a positive integer`);
  }
  return n;
};

/** Trimmed string with a length cap; throws when required and empty. */
const textField = (value, name, { max = 500, required = false } = {}) => {
  const s = typeof value === "string" ? value.trim() : "";
  if (required && !s) throw new HttpError(400, `${name} is required`);
  if (s.length > max)
    throw new HttpError(400, `${name} is too long (max ${max})`);
  return s;
};

const clientIdFrom = (value) =>
  textField(value, "client_id", { max: 100, required: true });

const escapeLike = (s) => s.replace(/[\\%_]/g, "\\$&");

// ---- Router ----------------------------------------------------------------
const routes = [];

function route(method, pattern, handler) {
  const keys = [];
  const regex = new RegExp(
    "^" +
      pattern.replace(/:(\w+)/g, (_, key) => {
        keys.push(key);
        return "([^/]+)";
      }) +
      "/?$",
  );
  routes.push({ method, regex, keys, handler });
}

// ---- Artworks & artists ----------------------------------------------------
const ARTWORK_SELECT = `
  SELECT artworks.*,
         artists.name AS artist_name,
         COALESCE(AVG(reviews.rating), 0) AS avg_rating,
         COUNT(reviews.id) AS review_count
  FROM artworks
  JOIN artists ON artworks.artist_id = artists.id
  LEFT JOIN reviews ON reviews.artwork_id = artworks.id`;

const SORTS = {
  price_asc: "artworks.price ASC, artworks.id DESC",
  price_desc: "artworks.price DESC, artworks.id DESC",
  title_asc: "artworks.title COLLATE NOCASE ASC",
  title_desc: "artworks.title COLLATE NOCASE DESC",
  newest: "artworks.created_at DESC, artworks.id DESC",
  rating: "avg_rating DESC, review_count DESC, artworks.id DESC",
};

route("GET", "/api/health", () => ({ ok: true }));

route("GET", "/api/artworks", async ({ query }) => {
  const where = [];
  const params = [];

  const search = (query.get("search") || "").trim();
  if (search) {
    where.push(
      "(artworks.title LIKE ? ESCAPE '\\' OR artists.name LIKE ? ESCAPE '\\')",
    );
    const like = `%${escapeLike(search)}%`;
    params.push(like, like);
  }
  for (const field of ["type", "status"]) {
    const value = (query.get(field) || "").trim();
    if (value) {
      where.push(`artworks.${field} = ?`);
      params.push(value);
    }
  }
  if (query.get("artist_id")) {
    where.push("artworks.artist_id = ?");
    params.push(intField(query.get("artist_id"), "artist_id"));
  }

  let sql = ARTWORK_SELECT;
  if (where.length) sql += ` WHERE ${where.join(" AND ")}`;
  sql += ` GROUP BY artworks.id ORDER BY ${SORTS[query.get("sort")] || "artworks.id DESC"}`;

  if (query.get("limit")) {
    const limit = Math.min(intField(query.get("limit"), "limit"), 100);
    sql += " LIMIT ?";
    params.push(limit);
  }
  return db.all(sql, params);
});

route("GET", "/api/artworks/:id", async ({ params }) => {
  const id = intField(params.id, "id");
  const row = await db.get(
    `${ARTWORK_SELECT} WHERE artworks.id = ? GROUP BY artworks.id`,
    [id],
  );
  if (!row) throw new HttpError(404, "Artwork not found");
  return row;
});

route("GET", "/api/artists", () => db.all("SELECT * FROM artists ORDER BY id"));

route("GET", "/api/artists/:id", async ({ params }) => {
  const row = await db.get("SELECT * FROM artists WHERE id = ?", [
    intField(params.id, "id"),
  ]);
  if (!row) throw new HttpError(404, "Artist not found");
  return row;
});

// ---- Cart (anonymous, scoped by client_id) ---------------------------------
route("GET", "/api/cart", ({ query }) =>
  db.all(
    `SELECT cart.id AS cart_id, cart.artwork_id, cart.title, cart.price,
            cart.date_added, artworks.image, artists.name AS artist_name
     FROM cart
     JOIN artworks ON cart.artwork_id = artworks.id
     JOIN artists ON artworks.artist_id = artists.id
     WHERE cart.client_id = ?
     ORDER BY cart.id DESC`,
    [clientIdFrom(query.get("client_id"))],
  ),
);

route("POST", "/api/cart", async ({ body }) => {
  const clientId = clientIdFrom(body.client_id);
  const artworkId = intField(body.artwork_id, "artwork_id");

  const artwork = await db.get(
    "SELECT title, price FROM artworks WHERE id = ?",
    [artworkId],
  );
  if (!artwork) throw new HttpError(404, "Artwork not found");

  const existing = await db.get(
    "SELECT id FROM cart WHERE client_id = ? AND artwork_id = ?",
    [clientId, artworkId],
  );
  if (existing) return { success: true, id: existing.id, duplicate: true };

  const { lastID } = await db.run(
    "INSERT INTO cart (client_id, artwork_id, title, price, date_added) VALUES (?, ?, ?, ?, ?)",
    [
      clientId,
      artworkId,
      artwork.title,
      artwork.price,
      new Date().toISOString(),
    ],
  );
  return { status: 201, body: { success: true, id: lastID } };
});

route("DELETE", "/api/cart/:id", async ({ params, query }) => {
  const { changes } = await db.run(
    "DELETE FROM cart WHERE id = ? AND client_id = ?",
    [intField(params.id, "id"), clientIdFrom(query.get("client_id"))],
  );
  return { success: true, changes };
});

route("DELETE", "/api/cart", async ({ query }) => {
  const { changes } = await db.run("DELETE FROM cart WHERE client_id = ?", [
    clientIdFrom(query.get("client_id")),
  ]);
  return { success: true, changes };
});

// ---- Favorites -------------------------------------------------------------
route("GET", "/api/favorites", ({ query }) =>
  db.all(
    `SELECT favorites.id AS favorite_id, favorites.artwork_id, favorites.date_added,
            artworks.title, artworks.type, artworks.location, artworks.status,
            artworks.year, artworks.description, artworks.image, artworks.price,
            artworks.artist_id, artists.name AS artist_name,
            COALESCE(AVG(reviews.rating), 0) AS avg_rating,
            COUNT(reviews.id) AS review_count
     FROM favorites
     JOIN artworks ON favorites.artwork_id = artworks.id
     JOIN artists ON artworks.artist_id = artists.id
     LEFT JOIN reviews ON reviews.artwork_id = artworks.id
     WHERE favorites.client_id = ?
     GROUP BY favorites.id
     ORDER BY favorites.id DESC`,
    [clientIdFrom(query.get("client_id"))],
  ),
);

route("POST", "/api/favorites", async ({ body }) => {
  const clientId = clientIdFrom(body.client_id);
  const artworkId = intField(body.artwork_id, "artwork_id");
  if (!(await db.get("SELECT id FROM artworks WHERE id = ?", [artworkId]))) {
    throw new HttpError(404, "Artwork not found");
  }
  await db.run(
    "INSERT OR IGNORE INTO favorites (client_id, artwork_id, date_added) VALUES (?, ?, ?)",
    [clientId, artworkId, new Date().toISOString()],
  );
  return { success: true };
});

route("DELETE", "/api/favorites", async ({ body }) => {
  const { changes } = await db.run(
    "DELETE FROM favorites WHERE client_id = ? AND artwork_id = ?",
    [clientIdFrom(body.client_id), intField(body.artwork_id, "artwork_id")],
  );
  return { success: true, changes };
});

// ---- Reviews ---------------------------------------------------------------
route("GET", "/api/reviews", ({ query }) =>
  db.all(
    "SELECT id, artwork_id, name, rating, review, date FROM reviews WHERE artwork_id = ? ORDER BY id DESC",
    [intField(query.get("artwork_id"), "artwork_id")],
  ),
);

route("POST", "/api/reviews", async ({ body }) => {
  const clientId = clientIdFrom(body.client_id);
  const artworkId = intField(body.artwork_id, "artwork_id");
  const rating = Number(body.rating);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    throw new HttpError(400, "rating must be an integer from 1 to 5");
  }
  const name = textField(body.name, "name", { max: 60 });
  const review = textField(body.review, "review", { max: 1000 });

  if (!(await db.get("SELECT id FROM artworks WHERE id = ?", [artworkId]))) {
    throw new HttpError(404, "Artwork not found");
  }
  // One review per visitor per artwork: posting again edits the earlier one.
  await db.run(
    `INSERT INTO reviews (artwork_id, client_id, name, rating, review, date)
     VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT (client_id, artwork_id)
     DO UPDATE SET name = excluded.name, rating = excluded.rating,
                   review = excluded.review, date = excluded.date`,
    [artworkId, clientId, name, rating, review, new Date().toISOString()],
  );
  return { status: 201, body: { success: true } };
});

// ---- Comments (only the author can edit or delete) -------------------------
route("GET", "/api/comments", ({ query }) =>
  db.all(
    `SELECT id, name, comment, date,
            (client_id IS NOT NULL AND client_id = ?) AS is_owner
     FROM comments ORDER BY id DESC`,
    [query.get("client_id") || ""],
  ),
);

route("POST", "/api/comments", async ({ body }) => {
  const { lastID } = await db.run(
    "INSERT INTO comments (client_id, name, comment, date) VALUES (?, ?, ?, ?)",
    [
      clientIdFrom(body.client_id),
      textField(body.name, "name", { max: 60, required: true }),
      textField(body.comment, "comment", { max: 1000, required: true }),
      new Date().toISOString(),
    ],
  );
  return { status: 201, body: { success: true, id: lastID } };
});

route("PUT", "/api/comments/:id", async ({ params, body }) => {
  const { changes } = await db.run(
    "UPDATE comments SET comment = ? WHERE id = ? AND client_id = ?",
    [
      textField(body.comment, "comment", { max: 1000, required: true }),
      intField(params.id, "id"),
      clientIdFrom(body.client_id),
    ],
  );
  if (!changes) throw new HttpError(404, "Comment not found or not yours");
  return { success: true };
});

route("DELETE", "/api/comments/:id", async ({ params, query }) => {
  const { changes } = await db.run(
    "DELETE FROM comments WHERE id = ? AND client_id = ?",
    [intField(params.id, "id"), clientIdFrom(query.get("client_id"))],
  );
  if (!changes) throw new HttpError(404, "Comment not found or not yours");
  return { success: true };
});

// ---- Contact form ----------------------------------------------------------
route("POST", "/api/contact", async ({ body }) => {
  const email = textField(body.email, "email", { max: 120, required: true });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new HttpError(400, "email is not valid");
  }
  const satisfaction = Math.min(
    100,
    Math.max(0, Number(body.satisfaction) || 0),
  );
  const reasons = Object.entries(body.reasons || {})
    .filter(([, checked]) => checked === true)
    .map(([reason]) => reason);

  const { lastID } = await db.run(
    `INSERT INTO contact
       (firstName, lastName, gender, phone, email, comment, reasons, satisfaction, date)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      textField(body.firstName, "firstName", { max: 60, required: true }),
      textField(body.lastName, "lastName", { max: 60 }),
      textField(body.gender, "gender", { max: 20 }),
      textField(String(body.phone ?? ""), "phone", { max: 30 }),
      email,
      textField(body.comment, "comment", { max: 2000, required: true }),
      JSON.stringify(reasons),
      satisfaction,
      new Date().toISOString(),
    ],
  );
  return { status: 201, body: { success: true, id: lastID } };
});

// ---- HTTP server -----------------------------------------------------------
const server = http.createServer(async (req, res) => {
  res.setHeader("Access-Control-Allow-Origin", CORS_ORIGIN);
  res.setHeader(
    "Access-Control-Allow-Methods",
    "GET, POST, PUT, DELETE, OPTIONS",
  );
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    res.writeHead(204);
    return res.end();
  }

  try {
    const url = new URL(req.url, "http://localhost");
    let matched = null;
    let pathMatched = false;

    for (const r of routes) {
      const m = r.regex.exec(url.pathname);
      if (!m) continue;
      pathMatched = true;
      if (r.method !== req.method) continue;
      matched = { r, m };
      break;
    }

    if (!matched) {
      throw new HttpError(
        pathMatched ? 405 : 404,
        pathMatched ? "Method not allowed" : "Route not found",
      );
    }

    const params = {};
    matched.r.keys.forEach((key, i) => {
      params[key] = decodeURIComponent(matched.m[i + 1]);
    });
    const hasBody =
      req.method === "POST" || req.method === "PUT" || req.method === "DELETE";
    const body = hasBody ? await readJson(req) : {};

    const result = await matched.r.handler({
      params,
      query: url.searchParams,
      body,
    });

    // Handlers may return { status, body } to override the default 200.
    if (result && result.status && result.body !== undefined) {
      return sendJson(res, result.status, result.body);
    }
    return sendJson(res, 200, result);
  } catch (err) {
    if (err instanceof HttpError) {
      return sendJson(res, err.status, { error: err.message });
    }
    console.error(`${req.method} ${req.url} failed:`, err);
    return sendJson(res, 500, { error: "Internal server error" });
  }
});

db.init()
  .then(() => {
    server.listen(PORT, () =>
      console.log(
        `ArtHub API running at http://localhost:${PORT} (db: ${db.DB_PATH})`,
      ),
    );
  })
  .catch((err) => {
    console.error("Database initialisation failed:", err);
    process.exit(1);
  });
