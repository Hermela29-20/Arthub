import { Link } from "react-router-dom";
import "./Hero.css";

const Hero = () => (
  <div className="hero scontainer">
    <div className="hero-text">
      <h1>Discover, Explore & Collect Art</h1>
      <h2>Where Creativity Meets Collectors</h2>
      <p>
        Browse unique artworks from talented artists around the country and
        bring creativity into your space.
      </p>
      <Link to="/marketplace" className="btn">
        Explore Market
      </Link>
      <Link to="/artist" className="btn">
        View Artists
      </Link>
    </div>
  </div>
);

export default Hero;
