"use client";
import { useRouter } from "next/navigation";
import {
  CATEGORIES,
  COUNTRIES,
  GENRES,
  SORT_OPTIONS,
  YEARS
} from "../lib/api";
import { XIcon } from "./Icons";

export default function CatalogFilters({
  type = "",
  genre = "",
  country = "",
  year = "",
  sort = "newest"
}) {
  const router = useRouter();

  const navigate = (nextPatch) => {
    const next = {
      type,
      genre,
      country,
      year,
      sort,
      ...nextPatch
    };
    const params = new URLSearchParams();
    if (next.type) params.set("type", next.type);
    if (next.genre) params.set("genre", next.genre);
    if (next.country) params.set("country", next.country);
    if (next.year) params.set("year", next.year);
    if (next.sort && next.sort !== "newest") params.set("sort", next.sort);

    const qs = params.toString();
    router.push(qs ? `/?${qs}` : "/?type=phim-moi-cap-nhat");
  };

  const activeTags = [];
  if (genre) {
    const label = GENRES.find((g) => g.key === genre)?.label || genre;
    activeTags.push({ key: "genre", label: `Thể loại: ${label}` });
  }
  if (country) {
    const label = COUNTRIES.find((c) => c.key === country)?.label || country;
    activeTags.push({ key: "country", label: `Quốc gia: ${label}` });
  }
  if (year) {
    activeTags.push({ key: "year", label: `Năm ${year}` });
  }
  if (sort && sort !== "newest") {
    const label = SORT_OPTIONS.find((s) => s.key === sort)?.label || sort;
    activeTags.push({ key: "sort", label: `Xếp theo: ${label}` });
  }

  return (
    <div className="mfilter" aria-label="Bộ lọc phim kết hợp">
      {/* Category Pills */}
      <div className="mfilter__cats no-scrollbar">
        <button
          type="button"
          className={`pill-link ${!type ? "pill-link--active" : ""}`}
          onClick={() => navigate({ type: "" })}
        >
          Tất cả
        </button>
        {CATEGORIES.map((c) => (
          <button
            key={c.key}
            type="button"
            className={`pill-link ${type === c.key ? "pill-link--active" : ""}`}
            onClick={() => navigate({ type: c.key })}
          >
            {c.label}
          </button>
        ))}
      </div>

      {/* Combined 4-Control Multi-Filter Row */}
      <div className="mfilter__grid">
        <label className="mfilter__field">
          <span className="mfilter__label">Thể loại</span>
          <select
            className="mfilter__select"
            value={genre}
            onChange={(e) => navigate({ genre: e.target.value })}
            aria-label="Chọn thể loại"
          >
            <option value="">Tất cả thể loại</option>
            {GENRES.map((g) => (
              <option key={g.key} value={g.key}>
                {g.label}
              </option>
            ))}
          </select>
        </label>

        <label className="mfilter__field">
          <span className="mfilter__label">Quốc gia</span>
          <select
            className="mfilter__select"
            value={country}
            onChange={(e) => navigate({ country: e.target.value })}
            aria-label="Chọn quốc gia"
          >
            <option value="">Tất cả quốc gia</option>
            {COUNTRIES.map((c) => (
              <option key={c.key} value={c.key}>
                {c.label}
              </option>
            ))}
          </select>
        </label>

        <label className="mfilter__field">
          <span className="mfilter__label">Năm phát hành</span>
          <select
            className="mfilter__select"
            value={year}
            onChange={(e) => navigate({ year: e.target.value })}
            aria-label="Chọn năm phát hành"
          >
            <option value="">Mọi năm</option>
            {YEARS.map((y) => (
              <option key={y} value={y}>
                Năm {y}
              </option>
            ))}
          </select>
        </label>

        <label className="mfilter__field">
          <span className="mfilter__label">Sắp xếp</span>
          <select
            className="mfilter__select"
            value={sort}
            onChange={(e) => navigate({ sort: e.target.value })}
            aria-label="Chọn kiểu sắp xếp"
          >
            {SORT_OPTIONS.map((s) => (
              <option key={s.key} value={s.key}>
                {s.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      {/* Active Filter Chips */}
      {activeTags.length > 0 && (
        <div className="mfilter__active-bar">
          {activeTags.map((tag) => (
            <span key={tag.key} className="mfilter__tag">
              <span>{tag.label}</span>
              <button
                type="button"
                aria-label={`Bỏ lọc ${tag.label}`}
                onClick={() =>
                  navigate({ [tag.key]: tag.key === "sort" ? "newest" : "" })
                }
              >
                <XIcon size={13} />
              </button>
            </span>
          ))}

          <button
            type="button"
            className="btn btn--ghost btn--sm"
            style={{ height: 28, fontSize: 12, padding: "0 10px" }}
            onClick={() =>
              navigate({
                type: type || "phim-moi-cap-nhat",
                genre: "",
                country: "",
                year: "",
                sort: "newest"
              })
            }
          >
            Đặt lại bộ lọc
          </button>
        </div>
      )}
    </div>
  );
}
