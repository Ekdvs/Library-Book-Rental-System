import { useState } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import toast from "react-hot-toast";
import ErrorBox from "../components/ErrorBox.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { getErrorDetails, getErrorMessage } from "../lib/api.js";
import { btnPrimary, inputClass } from "../lib/ui.js";

export default function Register() {
  const { user, register } = useAuth();
  const location = useLocation();
  const from = location.state?.from?.pathname || "/";

  const [form, setForm] = useState({ name: "", email: "", password: "", confirm: "" });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState({ message: "", details: [] });

  if (user) return <Navigate to={from} replace />;

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  // mirrors the backend Zod rules so users get instant feedback
  const validate = () => {
    const problems = [];
    if (form.name.trim().length < 2) problems.push("Name must be at least 2 characters");
    if (form.password.length < 8) problems.push("Password must be at least 8 characters");
    if (!/[A-Za-z]/.test(form.password)) problems.push("Password must contain a letter");
    if (!/\d/.test(form.password)) problems.push("Password must contain a number");
    if (form.password !== form.confirm) problems.push("Passwords do not match");
    return problems;
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    const problems = validate();
    if (problems.length) {
      setError({ message: "Please fix the following:", details: problems });
      return;
    }

    setSubmitting(true);
    setError({ message: "", details: [] });
    try {
      await register(form.name.trim(), form.email, form.password);
      toast.success("Account created. You're logged in!");
    } catch (err) {
      setError({ message: getErrorMessage(err), details: getErrorDetails(err) });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-sm">
      <h1 className="mb-4 text-2xl font-bold">Create account</h1>
      <form onSubmit={onSubmit} className="space-y-4 rounded-xl border bg-white p-5">
        <ErrorBox message={error.message} details={error.details} />

        <div>
          <label className="mb-1 block text-sm font-medium">Name</label>
          <input className={inputClass} name="name" required value={form.name} onChange={onChange} />
        </div>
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
          <p className="mt-1 text-xs text-gray-500">At least 8 characters, with a letter and a number.</p>
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium">Confirm password</label>
          <input
            className={inputClass}
            type="password"
            name="confirm"
            required
            value={form.confirm}
            onChange={onChange}
          />
        </div>

        <button className={`${btnPrimary} w-full`} disabled={submitting}>
          {submitting ? "Creating…" : "Register"}
        </button>

        <p className="text-center text-sm text-gray-600">
          Already have an account?{" "}
          <Link to="/login" state={location.state} className="text-indigo-600 hover:underline">
            Log in
          </Link>
        </p>
      </form>
    </div>
  );
}