import { Link, NavLink, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { useAuth } from "../context/AuthContext.jsx";
import { useCart } from "../context/CartContext.jsx";

const linkClass = ({ isActive }) =>
    `rounded-md px-3 py-2 text-sm font-medium ${isActive ? "bg-indigo-100 text-indigo-700" : "text-gray-600 hover:bg-gray-100"
    }`;

export default function Navbar() {
    const { user, logout } = useAuth();
    const { cart } = useCart();
    const navigate = useNavigate();

    const handleLogout = async () => {
        await logout();
        toast.success("Logged out");
        navigate("/");
    };

    return (
        <header className="sticky top-0 z-10 border-b bg-white">
            <nav className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
                <Link to="/" className="text-lg font-bold text-indigo-600">
                    📚 Library Rental
                </Link>

                <div className="flex items-center gap-1">
                    <NavLink to="/" end className={linkClass}>
                        Books
                    </NavLink>

                    <NavLink to="/cart" className={linkClass}>
                        Cart
                        {cart.totalItems > 0 && (
                            <span className="ml-1 rounded-full bg-indigo-600 px-2 py-0.5 text-xs text-white">
                                {cart.totalItems}
                            </span>
                        )}
                    </NavLink>

                    {user ? (
                        <>
                            <NavLink to="/orders" className={linkClass}>
                                My rentals
                            </NavLink>
                            {user.role === "admin" && (
                                <NavLink to="/admin" className={linkClass}>
                                    Admin
                                </NavLink>
                            )}
                            <span className="ml-2 hidden text-sm text-gray-500 sm:inline">Hi, {user.name}</span>
                            <button
                                onClick={handleLogout}
                                className="ml-2 rounded-md border px-3 py-1.5 text-sm hover:bg-gray-100"
                            >
                                Logout
                            </button>
                        </>
                    ) : (
                        <>
                            <NavLink to="/login" className={linkClass}>
                                Login
                            </NavLink>
                            <Link
                                to="/register"
                                className="ml-1 rounded-md bg-indigo-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-indigo-700"
                            >
                                Register
                            </Link>
                        </>
                    )}
                </div>
            </nav>
        </header>
    );
}