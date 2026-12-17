import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import ErrorBox from "../components/ErrorBox.jsx";
import Spinner from "../components/Spinner.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { api, getErrorMessage, unwrap } from "../lib/api.js";
import { fmtDate, money } from "../lib/format.js";
import { btnOutline } from "../lib/ui.js";
import { StatusBadge } from "./Orders.jsx";

export default function OrderDetail() {
  const { id } = useParams();
  const { state } = useLocation(); // set by Checkout right after placing an order
  const { user } = useAuth();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [returning, setReturning] = useState(false);

  useEffect(() => {
    let ignore = false;
    api
      .get(`/orders/${id}`)
      .then((res) => !ignore && setOrder(unwrap(res).order))
      .catch((err) => !ignore && setError(getErrorMessage(err)))
      .finally(() => !ignore && setLoading(false));
    return () => {
      ignore = true;
    };
  }, [id]);

  const handleReturn = async () => {
    if (!window.confirm("Mark this rental as returned?")) return;
    setReturning(true);
    try {
      const res = await api.patch(`/orders/${id}/return`);
      setOrder(unwrap(res).order);
      toast.success("Order marked as returned");
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setReturning(false);
    }
  };

  if (loading) return <Spinner />;
  if (error) return <ErrorBox message={error} />;
  if (!order) return null;

  return (
    <div className="mx-auto max-w-2xl">
      <Link to="/orders" className="text-sm text-indigo-600 hover:underline">
        ← All rentals
      </Link>

      {state?.placed && (
        <div className="mt-4 rounded-md border border-green-200 bg-green-50 p-3 text-sm text-green-800">
          <p className="font-medium">Rental confirmed! 🎉</p>
          {state.emailSent ? (
            <p>A confirmation email was sent to {user?.email}.</p>
          ) : (
            <p>Your order is saved, but the confirmation email could not be sent.</p>
          )}
          {state.emailPreviewUrl && (
            <a
              href={state.emailPreviewUrl}
              target="_blank"
              rel="noreferrer"
              className="underline"
            >
              Open the test email (dev only)
            </a>
          )}
        </div>
      )}

      <div className="mt-4 rounded-xl border bg-white p-5">
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-xl font-bold">{order.orderId}</h1>
            <p className="text-sm text-gray-500">Rental date: {fmtDate(order.orderDate)}</p>
            <p className="text-sm text-gray-500">Due date: {fmtDate(order.dueDate)}</p>
            {order.returnedAt && (
              <p className="text-sm text-gray-500">Returned: {fmtDate(order.returnedAt)}</p>
            )}
          </div>
          <StatusBadge order={order} />
        </div>

        <table className="mt-4 w-full text-sm">
          <thead>
            <tr className="border-b text-left text-gray-500">
              <th className="py-2">Title</th>
              <th>Format</th>
              <th className="text-center">Qty</th>
              <th className="text-right">Fee</th>
            </tr>
          </thead>
          <tbody>
            {order.items.map((i, idx) => (
              <tr key={idx} className="border-b last:border-0">
                <td className="py-2">
                  <p>{i.title}</p>
                  <p className="text-xs text-gray-500">{i.author}</p>
                </td>
                <td>{i.format}</td>
                <td className="text-center">{i.quantity}</td>
                <td className="text-right">{money(i.feePerBook * i.quantity)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="mt-3 flex justify-between border-t pt-3 text-lg font-bold">
          <span>Total</span>
          <span>{money(order.totalFee)}</span>
        </div>

        {order.status === "rented" && (
          <button className={`${btnOutline} mt-4`} onClick={handleReturn} disabled={returning}>
            {returning ? "Returning…" : "Return books"}
          </button>
        )}
      </div>
    </div>
  );
}