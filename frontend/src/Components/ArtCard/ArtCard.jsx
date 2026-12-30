import PropTypes from "prop-types";
import { Link } from "react-router-dom";
import { formatPrice, formatRating } from "../../utils/format";
import "./ArtCard.css";

/** One artwork tile, shared by the marketplace, favorites and artist pages. */
export default function ArtCard({
  art,
  isFavorite = false,
  inCart = false,
  onAddToCart,
  onToggleFavorite,
  showArtist = true,
}) {
  const hasRating = Number(art.review_count) > 0;

  return (
    <article className="artcard">
      <Link to={`/artwork/${art.id}`} className="artcard-link">
        <div className="artcard-cover">
          <img
            src={art.image}
            alt={`${art.title}${art.artist_name ? ` by ${art.artist_name}` : ""}`}
            loading="lazy"
          />
          <span
            className={`artcard-badge ${String(art.status).toLowerCase() === "sold" ? "is-sold" : ""}`}
          >
            {art.status}
          </span>
        </div>

        <h3 className="artcard-title">{art.title}</h3>
        {showArtist && <p className="artcard-artist">by {art.artist_name}</p>}
        <p className="artcard-meta">
          {[art.type, art.location].filter(Boolean).join(" · ")}
        </p>
        <p className="artcard-price">{formatPrice(art.price)}</p>
        <p className="artcard-rating">
          {hasRating
            ? `★ ${formatRating(art.avg_rating)} (${art.review_count})`
            : "No reviews yet"}
        </p>
      </Link>

      <div className="artcard-actions">
        <button
          type="button"
          className="artcard-button"
          onClick={() => onAddToCart(art)}
          disabled={inCart}
        >
          {inCart ? "In cart" : "Add to cart"}
        </button>

        {onToggleFavorite && (
          <button
            type="button"
            className={`artcard-button artcard-heart ${isFavorite ? "is-active" : ""}`}
            onClick={() => onToggleFavorite(art.id)}
            aria-pressed={isFavorite}
            aria-label={
              isFavorite
                ? `Remove ${art.title} from favorites`
                : `Add ${art.title} to favorites`
            }
          >
            {isFavorite ? "♥" : "♡"}
          </button>
        )}
      </div>
    </article>
  );
}

ArtCard.propTypes = {
  art: PropTypes.shape({
    id: PropTypes.number.isRequired,
    title: PropTypes.string.isRequired,
    image: PropTypes.string,
    status: PropTypes.string,
    type: PropTypes.string,
    location: PropTypes.string,
    artist_name: PropTypes.string,
    price: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
    avg_rating: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
    review_count: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
  }).isRequired,
  isFavorite: PropTypes.bool,
  inCart: PropTypes.bool,
  onAddToCart: PropTypes.func.isRequired,
  onToggleFavorite: PropTypes.func,
  showArtist: PropTypes.bool,
};
