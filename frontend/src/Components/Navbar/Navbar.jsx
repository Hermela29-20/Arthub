import { useState } from "react";
import { Link, NavLink } from "react-router-dom";
import Hamburger from "hamburger-react";
import { useCart } from "../../hooks/useCart";
import "./Navbar.css";

const LINKS = [
  { to: "/marketplace", label: "Marketplace" },
  { to: "/favorites", label: "Favorites" },
  { to: "/artist", label: "Artists" },
  { to: "/contact", label: "Contact" },
];

const Navbar = () => {
  const [isOpen, setIsOpen] = useState(false);
  const { cartItems } = useCart();
  const close = () => setIsOpen(false);

  return (
    <>
      {/* Dims the page while the mobile menu is open */}
      {isOpen && <div className="overlay" onClick={close} aria-hidden="true" />}

      <nav className="navbar-container" aria-label="Main">
        <Link to="/" onClick={close} className="logo-link">
          <img src="/images/logo.png" alt="ArtHub home" className="logo" />
        </Link>

        <div className="hamburger-wrapper">
          <Hamburger
            size={24}
            toggled={isOpen}
            toggle={setIsOpen}
            label={isOpen ? "Close menu" : "Open menu"}
          />
        </div>

        <ul className={isOpen ? "active" : ""}>
          {LINKS.map(({ to, label }) => (
            <li key={to}>
              <NavLink
                to={to}
                className={({ isActive }) => (isActive ? "active-link" : "")}
                onClick={close}
              >
                {label}
              </NavLink>
            </li>
          ))}

          <li className="cart">
            <Link
              to="/cart"
              onClick={close}
              aria-label={`Cart, ${cartItems.length} ${cartItems.length === 1 ? "item" : "items"}`}
            >
              <img src="/images/cart.jpg" alt="" className="cart-icon" />
              {cartItems.length > 0 && (
                <span className="cart-count">{cartItems.length}</span>
              )}
            </Link>
          </li>
        </ul>
      </nav>
    </>
  );
};

export default Navbar;
