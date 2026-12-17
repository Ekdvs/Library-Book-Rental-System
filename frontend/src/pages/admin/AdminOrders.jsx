import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import ErrorBox from "../../components/ErrorBox.jsx";
import Pagination from "../../components/Pagination.jsx";
import Spinner from "../../components/Spinner.jsx";
import { api, getErrorMessage, unwrap } from "../../lib/api.js";
import { fmtDate, money } from "../../lib/format.js";
import { inputClass } from "../../lib/ui.js";
import { StatusBadge } from "../Orders.jsx";

export default function AdminOrders() {
  const [params, setParams] = useSearchParams();
  const page = Number(params.get("page")) || 1;
  const status = params.get("status") || "";

  const [orders, setOrders] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let ignore = false;
    setLoading(true);
    setError("");
    api
      .get("/orders/admin/all", { params: { page, limit: 10, status: status || undefined } })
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
  }, [page, status]);

  const setStatus = (value) => setParams(value ? { status: value } : {});

  return (
    <div>
      <div className="mb-4">
        <select className={`${inputClass} w-48`} value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All statuses</option>
          <option value="rented">Rented</option>
          <option value="returned">Returned</option>
        </select>
      </div>

      <ErrorBox message={error} />

      {loading ? (
        <Spinner />
      ) : orders.length === 0 ? (
        <p className="py-12 text-center text-gray-600">No orders found.</p>
      ) : (
        <div className="overflow-x-auto rounded-xl border bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b bg-gray-50 text-gray-500">
              <tr>
                <th className="p-3">Order</th>
                <th>Customer</th>
                <th>Rented</th>
                <th>Due</th>
                <th className="text-center">Books</th>
                <th className="text-right">Total</th>
                <th className="pr-3 text-right">Status</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id} className="border-b last:border-0">
                  <td className="p-3">
                    <Link to={`/orders/${o.id}`} className="font-medium text-indigo-600 hover:underline">
                      {o.orderId}
                    </Link>
                  </td>
                  <td>
                    <p>{o.user?.name ?? "Deleted user"}</p>
                    <p className="text-xs text-gray-500">{o.user?.email}</p>
                  </td>
                  <td>{fmtDate(o.orderDate)}</td>
                  <td>{fmtDate(o.dueDate)}</td>
                  <td className="text-center">{o.items.reduce((s, i) => s + i.quantity, 0)}</td>
                  <td className="text-right">{money(o.totalFee)}</td>
                  <td className="pr-3 text-right">
                    <StatusBadge order={o} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Pagination meta={meta} onPage={(p) => setParams({ ...(status && { status }), page: String(p) })} />
    </div>
  );
}