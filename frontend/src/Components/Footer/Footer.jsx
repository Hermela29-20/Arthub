import { Link } from "react-router-dom";
import "./Footer.css";

const Footer = () => (
  <footer>
    <div className="footer-content">
      <h2>ArtHub</h2>
      <p>Discover, collect, and sell extraordinary art.</p>

      <nav aria-label="Footer">
        <ul className="footer-links">
          <li>
            <Link to="/marketplace">Marketplace</Link>
          </li>
          <li>
            <Link to="/artist">Artists</Link>
          </li>
          <li>
            <Link to="/contact">Contact</Link>
          </li>
        </ul>
      </nav>

      <p className="copyright">
        © {new Date().getFullYear()} ArtHub — a portfolio demo project.
      </p>
    </div>
  </footer>
);

export default Footer;
