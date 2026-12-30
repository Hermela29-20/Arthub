import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  EmptyState,
  ErrorState,
  Loading,
} from "../Components/Feedback/Feedback";
import { getArtists } from "../api";
import { useAsync } from "../hooks/useAsync";
import { usePageTitle } from "../hooks/usePageTitle";
import "../Styles/Artist.css";

const Artist = () => {
  usePageTitle("Artists");

  const {
    data: artists,
    loading,
    error,
    reload,
  } = useAsync((signal) => getArtists(signal), []);
  const [searchTerm, setSearchTerm] = useState("");

  const filtered = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    return (artists ?? []).filter((a) => a.name.toLowerCase().includes(term));
  }, [artists, searchTerm]);

  return (
    <section className="artist-page">
      <div className="container">
        <div className="intro">
          <h2>Our Artists</h2>
          <p>Meet the talented artists behind our curated collection</p>
        </div>

        <div className="artist-search">
          <input
            type="search"
            placeholder="Search artists..."
            aria-label="Search artists"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <div className="artist-grid">
          {error ? (
            <ErrorState error={error} onRetry={reload} />
          ) : loading ? (
            <Loading label="Loading artists..." />
          ) : filtered.length === 0 ? (
            <EmptyState title="No artists found">
              Try a different name.
            </EmptyState>
          ) : (
            filtered.map((artist) => (
              <Link
                key={artist.id}
                to={`/artist/${artist.id}`}
                className="artist-card"
              >
                <div className="artist-cover">
                  <img src={artist.profile_img} alt="" loading="lazy" />
                </div>
                <h3>{artist.name}</h3>
                <p className="bio">{artist.bio}</p>
              </Link>
            ))
          )}
        </div>
      </div>
    </section>
  );
};

export default Artist;
