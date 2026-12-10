import Link from "next/link";
import { ChevronLeftIcon, ChevronRightIcon } from "./Icons";

function buildPages(current, total) {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const pages = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);

  if (start > 2) pages.push("left-dots");
  for (let i = start; i <= end; i++) pages.push(i);
  if (end < total - 1) pages.push("right-dots");
  pages.push(total);
  return pages;
}

export default function Pagination({ page, totalPages, buildHref }) {
  if (!totalPages || totalPages <= 1) return null;
  const items = buildPages(page, totalPages);

  return (
    <nav className="pagination" aria-label="Phân trang">
      {page > 1 && (
        <Link href={buildHref(page - 1)} className="pagination__btn" aria-label="Trang trước">
          <ChevronLeftIcon size={16} />
          <span>Trước</span>
        </Link>
      )}

      {items.map((it) => {
        if (typeof it !== "number") {
          return (
            <span key={it} className="pagination__dots">
              …
            </span>
          );
        }
        return (
          <Link
            key={it}
            href={buildHref(it)}
            className={`pagination__btn ${it === page ? "pagination__btn--active" : ""}`}
            aria-current={it === page ? "page" : undefined}
          >
            {it}
          </Link>
        );
      })}

      {page < totalPages && (
        <Link href={buildHref(page + 1)} className="pagination__btn" aria-label="Trang sau">
          <span>Sau</span>
          <ChevronRightIcon size={16} />
        </Link>
      )}
    </nav>
  );
}
