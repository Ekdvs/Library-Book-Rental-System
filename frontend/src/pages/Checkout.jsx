import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import ErrorBox from "../components/ErrorBox.jsx";
import Spinner from "../components/Spinner.jsx";
import { useCart } from "../context/CartContext.jsx";
import { api, getErrorDetails, getErrorMessage, unwrap } from "../lib/api.js";
import { RENTAL_DAYS } from "../lib/constants.js";
import { fmtDate, money } from "../lib/format.js";
import { btnPrimary } from "../lib/ui.js";

export default function Checkout() {
  const { cart, loading, refresh } = useCart();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState({ message: "", details: [] });

  if (loading) return <Spinner />;
  if (cart.items.length === 0) return <Navigate to="/cart" replace />;

  const dueDate = new Date(Date.now() + RENTAL_DAYS * 24 * 60 * 60 * 1000);

  const confirm = async () => {
    setSubmitting(true);
    setError({ message: "", details: [] });
    try {
      const data = unwrap(await api.post("/orders/checkout"));
      toast.success("Rental confirmed!");
      // navigate first, then refresh, so this page doesn't redirect to /cart
      navigate(`/orders/${data.order.id}`, {
        replace: true,
        state: { placed: true, emailSent: data.emailSent, emailPreviewUrl: data.emailPreviewUrl },
      });
      refresh();
    } catch (err) {
      setError({ message: getErrorMessage(err), details: getErrorDetails(err) });
      refresh(); // stock may have changed
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="mb-4 text-2xl font-bold">Checkout</h1>

      <div className="rounded-xl border bg-white p-4">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b text-left text-gray-500">
              <th className="py-2">Title</th>
              <th>Format</th>
              <th className="text-center">Qty</th>
              <th className="text-right">Fee</th>
            </tr>
          </thead>
          <tbody>
            {cart.items.map((i) => (
              <tr key={i.id} className="border-b last:border-0">
                <td className="py-2">{i.book.title}</td>
                <td>{i.format}</td>
                <td className="text-center">{i.quantity}</td>
                <td className="text-right">{money(i.subtotal)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="mt-3 flex justify-between border-t pt-3 text-lg font-bold">
          <span>Total rental fee</span>
          <span>{money(cart.totalFee)}</span>
        </div>

        <p className="mt-3 text-sm text-gray-600">
          Rental period: {RENTAL_DAYS} days. Return by <strong>{fmtDate(dueDate)}</strong>.
        </p>
        <p className="mt-1 text-xs text-gray-500">
          Mock checkout: no real payment is taken. A confirmation email is sent after you confirm.
        </p>
      </div>

      <div className="mt-4">
        <ErrorBox message={error.message} details={error.details} />
      </div>

      <div className="mt-4 flex gap-3">
        <button className={btnPrimary} onClick={confirm} disabled={submitting}>
          {submitting ? "Placing order…" : "Confirm rental"}
        </button>
        <Link to="/cart" className="rounded-md border px-4 py-2 text-sm hover:bg-gray-100">
          Back to cart
        </Link>
      </div>
    </div>
  );
}