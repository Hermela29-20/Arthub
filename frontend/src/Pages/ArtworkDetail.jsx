import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  EmptyState,
  ErrorState,
  Loading,
} from "../Components/Feedback/Feedback";
import { getArtist, getArtwork, getReviews, postReview } from "../api";
import { useAsync } from "../hooks/useAsync";
import { useCart } from "../hooks/useCart";
import { useFavorites } from "../hooks/useFavorites";
import { usePageTitle } from "../hooks/usePageTitle";
import { useToast } from "../hooks/useToast";
import { formatDate, formatPrice, formatRating, stars } from "../utils/format";
import "../Styles/ArtworkDetail.css";

const ArtworkDetail = () => {
  const { id } = useParams();
  const { push } = useToast();
  const { cartItems, addToCart } = useCart();
  const favorites = useFavorites();

  const {
    data: artwork,
    error,
    loading,
    reload,
  } = useAsync((signal) => getArtwork(id, signal), [id]);

  const artistId = artwork?.artist_id;
  const { data: artist } = useAsync(
    (signal) =>
      artistId ? getArtist(artistId, signal) : Promise.resolve(null),
    [artistId],
  );

  const { data: reviewData, reload: reloadReviews } = useAsync(
    (signal) => getReviews(id, signal),
    [id],
  );
  const reviews = reviewData ?? [];

  usePageTitle(artwork?.title);

  const [name, setName] = useState("");
  const [rating, setRating] = useState(5);
  const [text, setText] = useState("");
  const [posting, setPosting] = useState(false);

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    setPosting(true);
    try {
      await postReview({
        artwork_id: artwork.id,
        name,
        rating: Number(rating),
        review: text,
      });
      setText("");
      reloadReviews();
      push("Thanks for your review!");
    } catch (err) {
      push(err.message, "error");
    } finally {
      setPosting(false);
    }
  };

  if (error) {
    return (
      <section className="artwork-detail-page">
        <div className="container">
          <Link to="/marketplace" className="back-link">
            ← Back to marketplace
          </Link>
          {error.status === 404 ? (
            <EmptyState
              title="Artwork not found"
              actionTo="/marketplace"
              actionLabel="Browse the marketplace"
            >
              It may have been removed.
            </EmptyState>
          ) : (
            <ErrorState error={error} onRetry={reload} />
          )}
        </div>
      </section>
    );
  }

  if (loading || !artwork) {
    return (
      <section className="artwork-detail-page">
        <div className="container">
          <Loading label="Loading artwork..." />
        </div>
      </section>
    );
  }

  const isFavorite = favorites.ids.has(artwork.id);
  const inCart = cartItems.some((item) => item.artwork_id === artwork.id);
  const average = reviews.length
    ? reviews.reduce((sum, r) => sum + Number(r.rating || 0), 0) /
      reviews.length
    : 0;

  return (
    <section className="artwork-detail-page">
      <div className="container">
        <Link to="/marketplace" className="back-link">
          ← Back to marketplace
        </Link>

        <div className="artwork-detail-layout">
          <div className="artwork-image">
            <img src={artwork.image} alt={artwork.title} />
          </div>

          <div className="artwork-info">
            <span className={`status ${String(artwork.status).toLowerCase()}`}>
              {artwork.status}
            </span>

            <h1>{artwork.title}</h1>
            <p className="year">{artwork.year}</p>

            <p className="description">
              {artwork.description || "No description available."}
            </p>

            <p className="price">{formatPrice(artwork.price)}</p>

            <div className="artwork-actions">
              <button
                type="button"
                className="add-to-cart"
                onClick={() => addToCart(artwork)}
                disabled={inCart}
              >
                {inCart ? "In cart" : "Add to cart"}
              </button>

              <button
                type="button"
                className={`add-to-cart ${isFavorite ? "is-favorite" : ""}`}
                onClick={() => favorites.toggle(artwork.id)}
                aria-pressed={isFavorite}
              >
                {isFavorite ? "♥ Favorited" : "♡ Favorite"}
              </button>
            </div>

            <p className="rating-summary">
              {reviews.length > 0
                ? `★ ${formatRating(average)} from ${reviews.length} ${reviews.length === 1 ? "review" : "reviews"}`
                : "No reviews yet"}
            </p>

            <div className="details">
              <h3>Details</h3>
              <ul>
                <li>
                  <strong>Medium:</strong> {artwork.type}
                </li>
                <li>
                  <strong>Location:</strong> {artwork.location}
                </li>
              </ul>
            </div>

            {artist && (
              <div className="artist-box">
                <h3>Artist</h3>
                <Link to={`/artist/${artist.id}`} className="artist-link">
                  <div className="artist-row">
                    <img src={artist.profile_img} alt="" />
                    <div>
                      <h4>{artist.name}</h4>
                      <p>{artist.bio}</p>
                    </div>
                  </div>
                </Link>
              </div>
            )}
          </div>
        </div>

        <div className="reviews">
          <h3>Reviews</h3>

          <form className="review-form" onSubmit={handleSubmitReview}>
            <input
              type="text"
              placeholder="Your name (optional)"
              aria-label="Your name"
              maxLength={60}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />

            <label>
              Rating
              <select
                value={rating}
                onChange={(e) => setRating(e.target.value)}
              >
                {[5, 4, 3, 2, 1].map((n) => (
                  <option key={n} value={n}>
                    {n} {n === 1 ? "star" : "stars"}
                  </option>
                ))}
              </select>
            </label>

            <textarea
              placeholder="Write your review..."
              aria-label="Your review"
              rows={4}
              maxLength={1000}
              value={text}
              onChange={(e) => setText(e.target.value)}
            />

            <button type="submit" className="add-to-cart" disabled={posting}>
              {posting ? "Posting..." : "Post review"}
            </button>
            <p className="review-hint">
              One review per visitor — posting again updates yours.
            </p>
          </form>

          {reviews.length === 0 ? (
            <p className="review-hint">No reviews yet. Be the first!</p>
          ) : (
            <ul className="review-list">
              {reviews.map((r) => (
                <li key={r.id} className="review-item">
                  <div className="review-head">
                    <strong>{r.name || "Anonymous"}</strong>
                    <span className="review-date">{formatDate(r.date)}</span>
                  </div>
                  <div
                    className="review-stars"
                    role="img"
                    aria-label={`${r.rating} out of 5 stars`}
                  >
                    {stars(r.rating)}
                  </div>
                  {r.review && <p className="review-text">{r.review}</p>}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
};

export default ArtworkDetail;
