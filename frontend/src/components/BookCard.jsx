import { Link } from "react-router-dom";
import { coverSrc } from "../lib/api.js";

export default function BookCard({ book }) {
  const available = book.availableCopies > 0;

  return (
    <Link
      to={`/books/${book.id}`}
      className="group flex flex-col overflow-hidden rounded-xl border bg-white shadow-sm transition hover:shadow-md"
    >
      <div className="aspect-[2/3] bg-gray-100">
        <img
          src={coverSrc(book)}
          alt={book.title}
          loading="lazy"
          className="h-full w-full object-cover"
        />
      </div>

      <div className="flex flex-1 flex-col gap-1 p-3">
        <span className="text-xs font-medium text-indigo-600">{book.category}</span>
        <h3 className="line-clamp-2 font-semibold group-hover:text-indigo-700">{book.title}</h3>
        <p className="text-sm text-gray-500">{book.author}</p>

        <div className="mt-auto flex items-center justify-between pt-2 text-xs">
          <span className="text-gray-500">{book.formats.join(" · ")}</span>
          <span
            className={`rounded-full px-2 py-0.5 font-medium ${
              available ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"
            }`}
          >
            {available ? `${book.availableCopies} available` : "Out of stock"}
          </span>
        </div>
      </div>
    </Link>
  );
}