import { useMemo } from "react";
import { Link, useParams } from "react-router-dom";
import ArtCard from "../Components/ArtCard/ArtCard";
import {
  EmptyState,
  ErrorState,
  Loading,
} from "../Components/Feedback/Feedback";
import { getArtist, getArtworks } from "../api";
import { useAsync } from "../hooks/useAsync";
import { useCart } from "../hooks/useCart";
import { useFavorites } from "../hooks/useFavorites";
import { usePageTitle } from "../hooks/usePageTitle";
import "../Styles/ArtistDetail.css";
import "../Styles/Marketplace.css";

const ArtistDetail = () => {
  const { id } = useParams();
  const { cartItems, addToCart } = useCart();
  const favorites = useFavorites();

  const {
    data: artist,
    error,
    loading,
    reload,
  } = useAsync((signal) => getArtist(id, signal), [id]);

  const { data: artworks } = useAsync(
    (signal) => getArtworks({ artist_id: id }, signal),
    [id],
  );

  usePageTitle(artist?.name);

  const cartIds = useMemo(
    () => new Set(cartItems.map((item) => item.artwork_id)),
    [cartItems],
  );

  const backLink = (
    <Link to="/artist" className="back-button">
      &larr; All artists
    </Link>
  );

  if (error) {
    return (
      <section className="artist-detail-page">
        <div className="container">
          {backLink}
          {error.status === 404 ? (
            <EmptyState
              title="Artist not found"
              actionTo="/artist"
              actionLabel="See all artists"
            />
          ) : (
            <ErrorState error={error} onRetry={reload} />
          )}
        </div>
      </section>
    );
  }

  if (loading || !artist) {
    return (
      <section className="artist-detail-page">
        <div className="container">
          <Loading label="Loading artist..." />
        </div>
      </section>
    );
  }

  return (
    <section className="artist-detail-page">
      <div className="container">
        {backLink}

        <div className="artist-header">
          <img src={artist.profile_img} alt={artist.name} />
          <div className="artist-info">
            <h2>{artist.name}</h2>
            <p>{artist.bio}</p>
          </div>
        </div>

        <h3 className="section-title">Artworks</h3>

        <div className="artcard-grid">
          {!artworks ? (
            <Loading label="Loading artworks..." />
          ) : artworks.length === 0 ? (
            <EmptyState title="No artworks yet">
              This artist hasn't listed anything.
            </EmptyState>
          ) : (
            artworks.map((art) => (
              <ArtCard
                key={art.id}
                art={art}
                showArtist={false}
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

export default ArtistDetail;
