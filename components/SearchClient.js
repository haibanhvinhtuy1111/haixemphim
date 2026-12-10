"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { COUNTRIES, GENRES, img } from "../lib/api";
import {
  addRecentSearch,
  clearRecentSearches,
  getRecentSearches,
  removeRecentSearch,
  STORAGE_EVENT
} from "../lib/storage";
import { ClockIcon, SearchIcon, XIcon } from "./Icons";

export default function SearchClient({ initialKeyword = "" }) {
  const router = useRouter();
  const [value, setValue] = useState(initialKeyword);
  const [recent, setRecent] = useState([]);
  const [liveItems, setLiveItems] = useState([]);
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    setValue(initialKeyword);
    if (initialKeyword.trim().length >= 2) {
      addRecentSearch(initialKeyword.trim());
    }
  }, [initialKeyword]);

  useEffect(() => {
    const sync = () => setRecent(getRecentSearches());
    sync();
    window.addEventListener(STORAGE_EVENT, sync);
    return () => window.removeEventListener(STORAGE_EVENT, sync);
  }, []);

  useEffect(() => {
    const q = value.trim();
    if (!focused || q.length < 2 || q === initialKeyword.trim()) {
      setLiveItems([]);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`, {
          signal: controller.signal
        });
        if (!res.ok) return;
        const data = await res.json();
        setLiveItems(Array.isArray(data?.items) ? data.items.slice(0, 6) : []);
      } catch {}
    }, 300);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [value, focused, initialKeyword]);

  const submitSearch = (kw) => {
    const clean = String(kw || "").trim();
    if (!clean) {
      router.push("/tim-kiem");
      return;
    }
    addRecentSearch(clean);
    setLiveItems([]);
    setFocused(false);
    router.push(`/tim-kiem?keyword=${encodeURIComponent(clean)}`);
  };

  return (
    <div style={{ marginBottom: 26 }}>
      <form
        className="search-hero-box"
        onSubmit={(e) => {
          e.preventDefault();
          submitSearch(value);
        }}
      >
        <SearchIcon size={20} />
        <input
          type="text"
          className="search-hero-box__input"
          name="keyword"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setTimeout(() => setFocused(false), 180)}
          placeholder="Nhập tên phim tiếng Việt hoặc tiếng Anh..."
          aria-label="Tìm kiếm phim"
          autoComplete="off"
        />
        {value && (
          <button
            type="button"
            className="nav-search__clear"
            aria-label="Xóa từ khóa"
            onClick={() => {
              setValue("");
              setLiveItems([]);
            }}
          >
            <XIcon size={14} />
          </button>
        )}
        <button type="submit" className="btn btn--primary" style={{ height: 42 }}>
          Tìm kiếm
        </button>

        {focused && liveItems.length > 0 && (
          <div
            className="nav-search__dropdown"
            style={{ width: "100%", left: 0, right: 0 }}
          >
            {liveItems.map((m) => {
              const thumb = img(m.thumb_url) || img(m.poster_url);
              return (
                <Link
                  key={m.slug}
                  href={`/phim/${encodeURIComponent(m.slug)}`}
                  className="nav-search__item"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => addRecentSearch(value.trim())}
                >
                  {thumb ? (
                    <img src={thumb} alt={m.name} className="nav-search__thumb" />
                  ) : (
                    <div className="nav-search__thumb" />
                  )}
                  <div className="nav-search__meta">
                    <div className="nav-search__title">{m.name}</div>
                    <div className="nav-search__sub">
                      {[m.origin_name, m.year, m.quality].filter(Boolean).join(" · ")}
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </form>

      {/* Recent Searches */}
      {recent.length > 0 && (
        <div style={{ marginBottom: 18 }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: 8
            }}
          >
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                fontSize: 13,
                fontWeight: 700,
                color: "var(--text-2)"
              }}
            >
              <ClockIcon size={14} />
              Tìm kiếm gần đây
            </span>
            <button
              type="button"
              onClick={() => clearRecentSearches()}
              style={{
                border: 0,
                background: "transparent",
                color: "var(--text-3)",
                fontSize: 12.5,
                fontWeight: 600
              }}
            >
              Xóa tất cả
            </button>
          </div>
          <div className="recent-chips">
            {recent.map((kw) => (
              <span key={kw} className="recent-chip">
                <button
                  type="button"
                  onClick={() => submitSearch(kw)}
                  style={{
                    border: 0,
                    background: "transparent",
                    padding: 0,
                    fontSize: "inherit",
                    color: "inherit"
                  }}
                >
                  {kw}
                </button>
                <button
                  type="button"
                  className="recent-chip__x"
                  aria-label={`Xóa từ khóa ${kw}`}
                  onClick={() => removeRecentSearch(kw)}
                >
                  <XIcon size={12} />
                </button>
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Quick Explore when no keyword */}
      {!initialKeyword && (
        <div className="filter-panel" style={{ marginBottom: 0 }}>
          <div className="filter-group">
            <span className="filter-group__label">Thể loại</span>
            <div className="filter-group__chips no-scrollbar">
              {GENRES.map((g) => (
                <Link
                  key={g.key}
                  href={`/?genre=${encodeURIComponent(g.key)}`}
                  className="pill-link"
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
                  className="pill-link"
                >
                  {c.label}
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
