import { useMemo } from "react";
import { Link } from "react-router-dom";
import ArtCard from "../Components/ArtCard/ArtCard";
import {
  EmptyState,
  ErrorState,
  Loading,
} from "../Components/Feedback/Feedback";
import { useCart } from "../hooks/useCart";
import { useFavorites } from "../hooks/useFavorites";
import { usePageTitle } from "../hooks/usePageTitle";
import "../Styles/Marketplace.css";

const Favorites = () => {
  usePageTitle("Favorites");

  const { cartItems, addToCart } = useCart();
  const { favorites, loading, error, toggle, reload } = useFavorites();

  const cartIds = useMemo(
    () => new Set(cartItems.map((item) => item.artwork_id)),
    [cartItems],
  );

  // The favorites endpoint identifies artworks by `artwork_id`; ArtCard expects `id`.
  const artworks = useMemo(
    () => favorites.map((fav) => ({ ...fav, id: fav.artwork_id })),
    [favorites],
  );

  return (
    <section className="marketplace-page">
      <div className="marketplace-container">
        <div className="intro">
          <h2>Your Favorites</h2>
          <p>
            Artworks you've saved on this browser.{" "}
            <Link to="/marketplace" className="inline-link">
              Back to the marketplace
            </Link>
          </p>
        </div>

        <div className="artcard-grid">
          {error ? (
            <ErrorState error={error} onRetry={reload} />
          ) : loading && artworks.length === 0 ? (
            <Loading label="Loading favorites..." />
          ) : artworks.length === 0 ? (
            <EmptyState
              title="No favorites yet"
              actionTo="/marketplace"
              actionLabel="Browse the marketplace"
            >
              Tap the heart on any artwork to save it here.
            </EmptyState>
          ) : (
            artworks.map((art) => (
              <ArtCard
                key={art.id}
                art={art}
                isFavorite
                inCart={cartIds.has(art.id)}
                onAddToCart={addToCart}
                onToggleFavorite={toggle}
              />
            ))
          )}
        </div>
      </div>
    </section>
  );
};

export default Favorites;
