import { NavLink, Outlet } from "react-router-dom";

const tab = ({ isActive }) =>
  `rounded-md px-3 py-2 text-sm font-medium ${
    isActive ? "bg-indigo-600 text-white" : "bg-white text-gray-700 border hover:bg-gray-100"
  }`;

export default function AdminLayout() {
  return (
    <div>
      <h1 className="mb-4 text-2xl font-bold">Admin panel</h1>
      <nav className="mb-6 flex flex-wrap gap-2">
        <NavLink to="/admin" end className={tab}>
          Dashboard
        </NavLink>
        <NavLink to="/admin/books" end className={tab}>
          Manage books
        </NavLink>
        <NavLink to="/admin/books/new" className={tab}>
          + Add book
        </NavLink>
        <NavLink to="/admin/orders" className={tab}>
          All orders
        </NavLink>
      </nav>
      <Outlet />
    </div>
  );
}