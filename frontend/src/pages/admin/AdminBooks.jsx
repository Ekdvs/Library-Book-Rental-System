import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import ErrorBox from "../../components/ErrorBox.jsx";
import Pagination from "../../components/Pagination.jsx";
import Spinner from "../../components/Spinner.jsx";
import { api, coverSrc, getErrorMessage, unwrap } from "../../lib/api.js";
import { btnOutline, btnPrimary, inputClass } from "../../lib/ui.js";

const LIMIT = 10;

export default function AdminBooks() {
  const [params, setParams] = useSearchParams();
  const page = Number(params.get("page")) || 1;
  const search = params.get("search") || "";

  const [searchText, setSearchText] = useState(search);
  const [books, setBooks] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let ignore = false;
    setLoading(true);
    setError("");

    api
      .get("/books", { params: { search: search || undefined, page, limit: LIMIT } })
      .then((res) => {
        if (ignore) return;
        setBooks(unwrap(res));
        setMeta(res.data.meta);
      })
      .catch((err) => {
        if (ignore) return;
        if (err.response?.status === 404) {
          // empty result, or the last book on a page was deleted
          if (page > 1) setParams({ ...(search && { search }), page: String(page - 1) });
          setBooks([]);
          setMeta(null);
        } else setError(getErrorMessage(err));
      })
      .finally(() => !ignore && setLoading(false));

    return () => {
      ignore = true;
    };
  }, [page, search, reloadKey, setParams]);

  const onSearch = (e) => {
    e.preventDefault();
    setParams(searchText.trim() ? { search: searchText.trim() } : {});
  };

  const remove = async (book) => {
    if (!window.confirm(`Delete "${book.title}"? This also removes it from all carts.`)) return;
    try {
      await api.delete(`/books/${book.id}`);
      toast.success("Book deleted");
      setReloadKey((k) => k + 1);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <form onSubmit={onSearch} className="flex gap-2">
          <input
            className={`${inputClass} w-64`}
            placeholder="Search books…"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
          />
          <button className={btnOutline}>Search</button>
        </form>
        <Link to="/admin/books/new" className={btnPrimary}>
          + Add book
        </Link>
      </div>

      <ErrorBox message={error} />

      {loading ? (
        <Spinner />
      ) : books.length === 0 ? (
        <p className="py-12 text-center text-gray-600">No books found.</p>
      ) : (
        <>
          <div className="overflow-x-auto rounded-xl border bg-white">
            <table className="w-full text-left text-sm">
              <thead className="border-b bg-gray-50 text-gray-500">
                <tr>
                  <th className="p-3">Cover</th>
                  <th>Title / Author</th>
                  <th>Category</th>
                  <th>Formats</th>
                  <th className="text-center">Copies</th>
                  <th className="pr-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {books.map((b) => (
                  <tr key={b.id} className="border-b last:border-0">
                    <td className="p-3">
                      <img src={coverSrc(b)} alt="" className="h-16 w-11 rounded object-cover" />
                    </td>
                    <td>
                      <p className="font-medium">{b.title}</p>
                      <p className="text-xs text-gray-500">{b.author}</p>
                    </td>
                    <td>{b.category}</td>
                    <td>{b.formats.join(", ")}</td>
                    <td className="text-center">
                      <span className={b.availableCopies === 0 ? "font-medium text-red-600" : ""}>
                        {b.availableCopies}
                      </span>
                    </td>
                    <td className="space-x-2 pr-3 text-right">
                      <Link to={`/admin/books/${b.id}/edit`} className={btnOutline}>
                        Edit
                      </Link>
                      <button
                        onClick={() => remove(b)}
                        className="rounded-md border border-red-200 px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <Pagination
            meta={meta}
            onPage={(p) => setParams({ ...(search && { search }), page: String(p) })}
          />
        </>
      )}
    </div>
  );
}