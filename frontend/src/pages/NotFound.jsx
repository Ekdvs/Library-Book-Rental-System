import { Link } from "react-router-dom";
import { btnPrimary } from "../lib/ui.js";

export default function NotFound() {
  return (
    <div className="py-20 text-center">
      <h1 className="text-4xl font-bold">404</h1>
      <p className="mt-2 text-gray-600">That page doesn't exist.</p>
      <Link to="/" className={`${btnPrimary} mt-4 inline-block`}>
        Back to books
      </Link>
    </div>
  );
}