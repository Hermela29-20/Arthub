import { Link } from "react-router-dom";
import Hero from "../Components/Hero/Hero";
import Comments from "../Components/Comment/Comments";
import { ErrorState, Loading } from "../Components/Feedback/Feedback";
import { getArtworks } from "../api";
import { useAsync } from "../hooks/useAsync";
import { usePageTitle } from "../hooks/usePageTitle";
import "../Styles/Home.css";

const FEATURES = [
  {
    icon: "/images/graphic-tool.png",
    title: "Curated Art",
    text: "Only high-quality and unique artworks, handpicked for you.",
  },
  {
    icon: "/images/artist.png",
    title: "Support Artists",
    text: "Empower talented artists and help their work reach collectors.",
  },
  {
    icon: "/images/art-icon.png",
    title: "Easy Collection",
    text: "Browse, collect, and enjoy art from the comfort of your home.",
  },
];

const Home = () => {
  usePageTitle("");

  // Featured = top-rated first, newest as the tiebreaker (all from the API).
  const {
    data: featured,
    error,
    reload,
  } = useAsync(
    (signal) => getArtworks({ sort: "rating", limit: 4 }, signal),
    [],
  );

  return (
    <>
      <Hero />

      <section className="features container">
        <h2>Why ArtHub?</h2>
        <div className="feature-cards">
          {FEATURES.map((f) => (
            <div className="feature-card" key={f.title}>
              <img src={f.icon} alt="" />
              <h3>{f.title}</h3>
              <p>{f.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="trending container">
        <h2>Featured Art</h2>
        {error ? (
          <ErrorState error={error} onRetry={reload} />
        ) : !featured ? (
          <Loading label="Loading featured art..." />
        ) : (
          <div className="trending-cards">
            {featured.map((art) => (
              <Link
                to={`/artwork/${art.id}`}
                className="trending-card"
                key={art.id}
              >
                <img src={art.image} alt={art.title} loading="lazy" />
                <h3>{art.title}</h3>
                <p>by {art.artist_name}</p>
              </Link>
            ))}
          </div>
        )}
      </section>

      <section className="comments-section container">
        <h2>Leave a Comment</h2>
        <Comments />
      </section>
    </>
  );
};

export default Home;
