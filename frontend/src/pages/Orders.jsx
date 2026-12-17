import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import ErrorBox from "../components/ErrorBox.jsx";
import Pagination from "../components/Pagination.jsx";
import Spinner from "../components/Spinner.jsx";
import { api, getErrorMessage, unwrap } from "../lib/api.js";
import { fmtDate, money } from "../lib/format.js";
import { btnPrimary } from "../lib/ui.js";

export function StatusBadge({ order }) {
  if (order.status === "returned")
    return <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-700">Returned</span>;
  if (order.isOverdue)
    return <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-medium text-red-700">Overdue</span>;
  return <span className="rounded-full bg-blue-100 px-2 py-0.5 text-xs font-medium text-blue-700">Rented</span>;
}

export default function Orders() {
  const [params, setParams] = useSearchParams();
  const page = Number(params.get("page")) || 1;

  const [orders, setOrders] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let ignore = false;
    setLoading(true);
    api
      .get("/orders", { params: { page, limit: 10 } })
      .then((res) => {
        if (ignore) return;
        setOrders(unwrap(res));
        setMeta(res.data.meta);
      })
      .catch((err) => !ignore && setError(getErrorMessage(err)))
      .finally(() => !ignore && setLoading(false));
    return () => {
      ignore = true;
    };
  }, [page]);

  if (loading) return <Spinner />;

  return (
    <div>
      <h1 className="mb-4 text-2xl font-bold">My rentals</h1>
      <ErrorBox message={error} />

      {orders.length === 0 && !error ? (
        <div className="py-16 text-center text-gray-600">
          <p>You haven't rented anything yet.</p>
          <Link to="/" className={`${btnPrimary} mt-4 inline-block`}>
            Browse books
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {orders.map((o) => (
            <Link
              key={o.id}
              to={`/orders/${o.id}`}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-white p-4 hover:shadow-sm"
            >
              <div>
                <p className="font-semibold">{o.orderId}</p>
                <p className="text-sm text-gray-500">
                  Rented {fmtDate(o.orderDate)} · Due {fmtDate(o.dueDate)}
                </p>
                <p className="text-sm text-gray-500">
                  {o.items.reduce((s, i) => s + i.quantity, 0)} book(s)
                </p>
              </div>
              <div className="text-right">
                <p className="font-medium">{money(o.totalFee)}</p>
                <StatusBadge order={o} />
              </div>
            </Link>
          ))}
        </div>
      )}

      <Pagination
        meta={meta}
        onPage={(p) => setParams({ page: String(p) })}
      />
    </div>
  );
}