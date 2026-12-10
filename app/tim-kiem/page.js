import MovieCard from "../../components/MovieCard";
import Pagination from "../../components/Pagination";
import SearchClient from "../../components/SearchClient";
import { search } from "../../lib/api";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Tìm kiếm phim"
};

export default async function SearchPage({ searchParams }) {
  const sp = (await searchParams) || {};
  const keyword = String(sp?.keyword || sp?.q || "").trim();
  const page = Math.max(1, parseInt(sp?.page || "1", 10) || 1);

  const { items, totalPages } =
    keyword.length >= 2
      ? await search(keyword, page)
      : { items: [], totalPages: 1 };

  const buildHref = (p) =>
    `/tim-kiem?keyword=${encodeURIComponent(keyword)}&page=${p}`;

  return (
    <main className="container page-offset">
      <div className="catalog-title-row">
        <div>
          <h1 className="page-title">Tìm kiếm phim</h1>
          <p className="page-subtitle">
            Tìm nhanh phim bộ, phim lẻ, hoạt hình theo tên tiếng Việt hoặc tên gốc
          </p>
        </div>
      </div>

      <SearchClient initialKeyword={keyword} />

      {keyword.length >= 2 && items.length === 0 && (
        <div className="empty-state">
          <h2 className="empty-state__title">Không tìm thấy “{keyword}”</h2>
          <p className="empty-state__desc">
            Thử rút gọn từ khóa, gõ không dấu hoặc tìm bằng tên tiếng Anh của bộ phim.
          </p>
        </div>
      )}

      {items.length > 0 && (
        <>
          <div className="rail__head" style={{ marginTop: 8 }}>
            <div className="rail__title-wrap">
              <span className="rail__accent" aria-hidden="true" />
              <h2 className="rail__title">
                Kết quả cho “{keyword}” ({items.length})
              </h2>
            </div>
          </div>

          <div className="mgrid">
            {items.map((m, idx) => (
              <MovieCard key={m.slug || idx} item={m} />
            ))}
          </div>

          <Pagination page={page} totalPages={totalPages} buildHref={buildHref} />
        </>
      )}
    </main>
  );
}
