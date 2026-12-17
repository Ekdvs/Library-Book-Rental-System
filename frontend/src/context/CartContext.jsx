import { createContext, useCallback, useContext, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { api, getErrorMessage, unwrap } from "../lib/api.js";
import { useAuth } from "./AuthContext.jsx";

const CartContext = createContext(null);
const EMPTY = { items: [], totalItems: 0, totalFee: 0 };

export function CartProvider({ children }) {
  const { user, loading: authLoading } = useAuth();
  const [cart, setCart] = useState(EMPTY);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const res = await api.get("/cart");
      setCart(unwrap(res).cart);
    } catch {
      setCart(EMPTY);
    } finally {
      setLoading(false);
    }
  }, []);

  // Reload when auth state changes (guest cart <-> user cart)
  useEffect(() => {
    if (!authLoading) refresh();
  }, [authLoading, user?.id, refresh]);

  // Runs a cart request, stores the returned cart, toasts errors. Returns true/false.
  const run = useCallback(async (request, successMsg) => {
    try {
      const res = await request();
      setCart(unwrap(res).cart);
      if (successMsg) toast.success(successMsg);
      return true;
    } catch (err) {
      toast.error(getErrorMessage(err));
      return false;
    }
  }, []);

  const addToCart = (bookId, format, quantity = 1) =>
    run(() => api.post("/cart/items", { bookId, format, quantity }), "Added to cart");
  const updateQuantity = (itemId, quantity) =>
    run(() => api.patch(`/cart/items/${itemId}`, { quantity }));
  const removeItem = (itemId) =>
    run(() => api.delete(`/cart/items/${itemId}`), "Item removed");
  const clearCart = () => run(() => api.delete("/cart"), "Cart cleared");

  return (
    <CartContext.Provider
      value={{ cart, loading, refresh, addToCart, updateQuantity, removeItem, clearCart }}
    >
      {children}
    </CartContext.Provider>
  );
}

export const useCart = () => useContext(CartContext);