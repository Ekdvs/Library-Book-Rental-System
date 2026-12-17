import { btnOutline } from "../lib/ui.js";

export default function Pagination({ meta, onPage }) {
  if (!meta || meta.totalPages <= 1) return null;

  return (
    <div className="mt-6 flex items-center justify-center gap-3">
      <button className={btnOutline} disabled={!meta.hasPrev} onClick={() => onPage(meta.page - 1)}>
        ← Prev
      </button>
      <span className="text-sm text-gray-600">
        Page {meta.page} of {meta.totalPages} · {meta.total} total
      </span>
      <button className={btnOutline} disabled={!meta.hasNext} onClick={() => onPage(meta.page + 1)}>
        Next →
      </button>
    </div>
  );
}