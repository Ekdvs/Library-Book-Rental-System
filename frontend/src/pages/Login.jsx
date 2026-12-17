import { useState } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import toast from "react-hot-toast";
import ErrorBox from "../components/ErrorBox.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { getErrorDetails, getErrorMessage } from "../lib/api.js";
import { btnPrimary, inputClass } from "../lib/ui.js";

export default function Login() {
  const { user, login } = useAuth();
  const location = useLocation();
  const from = location.state?.from?.pathname || "/";

  const [form, setForm] = useState({ email: "", password: "" });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState({ message: "", details: [] });

  // once login() sets the user, this redirects automatically
  if (user) return <Navigate to={from} replace />;

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const onSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError({ message: "", details: [] });
    try {
      await login(form.email, form.password);
      toast.success("Welcome back!");
    } catch (err) {
      setError({ message: getErrorMessage(err), details: getErrorDetails(err) });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-sm">
      <h1 className="mb-4 text-2xl font-bold">Log in</h1>
      <form onSubmit={onSubmit} className="space-y-4 rounded-xl border bg-white p-5">
        <ErrorBox message={error.message} details={error.details} />

        <div>
          <label className="mb-1 block text-sm font-medium">Email</label>
          <input className={inputClass} type="email" name="email" required value={form.email} onChange={onChange} />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium">Password</label>
          <input
            className={inputClass}
            type="password"
            name="password"
            required
            value={form.password}
            onChange={onChange}
          />
        </div>

        <button className={`${btnPrimary} w-full`} disabled={submitting}>
          {submitting ? "Logging in…" : "Log in"}
        </button>

        <p className="text-center text-sm text-gray-600">
          No account?{" "}
          <Link to="/register" state={location.state} className="text-indigo-600 hover:underline">
            Register
          </Link>
        </p>
        <p className="text-center text-xs text-gray-400">Demo: demo@library.com / Demo1234</p>
      </form>
    </div>
  );
}