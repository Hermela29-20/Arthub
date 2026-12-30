// Thin API client. Every function throws an `ApiError` on failure, so callers
// decide how to present problems (inline message, toast, retry button...).
//
// In development, Vite proxies `/api` to the backend (see vite.config.js).
// For a deployed build, set VITE_API_URL to the full API origin + "/api".
const API_URL = (import.meta.env.VITE_API_URL || "/api").replace(/\/$/, "");

const CLIENT_ID_KEY = "arthub_client_id";

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

const randomId = () =>
  `client_${Math.random().toString(16).slice(2)}_${Date.now().toString(16)}`;

let memoryClientId = null;

/**
 * Anonymous, per-browser identity used to scope the cart, favourites, reviews
 * and comment ownership. There are no accounts in this demo.
 */
export const getClientId = () => {
  try {
    let id = localStorage.getItem(CLIENT_ID_KEY);
    if (!id) {
      id = randomId();
      localStorage.setItem(CLIENT_ID_KEY, id);
    }
    return id;
  } catch {
    // localStorage can be blocked (private mode, strict settings).
    memoryClientId ??= randomId();
    return memoryClientId;
  }
};

async function request(path, { method = "GET", query, body, signal } = {}) {
  const params = new URLSearchParams();
  Object.entries(query || {}).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      params.set(key, String(value));
    }
  });
  const qs = params.toString();

  let res;
  try {
    res = await fetch(`${API_URL}${path}${qs ? `?${qs}` : ""}`, {
      method,
      signal,
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch (err) {
    if (err.name === "AbortError") throw err;
    throw new ApiError("Can't reach the server. Is the API running?", 0);
  }

  let data = null;
  try {
    data = await res.json();
  } catch {
    // empty or non-JSON body
  }
  if (!res.ok) {
    throw new ApiError(
      data?.error || `Request failed (${res.status})`,
      res.status,
    );
  }
  return data;
}

// ---------- Artworks & artists ----------
export const getArtworks = (query, signal) =>
  request("/artworks", { query, signal });
export const getArtwork = (id, signal) =>
  request(`/artworks/${id}`, { signal });
export const getArtists = (signal) => request("/artists", { signal });
export const getArtist = (id, signal) => request(`/artists/${id}`, { signal });

// ---------- Cart ----------
export const getCart = (signal) =>
  request("/cart", { query: { client_id: getClientId() }, signal });
export const addToCartApi = (artwork_id) =>
  request("/cart", {
    method: "POST",
    body: { client_id: getClientId(), artwork_id },
  });
export const removeCartItemApi = (cartItemId) =>
  request(`/cart/${cartItemId}`, {
    method: "DELETE",
    query: { client_id: getClientId() },
  });
export const clearCartApi = () =>
  request("/cart", { method: "DELETE", query: { client_id: getClientId() } });

// ---------- Favourites ----------
export const getFavorites = (signal) =>
  request("/favorites", { query: { client_id: getClientId() }, signal });
export const addFavoriteApi = (artwork_id) =>
  request("/favorites", {
    method: "POST",
    body: { client_id: getClientId(), artwork_id },
  });
export const removeFavoriteApi = (artwork_id) =>
  request("/favorites", {
    method: "DELETE",
    body: { client_id: getClientId(), artwork_id },
  });

// ---------- Reviews ----------
export const getReviews = (artwork_id, signal) =>
  request("/reviews", { query: { artwork_id }, signal });
export const postReview = ({ artwork_id, name, rating, review }) =>
  request("/reviews", {
    method: "POST",
    body: { client_id: getClientId(), artwork_id, name, rating, review },
  });

// ---------- Comments ----------
export const getComments = (signal) =>
  request("/comments", { query: { client_id: getClientId() }, signal });
export const postComment = ({ name, comment }) =>
  request("/comments", {
    method: "POST",
    body: { client_id: getClientId(), name, comment },
  });
export const updateComment = (id, comment) =>
  request(`/comments/${id}`, {
    method: "PUT",
    body: { client_id: getClientId(), comment },
  });
export const deleteComment = (id) =>
  request(`/comments/${id}`, {
    method: "DELETE",
    query: { client_id: getClientId() },
  });

// ---------- Contact ----------
export const submitContact = (data) =>
  request("/contact", { method: "POST", body: data });
