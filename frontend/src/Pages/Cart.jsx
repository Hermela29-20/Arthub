import { Link } from "react-router-dom";
import { EmptyState } from "../Components/Feedback/Feedback";
import { useCart } from "../hooks/useCart";
import { usePageTitle } from "../hooks/usePageTitle";
import { useToast } from "../hooks/useToast";
import { formatPrice } from "../utils/format";
import "../Styles/Cart.css";

const Cart = () => {
  usePageTitle("Cart");

  const { cartItems, removeFromCart, clearCart, total } = useCart();
  const { push } = useToast();

  return (
    <section className="cart-page">
      <div className="cart-container">
        <h2>Your Cart</h2>

        {cartItems.length === 0 ? (
          <EmptyState
            title="Your cart is empty"
            actionTo="/marketplace"
            actionLabel="Browse the marketplace"
          >
            Artworks you add will show up here.
          </EmptyState>
        ) : (
          <>
            <ul className="cart-list">
              {cartItems.map((item) => (
                <li className="cart-item" key={item.cart_id}>
                  <img src={item.image} alt="" className="cart-image" />

                  <div className="cart-info">
                    <h4>
                      <Link to={`/artwork/${item.artwork_id}`}>
                        {item.title}
                      </Link>
                    </h4>
                    <p className="artist">by {item.artist_name}</p>
                    <p className="price">{formatPrice(item.price)}</p>
                  </div>

                  <button
                    type="button"
                    className="remove-btn"
                    onClick={() => removeFromCart(item.cart_id)}
                    aria-label={`Remove ${item.title} from cart`}
                  >
                    Remove
                  </button>
                </li>
              ))}
            </ul>

            <div className="cart-summary">
              <div className="total">
                <span>
                  Total ({cartItems.length}{" "}
                  {cartItems.length === 1 ? "item" : "items"})
                </span>
                <strong>{formatPrice(total)}</strong>
              </div>

              <div className="cart-actions">
                <button type="button" className="clear-btn" onClick={clearCart}>
                  Clear cart
                </button>
                <button
                  type="button"
                  className="checkout-btn"
                  onClick={() =>
                    push(
                      "Checkout is disabled in this demo — nothing was charged.",
                      "info",
                    )
                  }
                >
                  Proceed to checkout
                </button>
              </div>
              <p className="checkout-note">
                Demo store: no payments are processed.
              </p>
            </div>
          </>
        )}
      </div>
    </section>
  );
};

export default Cart;
