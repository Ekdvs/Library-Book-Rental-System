import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import BookCard from "../components/BookCard.jsx";
import ErrorBox from "../components/ErrorBox.jsx";
import Pagination from "../components/Pagination.jsx";
import Spinner from "../components/Spinner.jsx";
import { api, getErrorMessage, unwrap } from "../lib/api.js";
import { CATEGORIES, FORMATS } from "../lib/constants.js";
import { btnOutline, inputClass } from "../lib/ui.js";

const LIMIT = 8;

export default function Books() {
  const [params, setParams] = useSearchParams();
  const [books, setBooks] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const search = params.get("search") || "";
  const category = params.get("category") || "";
  const format = params.get("format") || "";
  const availability = params.get("availability") || "all";
  const sort = params.get("sort") || "title";
  const page = Number(params.get("page")) || 1;

  const [searchText, setSearchText] = useState(search);

  // Update one URL param; any filter change goes back to page 1
  const setParam = (key, value) =>
    setParams((prev) => {
      const next = new URLSearchParams(prev);
      if (value) next.set(key, value);
      else next.delete(key);
      if (key !== "page") next.delete("page");
      return next;
    });

  // Debounce the search box (400ms)
  useEffect(() => {
    const t = setTimeout(() => {
      if (searchText.trim() !== search) setParam("search", searchText.trim());
    }, 400);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchText]);

  // Fetch whenever any filter changes
  useEffect(() => {
    let ignore = false;
    setLoading(true);
    setError("");

    api
      .get("/books", {
        params: {
          search: search || undefined,
          category: category || undefined,
          format: format || undefined,
          availability,
          sort,
          page,
          limit: LIMIT,
        },
      })
      .then((res) => {
        if (ignore) return;
        setBooks(unwrap(res));
        setMeta(res.data.meta);
      })
      .catch((err) => {
        if (ignore) return;
        // backend answers 404 when nothing matches -> show the empty state
        if (err.response?.status === 404) {
          setBooks([]);
          setMeta(null);
        } else {
          setError(getErrorMessage(err));
        }
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [search, category, format, availability, sort, page]);

  const clearFilters = () => {
    setSearchText("");
    setParams({});
  };

  return (
    <div>
      <h1 className="mb-4 text-2xl font-bold">Browse books</h1>

      <div className="mb-6 grid gap-3 rounded-xl border bg-white p-4 sm:grid-cols-2 lg:grid-cols-6">
        <input
          className={`${inputClass} lg:col-span-2`}
          placeholder="Search title, author, description…"
          value={searchText}
          onChange={(e) => setSearchText(e.target.value)}
        />

        <select className={inputClass} value={category} onChange={(e) => setParam("category", e.target.value)}>
          <option value="">All categories</option>
          {CATEGORIES.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>

        <select className={inputClass} value={format} onChange={(e) => setParam("format", e.target.value)}>
          <option value="">All formats</option>
          {FORMATS.map((f) => (
            <option key={f}>{f}</option>
          ))}
        </select>

        <select
          className={inputClass}
          value={availability}
          onChange={(e) => setParam("availability", e.target.value === "all" ? "" : e.target.value)}
        >
          <option value="all">All books</option>
          <option value="available">Available only</option>
        </select>

        <select className={inputClass} value={sort} onChange={(e) => setParam("sort", e.target.value === "title" ? "" : e.target.value)}>
          <option value="title">Title A–Z</option>
          <option value="-title">Title Z–A</option>
          <option value="author">Author A–Z</option>
          <option value="-author">Author Z–A</option>
          <option value="newest">Newest</option>
        </select>
      </div>

      <ErrorBox message={error} />

      {loading ? (
        <Spinner />
      ) : books.length === 0 && !error ? (
        <div className="py-16 text-center text-gray-600">
          <p>No books found.</p>
          <button className={`${btnOutline} mt-3`} onClick={clearFilters}>
            Clear filters
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
            {books.map((b) => (
              <BookCard key={b.id} book={b} />
            ))}
          </div>
          <Pagination meta={meta} onPage={(p) => setParam("page", String(p))} />
        </>
      )}
    </div>
  );
}