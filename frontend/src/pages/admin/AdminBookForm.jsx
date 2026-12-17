import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import ErrorBox from "../../components/ErrorBox.jsx";
import Spinner from "../../components/Spinner.jsx";
import { api, coverSrc, getErrorDetails, getErrorMessage, unwrap } from "../../lib/api.js";
import { CATEGORIES, FORMATS } from "../../lib/constants.js";
import { btnPrimary, inputClass } from "../../lib/ui.js";

const EMPTY = {
  title: "",
  author: "",
  description: "",
  category: CATEGORIES[0],
  formats: [],
  availableCopies: 1,
};
const ALLOWED = ["image/jpeg", "image/png", "image/webp", "image/gif"];
const MAX_BYTES = 2 * 1024 * 1024;

export default function AdminBookForm() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [form, setForm] = useState(EMPTY);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState("");
  const [currentCover, setCurrentCover] = useState("");
  const [loading, setLoading] = useState(isEdit);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState({ message: "", details: [] });

  // Edit mode: load the book
  useEffect(() => {
    if (!isEdit) return;
    let ignore = false;
    api
      .get(`/books/${id}`)
      .then((res) => {
        if (ignore) return;
        const b = unwrap(res).book;
        setForm({
          title: b.title,
          author: b.author,
          description: b.description,
          category: b.category,
          formats: b.formats,
          availableCopies: b.availableCopies,
        });
        setCurrentCover(coverSrc(b));
      })
      .catch((err) => !ignore && setError({ message: getErrorMessage(err), details: [] }))
      .finally(() => !ignore && setLoading(false));
    return () => {
      ignore = true;
    };
  }, [id, isEdit]);

  // Preview of the newly chosen file
  useEffect(() => {
    if (!file) {
      setPreview("");
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const toggleFormat = (f) =>
    setForm((prev) => ({
      ...prev,
      formats: prev.formats.includes(f) ? prev.formats.filter((x) => x !== f) : [...prev.formats, f],
    }));

  const onFile = (e) => {
    const f = e.target.files?.[0];
    if (!f) return setFile(null);
    if (!ALLOWED.includes(f.type)) {
      e.target.value = "";
      return setError({ message: "Cover must be a JPEG, PNG, WEBP or GIF image", details: [] });
    }
    if (f.size > MAX_BYTES) {
      e.target.value = "";
      return setError({ message: "Cover image must be 2MB or smaller", details: [] });
    }
    setError({ message: "", details: [] });
    setFile(f);
  };

  const onSubmit = async (e) => {
    e.preventDefault();

    const problems = [];
    if (form.formats.length === 0) problems.push("Select at least one format");
    if (!isEdit && !file) problems.push("A cover image is required");
    if (problems.length) return setError({ message: "Please fix the following:", details: problems });

    // multipart/form-data: required for the file upload
    const fd = new FormData();
    fd.append("title", form.title.trim());
    fd.append("author", form.author.trim());
    fd.append("description", form.description.trim());
    fd.append("category", form.category);
    fd.append("formats", form.formats.join(","));
    fd.append("availableCopies", String(form.availableCopies));
    if (file) fd.append("cover", file);

    setSubmitting(true);
    setError({ message: "", details: [] });
    try {
      if (isEdit) await api.put(`/books/${id}`, fd);
      else await api.post("/books", fd);
      toast.success(isEdit ? "Book updated" : "Book created");
      navigate("/admin/books");
    } catch (err) {
      setError({ message: getErrorMessage(err), details: getErrorDetails(err) });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <Spinner />;

  const shownCover = preview || currentCover;

  return (
    <div className="mx-auto max-w-3xl">
      <h2 className="mb-4 text-xl font-bold">{isEdit ? "Edit book" : "Add new book"}</h2>

      <form onSubmit={onSubmit} className="space-y-4 rounded-xl border bg-white p-5">
        <ErrorBox message={error.message} details={error.details} />

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-medium">Title</label>
            <input className={inputClass} name="title" required maxLength={200} value={form.title} onChange={onChange} />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Author</label>
            <input className={inputClass} name="author" required maxLength={120} value={form.author} onChange={onChange} />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium">Description</label>
          <textarea
            className={inputClass}
            name="description"
            rows={4}
            required
            maxLength={2000}
            value={form.description}
            onChange={onChange}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-medium">Category</label>
            <select className={inputClass} name="category" value={form.category} onChange={onChange}>
              {CATEGORIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Available copies</label>
            <input
              className={inputClass}
              type="number"
              name="availableCopies"
              min={0}
              step={1}
              required
              value={form.availableCopies}
              onChange={onChange}
            />
          </div>
        </div>

        <div>
          <p className="mb-1 text-sm font-medium">Formats</p>
          <div className="flex flex-wrap gap-4">
            {FORMATS.map((f) => (
              <label key={f} className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={form.formats.includes(f)} onChange={() => toggleFormat(f)} />
                {f}
              </label>
            ))}
          </div>
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium">
            Cover image {isEdit && <span className="font-normal text-gray-500">(leave empty to keep current)</span>}
          </label>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            onChange={onFile}
            className="block w-full text-sm file:mr-3 file:rounded-md file:border-0 file:bg-indigo-50 file:px-3 file:py-2 file:text-indigo-700"
          />
          <p className="mt-1 text-xs text-gray-500">JPEG, PNG, WEBP or GIF, up to 2MB.</p>
          {shownCover && (
            <img src={shownCover} alt="Cover preview" className="mt-3 h-48 rounded-lg border object-cover" />
          )}
        </div>

        <div className="flex gap-3 pt-2">
          <button className={btnPrimary} disabled={submitting}>
            {submitting ? "Saving…" : isEdit ? "Save changes" : "Create book"}
          </button>
          <Link to="/admin/books" className="rounded-md border px-4 py-2 text-sm hover:bg-gray-100">
            Cancel
          </Link>
        </div>
      </form>
    </div>
  );
}