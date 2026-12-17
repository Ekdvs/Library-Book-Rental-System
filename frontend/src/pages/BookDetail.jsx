import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import ErrorBox from "../components/ErrorBox.jsx";
import Spinner from "../components/Spinner.jsx";
import { useCart } from "../context/CartContext.jsx";
import { api, coverSrc, getErrorMessage, unwrap } from "../lib/api.js";
import { MAX_QTY_PER_ITEM } from "../lib/constants.js";
import { btnOutline, btnPrimary } from "../lib/ui.js";

export default function BookDetail() {
  const { id } = useParams();
  const { addToCart } = useCart();

  const [book, setBook] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [format, setFormat] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(false);

  useEffect(() => {
    let ignore = false;
    setLoading(true);
    setError("");
    setAdded(false);

    api
      .get(`/books/${id}`)
      .then((res) => {
        if (ignore) return;
        const b = unwrap(res).book;
        setBook(b);
        setFormat(b.formats[0]);
        setQuantity(1);
      })
      .catch((err) => !ignore && setError(getErrorMessage(err)))
      .finally(() => !ignore && setLoading(false));

    return () => {
      ignore = true;
    };
  }, [id]);

  if (loading) return <Spinner />;
  if (error) return <ErrorBox message={error} />;
  if (!book) return null;

  const available = book.availableCopies > 0;
  const max = Math.min(MAX_QTY_PER_ITEM, book.availableCopies);

  const handleAdd = async () => {
    setAdding(true);
    const ok = await addToCart(book.id, format, quantity);
    setAdding(false);
    if (ok) setAdded(true);
  };

  return (
    <div>
      <Link to="/" className="text-sm text-indigo-600 hover:underline">
        ← Back to books
      </Link>

      <div className="mt-4 grid gap-8 md:grid-cols-3">
        <img
          src={coverSrc(book)}
          alt={book.title}
          className="aspect-[2/3] w-full max-w-xs rounded-xl border object-cover shadow-sm"
        />

        <div className="md:col-span-2">
          <span className="text-sm font-medium text-indigo-600">{book.category}</span>
          <h1 className="mt-1 text-3xl font-bold">{book.title}</h1>
          <p className="mt-1 text-gray-600">by {book.author}</p>

          <p className="mt-4 leading-relaxed text-gray-700">{book.description}</p>

          <p className="mt-4 text-sm">
            {available ? (
              <span className="rounded-full bg-green-100 px-3 py-1 font-medium text-green-700">
                {book.availableCopies} copies available
              </span>
            ) : (
              <span className="rounded-full bg-red-100 px-3 py-1 font-medium text-red-700">
                Out of stock
              </span>
            )}
          </p>

          <div className="mt-6 space-y-4 rounded-xl border bg-white p-4">
            <div>
              <p className="mb-2 text-sm font-medium">Format</p>
              <div className="flex flex-wrap gap-2">
                {book.formats.map((f) => (
                  <label
                    key={f}
                    className={`cursor-pointer rounded-md border px-3 py-1.5 text-sm ${
                      format === f ? "border-indigo-600 bg-indigo-50 text-indigo-700" : "hover:bg-gray-50"
                    }`}
                  >
                    <input
                      type="radio"
                      name="format"
                      value={f}
                      checked={format === f}
                      onChange={() => setFormat(f)}
                      className="sr-only"
                    />
                    {f}
                  </label>
                ))}
              </div>
            </div>

            <div>
              <p className="mb-2 text-sm font-medium">Quantity</p>
              <div className="flex items-center gap-2">
                <button className={btnOutline} disabled={quantity <= 1} onClick={() => setQuantity((q) => q - 1)}>
                  −
                </button>
                <span className="w-8 text-center">{quantity}</span>
                <button className={btnOutline} disabled={quantity >= max} onClick={() => setQuantity((q) => q + 1)}>
                  +
                </button>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button className={btnPrimary} disabled={!available || adding} onClick={handleAdd}>
                {!available ? "Out of stock" : adding ? "Adding…" : "Add to rental cart"}
              </button>
              {added && (
                <Link to="/cart" className="text-sm text-indigo-600 hover:underline">
                  View cart →
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}