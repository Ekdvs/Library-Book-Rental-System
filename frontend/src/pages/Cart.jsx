import { Link } from "react-router-dom";
import Spinner from "../components/Spinner.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useCart } from "../context/CartContext.jsx";
import { coverSrc } from "../lib/api.js";
import { MAX_QTY_PER_ITEM } from "../lib/constants.js";
import { money } from "../lib/format.js";
import { btnOutline, btnPrimary } from "../lib/ui.js";

export default function Cart() {
  const { user } = useAuth();
  const { cart, loading, updateQuantity, removeItem, clearCart } = useCart();

  if (loading) return <Spinner />;

  if (cart.items.length === 0) {
    return (
      <div className="py-16 text-center">
        <p className="text-lg text-gray-600">Your rental cart is empty.</p>
        <Link to="/" className={`${btnPrimary} mt-4 inline-block`}>
          Browse books
        </Link>
      </div>
    );
  }

  const hasStockIssue = cart.items.some((i) => !i.inStock);

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <section className="space-y-3 lg:col-span-2">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold">Rental cart</h1>
          <button onClick={clearCart} className="text-sm text-red-600 hover:underline">
            Clear cart
          </button>
        </div>

        {cart.items.map((item) => {
          const max = Math.min(MAX_QTY_PER_ITEM, item.book.availableCopies);
          return (
            <article key={item.id} className="flex gap-4 rounded-xl border bg-white p-3">
              <img src={coverSrc(item.book)} alt="" className="h-28 w-20 rounded object-cover" />

              <div className="flex flex-1 flex-col">
                <Link to={`/books/${item.book.id}`} className="font-semibold hover:text-indigo-700">
                  {item.book.title}
                </Link>
                <p className="text-sm text-gray-500">
                  {item.book.author} · {item.format}
                </p>

                {!item.inStock && (
                  <p className="mt-1 text-sm text-red-600">
                    {item.book.availableCopies === 0
                      ? "Out of stock. Remove this item to continue."
                      : `Only ${item.book.availableCopies} left. Lower the quantity or remove it.`}
                  </p>
                )}

                <div className="mt-auto flex items-center justify-between pt-2">
                  <div className="flex items-center gap-2">
                    <button
                      className={btnOutline}
                      disabled={item.quantity <= 1}
                      onClick={() => updateQuantity(item.id, item.quantity - 1)}
                    >
                      −
                    </button>
                    <span className="w-6 text-center">{item.quantity}</span>
                    <button
                      className={btnOutline}
                      disabled={item.quantity >= max}
                      onClick={() => updateQuantity(item.id, item.quantity + 1)}
                    >
                      +
                    </button>
                  </div>

                  <div className="text-right">
                    <p className="font-medium">{money(item.subtotal)}</p>
                    <p className="text-xs text-gray-500">{money(item.feePerBook)} each</p>
                  </div>
                </div>
              </div>

              <button
                onClick={() => removeItem(item.id)}
                aria-label="Remove item"
                className="self-start text-gray-400 hover:text-red-600"
              >
                ✕
              </button>
            </article>
          );
        })}
      </section>

      <aside className="h-fit rounded-xl border bg-white p-4">
        <h2 className="mb-3 text-lg font-semibold">Summary</h2>
        <div className="flex justify-between text-sm">
          <span className="text-gray-600">Books</span>
          <span>{cart.totalItems}</span>
        </div>
        <div className="mt-2 flex justify-between border-t pt-2 text-lg font-bold">
          <span>Total fee</span>
          <span>{money(cart.totalFee)}</span>
        </div>

        {hasStockIssue ? (
          <button className={`${btnPrimary} mt-4 w-full`} disabled>
            Fix stock issues to continue
          </button>
        ) : (
          <Link
            to={user ? "/checkout" : "/login"}
            state={user ? undefined : { from: { pathname: "/checkout" } }}
            className={`${btnPrimary} mt-4 block w-full text-center`}
          >
            {user ? "Proceed to checkout" : "Log in to checkout"}
          </Link>
        )}
      </aside>
    </div>
  );
}