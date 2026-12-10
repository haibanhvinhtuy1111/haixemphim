import Link from "next/link";
import CatalogFilters from "../components/CatalogFilters";
import HeroCarousel from "../components/HeroCarousel";
import MovieCard from "../components/MovieCard";
import MovieRow from "../components/MovieRow";
import Pagination from "../components/Pagination";
import PersonalRails from "../components/PersonalRails";
import TopTenRow from "../components/TopTenRow";
import {
  CATEGORIES,
  COUNTRIES,
  GENRES,
  getFilteredMovies,
  getHomeData,
  search
} from "../lib/api";

export const dynamic = "force-dynamic";

const str = (v) =>
  typeof v === "string" || typeof v === "number" ? String(v).trim() : "";

const QUICK_LINKS = [
  { label: "Phim bộ", href: "/?type=phim-bo" },
  { label: "Phim lẻ", href: "/?type=phim-le" },
  { label: "Hoạt hình", href: "/?type=hoat-hinh" },
  { label: "Top điểm cao", href: "/?type=phim-moi-cap-nhat&sort=tmdb" },
  { label: "Năm 2026", href: "/?year=2026" },
  { label: "Hành động", href: "/?genre=hanh-dong" },
  { label: "Hàn Quốc", href: "/?country=han-quoc" },
  { label: "Trung Quốc", href: "/?country=trung-quoc" },
  { label: "Âu Mỹ", href: "/?country=au-my" },
  { label: "Tình cảm", href: "/?genre=tinh-cam" },
  { label: "Kinh dị", href: "/?genre=kinh-di" },
  { label: "Viễn tưởng", href: "/?genre=vien-tuong" }
];

function resolveCatalogHeading({ type, genre, country, year, q }) {
  if (q) return `Kết quả cho “${q}”`;
  const parts = [];
  if (type) {
    const found = CATEGORIES.find((t) => t.key === type);
    if (found) parts.push(found.label);
  }
  if (genre) {
    const found = GENRES.find((g) => g.key === genre);
    parts.push(found ? found.label : genre);
  }
  if (country) {
    const found = COUNTRIES.find((c) => c.key === country);
    parts.push(found ? found.label : country);
  }
  if (year) {
    parts.push(`Năm ${year}`);
  }
  return parts.length > 0 ? parts.join(" · ") : "Kho phim";
}

export default async function HomePage({ searchParams }) {
  try {
    const sp = (await searchParams) || {};
    const type = str(sp.type);
    const genre = str(sp.genre);
    const country = str(sp.country);
    const year = str(sp.year);
    const sort = str(sp.sort) || "newest";
    const q = str(sp.q || sp.keyword);
    const page = Math.max(1, Number(sp.page) || 1);

    const isCatalogMode = Boolean(
      type || genre || country || year || sort !== "newest" || q || page > 1
    );

    // Default Personal Netflix Discovery Home
    if (!isCatalogMode) {
      const { hero, topTen, rails } = await getHomeData();

      return (
        <main>
          <HeroCarousel items={hero} />

          <div className="container">
            <div className="quick-strip" aria-label="Khám phá nhanh">
              <div className="quick-strip__scroll no-scrollbar">
                {QUICK_LINKS.map((item) => (
                  <Link key={item.href} href={item.href} className="pill-link">
                    {item.label}
                  </Link>
                ))}
              </div>
            </div>

            <div className="home-sections">
              <PersonalRails />

              <TopTenRow items={topTen} />

              {rails.length === 0 ? (
                <div className="notice">
                  Chưa tải được danh sách phim từ máy chủ. Vui lòng thử tải lại sau ít phút.
                </div>
              ) : (
                rails.map((rail) => (
                  <MovieRow
                    key={rail.id}
                    title={rail.title}
                    href={rail.href}
                    items={rail.items}
                  />
                ))
              )}
            </div>
          </div>
        </main>
      );
    }

    // Filtered Catalog Explorer Mode (Multi-Filter + Sorting)
    const data = q
      ? await search(q, page)
      : await getFilteredMovies({ type, genre, country, year, sort, page });

    const items = Array.isArray(data?.items) ? data.items : [];
    const totalPages = Math.max(1, Number(data?.totalPages) || 1);
    const heading = resolveCatalogHeading({ type, genre, country, year, q });

    const buildPageHref = (targetPage) => {
      const params = new URLSearchParams();
      if (q) {
        params.set("q", q);
      } else {
        if (type) params.set("type", type);
        if (genre) params.set("genre", genre);
        if (country) params.set("country", country);
        if (year) params.set("year", year);
        if (sort && sort !== "newest") params.set("sort", sort);
      }
      params.set("page", String(targetPage));
      return `/?${params.toString()}`;
    };

    return (
      <main className="container page-offset">
        <div className="catalog-header">
          <div className="catalog-title-row">
            <div>
              <h1 className="page-title">{heading}</h1>
              <p className="page-subtitle">
                Trang {page} / {totalPages}
                {items.length > 0 ? ` · ${items.length} phim trên trang này` : ""}
              </p>
            </div>
            <Link href="/" className="btn btn--ghost btn--sm">
              ← Trang chủ
            </Link>
          </div>

          <CatalogFilters
            type={type}
            genre={genre}
            country={country}
            year={year}
            sort={sort}
          />
        </div>

        {items.length === 0 ? (
          <div className="empty-state">
            <h2 className="empty-state__title">Chưa có phim phù hợp</h2>
            <p className="empty-state__desc">
              Không tìm thấy phim nào khớp tổ hợp bộ lọc này. Hãy thử bỏ bớt điều kiện hoặc chọn năm khác.
            </p>
            <Link href="/?type=phim-moi-cap-nhat" className="btn btn--primary">
              Xem tất cả phim mới
            </Link>
          </div>
        ) : (
          <>
            <div className="mgrid">
              {items.map((it, idx) => (
                <MovieCard key={it._id || it.slug || idx} item={it} />
              ))}
            </div>

            <Pagination page={page} totalPages={totalPages} buildHref={buildPageHref} />
          </>
        )}
      </main>
    );
  } catch (err) {
    return (
      <main className="container page-offset">
        <h1 className="page-title">HAIXEMPHIM</h1>
        <div className="notice" style={{ marginTop: 16 }}>
          Đã xảy ra lỗi khi tải trang: {String(err?.message || err)}
        </div>
      </main>
    );
  }
}
