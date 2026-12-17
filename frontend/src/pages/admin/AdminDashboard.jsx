import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Spinner from "../../components/Spinner.jsx";
import { api } from "../../lib/api.js";

// total from the pagination meta; the backend answers 404 when a list is empty
async function count(path, params) {
  try {
    const res = await api.get(path, { params: { ...params, limit: 1 } });
    return res.data.meta?.total ?? 0;
  } catch (err) {
    if (err.response?.status === 404) return 0;
    throw err;
  }
}

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);

  useEffect(() => {
    Promise.all([
      count("/books"),
      count("/books", { availability: "available" }),
      count("/orders/admin/all"),
      count("/orders/admin/all", { status: "rented" }),
    ])
      .then(([books, available, orders, active]) =>
        setStats({ books, outOfStock: books - available, orders, active })
      )
      .catch(() => setStats({ books: 0, outOfStock: 0, orders: 0, active: 0 }));
  }, []);

  if (!stats) return <Spinner />;

  const cards = [
    { label: "Total books", value: stats.books, to: "/admin/books" },
    { label: "Out of stock", value: stats.outOfStock, to: "/admin/books" },
    { label: "Total orders", value: stats.orders, to: "/admin/orders" },
    { label: "Active rentals", value: stats.active, to: "/admin/orders" },
  ];

  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {cards.map((c) => (
        <Link key={c.label} to={c.to} className="rounded-xl border bg-white p-5 hover:shadow-sm">
          <p className="text-sm text-gray-500">{c.label}</p>
          <p className="mt-1 text-3xl font-bold">{c.value}</p>
        </Link>
      ))}
    </div>
  );
}