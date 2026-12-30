import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import ArtCard from "../Components/ArtCard/ArtCard";
import {
  EmptyState,
  ErrorState,
  Loading,
} from "../Components/Feedback/Feedback";
import { getArtworks } from "../api";
import { useAsync } from "../hooks/useAsync";
import { useCart } from "../hooks/useCart";
import { useDebounce } from "../hooks/useDebounce";
import { useFavorites } from "../hooks/useFavorites";
import { usePageTitle } from "../hooks/usePageTitle";
import "../Styles/Marketplace.css";

const SORT_OPTIONS = [
  { value: "", label: "Default" },
  { value: "newest", label: "Newest" },
  { value: "rating", label: "Top rated" },
  { value: "price_asc", label: "Price: low to high" },
  { value: "price_desc", label: "Price: high to low" },
  { value: "title_asc", label: "Title: A to Z" },
  { value: "title_desc", label: "Title: Z to A" },
];

const Marketplace = () => {
  usePageTitle("Marketplace");

  const { cartItems, addToCart } = useCart();
  const favorites = useFavorites();

  const [search, setSearch] = useState("");
  const [type, setType] = useState("");
  const [status, setStatus] = useState("");
  const [sort, setSort] = useState("");
  const [favoritesOnly, setFavoritesOnly] = useState(false);

  const debouncedSearch = useDebounce(search.trim(), 300);

  // Filtering and sorting happen on the server...
  const query = { search: debouncedSearch, type, status, sort };
  const {
    data: artworks,
    loading,
    error,
    reload,
  } = useAsync((signal) => getArtworks(query, signal), query);

  // ...so the filter options come from one unfiltered request and don't shrink
  // as soon as a filter is applied.
  const { data: allArtworks } = useAsync(
    (signal) => getArtworks({}, signal),
    [],
  );
  const types = useMemo(
    () =>
      [
        ...new Set((allArtworks ?? []).map((a) => a.type).filter(Boolean)),
      ].sort(),
    [allArtworks],
  );
  const statuses = useMemo(
    () =>
      [
        ...new Set((allArtworks ?? []).map((a) => a.status).filter(Boolean)),
      ].sort(),
    [allArtworks],
  );

  const cartIds = useMemo(
    () => new Set(cartItems.map((item) => item.artwork_id)),
    [cartItems],
  );

  const visible = useMemo(
    () =>
      favoritesOnly
        ? (artworks ?? []).filter((a) => favorites.ids.has(a.id))
        : (artworks ?? []),
    [artworks, favoritesOnly, favorites.ids],
  );

  const hasFilters = Boolean(search || type || status || sort || favoritesOnly);
  const clearFilters = () => {
    setSearch("");
    setType("");
    setStatus("");
    setSort("");
    setFavoritesOnly(false);
  };

  return (
    <section id="marketplace" className="marketplace-page">
      <div className="marketplace-container">
        <div className="intro">
          <h2>Marketplace</h2>
          <p>
            Browse unique artworks from talented artists around the country.
          </p>
        </div>

        <form
          className="marketplace-controls"
          role="search"
          onSubmit={(e) => e.preventDefault()}
        >
          <input
            type="search"
            placeholder="Search by title or artist..."
            aria-label="Search artworks"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="search-input"
          />

          <select
            value={type}
            onChange={(e) => setType(e.target.value)}
            className="filter-select"
            aria-label="Filter by medium"
          >
            <option value="">All mediums</option>
            {types.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>

          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="filter-select"
            aria-label="Filter by availability"
          >
            <option value="">Any availability</option>
            {statuses.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="filter-select"
            aria-label="Sort artworks"
          >
            {SORT_OPTIONS.map((opt) => (
              <option key={opt.value || "default"} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          <label className="favorites-toggle">
            <input
              type="checkbox"
              checked={favoritesOnly}
              onChange={(e) => setFavoritesOnly(e.target.checked)}
            />
            Favorites only
          </label>

          {hasFilters && (
            <button
              type="button"
              className="clear-filters"
              onClick={clearFilters}
            >
              Clear filters
            </button>
          )}
        </form>

        <p className="results-count" aria-live="polite">
          {error
            ? ""
            : `${visible.length} ${visible.length === 1 ? "artwork" : "artworks"}`}
          {" · "}
          <Link to="/favorites" className="inline-link">
            View favorites ({favorites.favorites.length})
          </Link>
        </p>

        <div className="artcard-grid">
          {error ? (
            <ErrorState error={error} onRetry={reload} />
          ) : !artworks && loading ? (
            <Loading label="Loading artworks..." />
          ) : visible.length === 0 ? (
            <EmptyState title="No artworks found">
              Try a different search or clear the filters.
            </EmptyState>
          ) : (
            visible.map((art) => (
              <ArtCard
                key={art.id}
                art={art}
                isFavorite={favorites.ids.has(art.id)}
                inCart={cartIds.has(art.id)}
                onAddToCart={addToCart}
                onToggleFavorite={favorites.toggle}
              />
            ))
          )}
        </div>
      </div>
    </section>
  );
};

export default Marketplace;
