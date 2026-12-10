"use client";
import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { img } from "../lib/api";
import {
  addRecentSearch,
  getFavorites,
  getHistory,
  STORAGE_EVENT
} from "../lib/storage";
import {
  BookmarkIcon,
  ClockIcon,
  CompassIcon,
  SearchIcon,
  XIcon
} from "./Icons";

const DESKTOP_LINKS = [
  { label: "Trang chủ", href: "/", match: (path, type) => path === "/" && !type },
  { label: "Phim bộ", href: "/?type=phim-bo", match: (path, type) => path === "/" && type === "phim-bo" },
  { label: "Phim lẻ", href: "/?type=phim-le", match: (path, type) => path === "/" && type === "phim-le" },
  { label: "Hoạt hình", href: "/?type=hoat-hinh", match: (path, type) => path === "/" && type === "hoat-hinh" },
  { label: "Tủ phim", href: "/tu-phim", match: (path) => path.startsWith("/tu-phim") }
];

function DesktopNavLinks() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const activeType =
    searchParams.get("type") ||
    searchParams.get("genre") ||
    searchParams.get("country") ||
    searchParams.get("year") ||
    searchParams.get("sort") ||
    "";

  return (
    <nav className="nav-links" aria-label="Danh mục chính">
      {DESKTOP_LINKS.map((item) => {
        const isActive = item.match(pathname, activeType);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`nav-link ${isActive ? "nav-link--active" : ""}`}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

export default function Navbar() {
  const router = useRouter();
  const [scrolled, setScrolled] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [searching, setSearching] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [favCount, setFavCount] = useState(0);
  const [historyCount, setHistoryCount] = useState(0);

  const searchRef = useRef(null);
  const inputRef = useRef(null);
  const profileRef = useRef(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const syncCounts = () => {
      setFavCount(getFavorites().length);
      setHistoryCount(getHistory().length);
    };
    syncCounts();
    window.addEventListener(STORAGE_EVENT, syncCounts);
    window.addEventListener("storage", syncCounts);
    return () => {
      window.removeEventListener(STORAGE_EVENT, syncCounts);
      window.removeEventListener("storage", syncCounts);
    };
  }, []);

  // Click outside handler for search & profile dropdowns
  useEffect(() => {
    const onDown = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setSearchOpen(false);
        setSuggestions([]);
      }
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  // Debounced live search suggestions
  useEffect(() => {
    const q = query.trim();
    if (!searchOpen || q.length < 2) {
      setSuggestions([]);
      setSearching(false);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        setSearching(true);
        const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`, {
          signal: controller.signal
        });
        if (!res.ok) return;
        const data = await res.json();
        setSuggestions(Array.isArray(data?.items) ? data.items.slice(0, 6) : []);
      } catch {
      } finally {
        setSearching(false);
      }
    }, 320);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, searchOpen]);

  const handleOpenSearch = () => {
    setSearchOpen(true);
    setTimeout(() => inputRef.current?.focus(), 60);
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const q = query.trim();
    if (!q) {
      router.push("/tim-kiem");
      return;
    }
    addRecentSearch(q);
    setSearchOpen(false);
    setSuggestions([]);
    router.push(`/tim-kiem?keyword=${encodeURIComponent(q)}`);
  };

  return (
    <header className={`navbar ${scrolled ? "navbar--scrolled" : ""}`}>
      <div className="container navbar__inner">
        <div className="navbar__left">
          <Link href="/" className="brand" aria-label="HAIXEMPHIM - Trang chủ">
            <span className="brand__mark" aria-hidden="true">H</span>
            <span className="brand__name">
              <span>HAI</span>XEMPHIM
            </span>
          </Link>

          <Suspense fallback={null}>
            <DesktopNavLinks />
          </Suspense>
        </div>

        <div className="navbar__right">
          {/* Desktop Expanding Search */}
          <div
            ref={searchRef}
            className={`nav-search ${searchOpen ? "nav-search--open" : ""}`}
          >
            <form className="nav-search__form" onSubmit={handleSearchSubmit}>
              <button
                type="button"
                className="nav-search__btn"
                aria-label="Tìm kiếm phim"
                onClick={searchOpen ? handleSearchSubmit : handleOpenSearch}
              >
                <SearchIcon size={17} />
              </button>
              <input
                ref={inputRef}
                type="text"
                className="nav-search__input"
                placeholder="Tìm tên phim, diễn viên..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onFocus={() => setSearchOpen(true)}
                aria-label="Nhập từ khóa tìm phim"
              />
              {query && (
                <button
                  type="button"
                  className="nav-search__clear"
                  aria-label="Xóa từ khóa"
                  onClick={() => {
                    setQuery("");
                    setSuggestions([]);
                    inputRef.current?.focus();
                  }}
                >
                  <XIcon size={13} />
                </button>
              )}
            </form>

            {searchOpen && query.trim().length >= 2 && (
              <div className="nav-search__dropdown">
                {searching && suggestions.length === 0 ? (
                  <div style={{ padding: "14px 10px", fontSize: 13, color: "var(--text-2)" }}>
                    Đang tìm kiếm...
                  </div>
                ) : suggestions.length > 0 ? (
                  <>
                    {suggestions.map((m) => {
                      const thumb = img(m.thumb_url) || img(m.poster_url);
                      return (
                        <Link
                          key={m.slug}
                          href={`/phim/${encodeURIComponent(m.slug)}`}
                          className="nav-search__item"
                          onClick={() => {
                            addRecentSearch(query.trim());
                            setSearchOpen(false);
                            setSuggestions([]);
                          }}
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
                    <Link
                      href={`/tim-kiem?keyword=${encodeURIComponent(query.trim())}`}
                      className="nav-search__footer"
                      onClick={() => {
                        addRecentSearch(query.trim());
                        setSearchOpen(false);
                      }}
                    >
                      Xem tất cả kết quả cho “{query.trim()}” →
                    </Link>
                  </>
                ) : (
                  <div style={{ padding: "14px 10px", fontSize: 13, color: "var(--text-2)" }}>
                    Không tìm thấy phim nào cho “{query.trim()}”
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Mobile Search Shortcut */}
          <Link
            href="/tim-kiem"
            className="navbar__mobile-search"
            aria-label="Tìm kiếm phim"
          >
            <SearchIcon size={17} />
          </Link>

          {/* Desktop My List Quick Button */}
          <Link
            href="/tu-phim"
            className="nav-icon-btn nav-icon-btn--desktop"
            aria-label="Danh sách của tôi"
          >
            <BookmarkIcon size={16} />
            <span>Đã lưu</span>
            {favCount > 0 && <span className="nav-badge">{favCount}</span>}
          </Link>

          {/* Personal Netflix Profile Menu */}
          <div ref={profileRef} className="profile-wrap">
            <button
              type="button"
              className="profile-btn"
              onClick={() => setProfileOpen((v) => !v)}
              aria-expanded={profileOpen}
              aria-label="Hồ sơ cá nhân"
            >
              <span className="profile-avatar" aria-hidden="true">H</span>
              <span className="profile-label">Rạp của Hải</span>
            </button>

            {profileOpen && (
              <div className="profile-menu" role="menu">
                <div className="profile-menu__head">
                  <div className="profile-menu__title">Rạp phim cá nhân</div>
                  <div className="profile-menu__sub">
                    {historyCount} đang xem · {favCount} đã lưu
                  </div>
                </div>

                <Link
                  href="/tu-phim?tab=history"
                  className="profile-menu__item"
                  onClick={() => setProfileOpen(false)}
                >
                  <span className="profile-menu__left">
                    <ClockIcon size={15} />
                    <span>Tiếp tục xem</span>
                  </span>
                  {historyCount > 0 && <span className="nav-badge">{historyCount}</span>}
                </Link>

                <Link
                  href="/tu-phim?tab=favorites"
                  className="profile-menu__item"
                  onClick={() => setProfileOpen(false)}
                >
                  <span className="profile-menu__left">
                    <BookmarkIcon size={15} />
                    <span>Danh sách của tôi</span>
                  </span>
                  {favCount > 0 && <span className="nav-badge">{favCount}</span>}
                </Link>

                <Link
                  href="/?type=phim-moi-cap-nhat"
                  className="profile-menu__item"
                  onClick={() => setProfileOpen(false)}
                >
                  <span className="profile-menu__left">
                    <CompassIcon size={15} />
                    <span>Kho phim &amp; Bộ lọc</span>
                  </span>
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
