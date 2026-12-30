import PropTypes from "prop-types";
import { useCallback, useMemo } from "react";
import { CartContext } from "./CartContext";
import { addToCartApi, clearCartApi, getCart, removeCartItemApi } from "../api";
import { useAsync } from "../hooks/useAsync";
import { useToast } from "../hooks/useToast";

export function CartProvider({ children }) {
  const { push } = useToast();
  const { data, loading, reload } = useAsync((signal) => getCart(signal), []);
  const cartItems = useMemo(() => data ?? [], [data]);

  const addToCart = useCallback(
    async (artwork) => {
      if (cartItems.some((item) => item.artwork_id === artwork.id)) {
        push(`"${artwork.title}" is already in your cart`, "info");
        return;
      }
      try {
        await addToCartApi(artwork.id);
        reload();
        push(`Added "${artwork.title}" to your cart`);
      } catch (err) {
        push(err.message, "error");
      }
    },
    [cartItems, push, reload],
  );

  const removeFromCart = useCallback(
    async (cartItemId) => {
      try {
        await removeCartItemApi(cartItemId);
        reload();
      } catch (err) {
        push(err.message, "error");
      }
    },
    [push, reload],
  );

  const clearCart = useCallback(async () => {
    try {
      await clearCartApi();
      reload();
    } catch (err) {
      push(err.message, "error");
    }
  }, [push, reload]);

  const value = useMemo(
    () => ({
      cartItems,
      isLoadingCart: loading,
      total: cartItems.reduce(
        (sum, item) => sum + (Number(item.price) || 0),
        0,
      ),
      addToCart,
      removeFromCart,
      clearCart,
    }),
    [cartItems, loading, addToCart, removeFromCart, clearCart],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

CartProvider.propTypes = { children: PropTypes.node.isRequired };
