import Link from "next/link";
import HeroCarousel from "../components/HeroCarousel";
import MovieCard from "../components/MovieCard";
import MovieRow from "../components/MovieRow";
import Pagination from "../components/Pagination";
import PersonalRails from "../components/PersonalRails";
import {
  CATEGORIES,
  COUNTRIES,
  GENRES,
  getByCountry,
  getByGenre,
  getHomeData,
  getList,
  search
} from "../lib/api";

export const dynamic = "force-dynamic";

const str = (v) =>
  typeof v === "string" || typeof v === "number" ? String(v).trim() : "";

const QUICK_LINKS = [
  { label: "Phim bộ", href: "/?type=phim-bo" },
  { label: "Phim lẻ", href: "/?type=phim-le" },
  { label: "Hoạt hình", href: "/?type=hoat-hinh" },
  { label: "Hành động", href: "/?genre=hanh-dong" },
  { label: "Hàn Quốc", href: "/?country=han-quoc" },
  { label: "Trung Quốc", href: "/?country=trung-quoc" },
  { label: "Âu Mỹ", href: "/?country=au-my" },
  { label: "Tình cảm", href: "/?genre=tinh-cam" },
  { label: "Kinh dị", href: "/?genre=kinh-di" },
  { label: "Viễn tưởng", href: "/?genre=vien-tuong" },
  { label: "Cổ trang", href: "/?genre=co-trang" }
];

function resolveCatalogHeading({ type, genre, country, q }) {
  if (q) return `Kết quả cho “${q}”`;
  if (genre) {
    const found = GENRES.find((g) => g.key === genre);
    return found ? `Thể loại: ${found.label}` : `Thể loại: ${genre}`;
  }
  if (country) {
    const found = COUNTRIES.find((c) => c.key === country);
    return found ? `Phim ${found.label}` : `Quốc gia: ${country}`;
  }
  const found = CATEGORIES.find((t) => t.key === type);
  return found ? found.label : "Kho phim";
}

export default async function HomePage({ searchParams }) {
  try {
    const sp = (await searchParams) || {};
    const type = str(sp.type);
    const genre = str(sp.genre);
    const country = str(sp.country);
    const q = str(sp.q || sp.keyword);
    const page = Math.max(1, Number(sp.page) || 1);

    const isCatalogMode = Boolean(type || genre || country || q || page > 1);

    // Default Personal Netflix Discovery Home
    if (!isCatalogMode) {
      const { hero, rails } = await getHomeData();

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

    // Filtered Catalog Explorer Mode
    const activeType = !genre && !country && !q ? type || "phim-moi-cap-nhat" : "";
    const data = q
      ? await search(q, page)
      : genre
      ? await getByGenre(genre, page)
      : country
      ? await getByCountry(country, page)
      : await getList(activeType, page);

    const items = Array.isArray(data?.items) ? data.items : [];
    const totalPages = Math.max(1, Number(data?.totalPages) || 1);
    const heading = resolveCatalogHeading({ type: activeType, genre, country, q });

    const buildPageHref = (targetPage) => {
      if (q) return `/?q=${encodeURIComponent(q)}&page=${targetPage}`;
      if (genre) return `/?genre=${encodeURIComponent(genre)}&page=${targetPage}`;
      if (country) return `/?country=${encodeURIComponent(country)}&page=${targetPage}`;
      return `/?type=${encodeURIComponent(activeType)}&page=${targetPage}`;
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

          <div className="filter-panel">
            <div className="filter-group">
              <span className="filter-group__label">Danh mục</span>
              <div className="filter-group__chips no-scrollbar">
                {CATEGORIES.map((c) => (
                  <Link
                    key={c.key}
                    href={`/?type=${encodeURIComponent(c.key)}`}
                    className={`pill-link ${activeType === c.key ? "pill-link--active" : ""}`}
                  >
                    {c.label}
                  </Link>
                ))}
              </div>
            </div>

            <div className="filter-group">
              <span className="filter-group__label">Thể loại</span>
              <div className="filter-group__chips no-scrollbar">
                {GENRES.map((g) => (
                  <Link
                    key={g.key}
                    href={`/?genre=${encodeURIComponent(g.key)}`}
                    className={`pill-link ${genre === g.key ? "pill-link--active" : ""}`}
                  >
                    {g.label}
                  </Link>
                ))}
              </div>
            </div>

            <div className="filter-group">
              <span className="filter-group__label">Quốc gia</span>
              <div className="filter-group__chips no-scrollbar">
                {COUNTRIES.map((c) => (
                  <Link
                    key={c.key}
                    href={`/?country=${encodeURIComponent(c.key)}`}
                    className={`pill-link ${country === c.key ? "pill-link--active" : ""}`}
                  >
                    {c.label}
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>

        {items.length === 0 ? (
          <div className="empty-state">
            <h2 className="empty-state__title">Chưa có phim phù hợp</h2>
            <p className="empty-state__desc">
              Không tải được danh sách phim cho bộ lọc này. Hãy thử chọn danh mục khác hoặc quay lại trang chủ.
            </p>
            <Link href="/" className="btn btn--primary">
              Về trang chủ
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
