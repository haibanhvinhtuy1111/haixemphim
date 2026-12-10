import Link from "next/link";
import FavoriteButton from "../../../components/FavoriteButton";
import { ChevronRightIcon, StarIcon } from "../../../components/Icons";
import MovieRow from "../../../components/MovieRow";
import Player from "../../../components/Player";
import { getList, getMovieBrief, getMovieFast, img } from "../../../lib/api";

export const dynamic = "force-dynamic";

const str = (v) =>
  typeof v === "string" || typeof v === "number" ? String(v).trim() : "";

const strip = (s) => str(s).replace(/<[^>]+>/g, "").trim();

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const movie = await getMovieBrief(slug);
  const name = str(movie?.name) || "Xem phim";
  const desc = strip(movie?.content).slice(0, 155);
  return {
    title: name,
    description: desc || `Xem phim ${name} chất lượng cao trên HAIXEMPHIM`
  };
}

export default async function MoviePage({ params }) {
  const { slug } = await params;
  const data = await getMovieFast(slug);

  if (!data) {
    return (
      <main className="container page-offset">
        <h1 className="page-title">Không tải được phim</h1>
        <div className="notice" style={{ marginTop: 16 }}>
          Không lấy được dữ liệu cho “{String(slug)}”. Mở{" "}
          <a
            href={`/api/debug?path=/phim/${encodeURIComponent(String(slug))}`}
            style={{ textDecoration: "underline", color: "#fff" }}
          >
            trang kiểm tra API
          </a>{" "}
          để xem nguồn trả về gì.
        </div>
        <div style={{ marginTop: 18 }}>
          <Link href="/" className="btn btn--primary">
            ← Quay lại trang chủ
          </Link>
        </div>
      </main>
    );
  }

  const { movie: m, episodes, hasCleanServer } = data;
  const backdrop = img(m.poster_url) || img(m.thumb_url);
  const poster = img(m.thumb_url) || img(m.poster_url);

  const categories = Array.isArray(m.category) ? m.category.filter((c) => str(c?.name)) : [];
  const countries = Array.isArray(m.country) ? m.country.filter((c) => str(c?.name)) : [];

  const actors = Array.isArray(m.actor)
    ? m.actor.map((a) => str(a)).filter(Boolean).slice(0, 10)
    : [];
  const directors = Array.isArray(m.director)
    ? m.director.map((d) => str(d)).filter(Boolean)
    : [];

  const name = str(m.name) || "Đang cập nhật";
  const originName = str(m.origin_name);
  const year = str(m.year);
  const quality = str(m.quality);
  const lang = str(m.lang);
  const epCurrent = str(m.episode_current);
  const duration = str(m.time);
  const voteNum = Number(m.tmdb?.vote_average);
  const vote = voteNum > 0 ? voteNum.toFixed(1) : "";
  const content = strip(m.content) || "Chưa có mô tả chi tiết cho phim này.";

  const listType =
    m.type === "series"
      ? "phim-bo"
      : m.type === "hoathinh"
      ? "hoat-hinh"
      : m.type === "single"
      ? "phim-le"
      : "phim-moi-cap-nhat";

  const typeLabel =
    listType === "phim-bo"
      ? "Phim bộ"
      : listType === "hoat-hinh"
      ? "Hoạt hình"
      : listType === "phim-le"
      ? "Phim lẻ"
      : "Mới cập nhật";

  const relatedData = await getList(listType, 1);
  const related = (relatedData?.items || [])
    .filter((it) => it?.slug && it.slug !== slug)
    .slice(0, 12);

  return (
    <div className="watch-shell">
      {backdrop && (
        <div className="watch-ambient" aria-hidden="true">
          <img src={backdrop} alt="" className="watch-ambient__img" />
          <div className="watch-ambient__fade" />
        </div>
      )}

      <main className="container watch-main">
        <nav className="breadcrumb" aria-label="Đường dẫn">
          <Link href="/">Trang chủ</Link>
          <ChevronRightIcon size={14} />
          <Link href={`/?type=${encodeURIComponent(listType)}`}>{typeLabel}</Link>
          <ChevronRightIcon size={14} />
          <span className="breadcrumb__cur">{name}</span>
        </nav>

        <Player
          servers={episodes}
          movie={{ ...m, slug }}
          hasCleanServer={Boolean(hasCleanServer)}
        />

        <section className="movie-info" id="thong-tin">
          <div className="movie-info__poster">
            {poster && <img src={poster} alt={name} />}
          </div>

          <div>
            <div className="movie-info__head">
              <div>
                <h1 className="movie-info__title">{name}</h1>
                {originName && originName !== name && (
                  <p className="movie-info__origin">{originName}</p>
                )}
              </div>
              <FavoriteButton movie={{ ...m, slug }} variant="ghost" size="sm" />
            </div>

            <div className="movie-info__facts">
              {vote && (
                <span className="fact-pill fact-pill--gold">
                  <StarIcon size={12} />
                  {vote} TMDB
                </span>
              )}
              {quality && (
                <span className="fact-pill fact-pill--brand">{quality}</span>
              )}
              {epCurrent && <span className="fact-pill">{epCurrent}</span>}
              {lang && <span className="fact-pill">{lang}</span>}
              {year && <span className="fact-pill">{year}</span>}
              {duration && (
                <span className="fact-pill">
                  {duration.includes("phút") ? duration : `${duration} phút`}
                </span>
              )}
            </div>

            {(categories.length > 0 || countries.length > 0) && (
              <div className="movie-info__tags">
                {categories.map((c, idx) =>
                  c.slug ? (
                    <Link
                      key={`cat-${c.slug}-${idx}`}
                      href={`/?genre=${encodeURIComponent(c.slug)}`}
                      className="pill-link"
                    >
                      {c.name}
                    </Link>
                  ) : (
                    <span key={`cat-${c.name}-${idx}`} className="pill-link">
                      {c.name}
                    </span>
                  )
                )}
                {countries.map((c, idx) =>
                  c.slug ? (
                    <Link
                      key={`ctry-${c.slug}-${idx}`}
                      href={`/?country=${encodeURIComponent(c.slug)}`}
                      className="pill-link"
                    >
                      {c.name}
                    </Link>
                  ) : (
                    <span key={`ctry-${c.name}-${idx}`} className="pill-link">
                      {c.name}
                    </span>
                  )
                )}
              </div>
            )}

            <p className="movie-info__desc">{content}</p>

            {(directors.length > 0 || actors.length > 0) && (
              <div className="movie-info__credits">
                {directors.length > 0 && (
                  <div>
                    <strong>Đạo diễn:</strong> {directors.join(", ")}
                  </div>
                )}
                {actors.length > 0 && (
                  <div>
                    <strong>Diễn viên:</strong> {actors.join(", ")}
                  </div>
                )}
              </div>
            )}
          </div>
        </section>

        {related.length > 0 && (
          <div style={{ marginTop: 36 }}>
            <MovieRow
              title="Phim tương tự dành cho bạn"
              href={`/?type=${encodeURIComponent(listType)}`}
              items={related}
            />
          </div>
        )}
      </main>
    </div>
  );
}
