"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  clearFavorites,
  clearHistory,
  getFavorites,
  getHistory,
  getProgress,
  removeHistoryItem,
  STORAGE_EVENT
} from "../lib/storage";
import MovieCard from "./MovieCard";
import { ContinueWatchingCard } from "./PersonalRails";
import { BookmarkIcon, ClockIcon, TrashIcon } from "./Icons";
import { showToast } from "./Toast";

export default function LibraryClient() {
  const searchParams = useSearchParams();
  const initialTab = searchParams.get("tab") === "favorites" ? "favorites" : "history";

  const [tab, setTab] = useState(initialTab);
  const [history, setHistory] = useState([]);
  const [favorites, setFavorites] = useState([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const paramTab = searchParams.get("tab");
    if (paramTab === "favorites" || paramTab === "history") {
      setTab(paramTab);
    }
  }, [searchParams]);

  useEffect(() => {
    const sync = () => {
      const hList = getHistory().map((h) => {
        const prog = getProgress(h.slug);
        return {
          ...h,
          time: prog?.time ?? h.time ?? 0,
          duration: prog?.duration ?? h.duration ?? 0,
          epName: prog?.epName || h.epName || ""
        };
      });
      setHistory(hList);
      setFavorites(getFavorites());
      setHydrated(true);
    };
    sync();
    window.addEventListener(STORAGE_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(STORAGE_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const handleRemoveOne = (slug, name) => {
    removeHistoryItem(slug);
    showToast(`Đã xóa "${name}" khỏi lịch sử xem`);
  };

  const handleClearActive = () => {
    if (tab === "history") {
      clearHistory();
      showToast("Đã xóa toàn bộ lịch sử xem");
    } else {
      clearFavorites();
      showToast("Đã xóa toàn bộ Danh sách của tôi");
    }
  };

  const activeCount = tab === "history" ? history.length : favorites.length;

  return (
    <div>
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
          marginBottom: 20
        }}
      >
        <div className="seg-tabs" style={{ marginBottom: 0 }} role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={tab === "history"}
            className={`seg-tab ${tab === "history" ? "seg-tab--active" : ""}`}
            onClick={() => setTab("history")}
          >
            <ClockIcon size={16} />
            <span>Tiếp tục xem ({history.length})</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={tab === "favorites"}
            className={`seg-tab ${tab === "favorites" ? "seg-tab--active" : ""}`}
            onClick={() => setTab("favorites")}
          >
            <BookmarkIcon size={16} />
            <span>Danh sách của tôi ({favorites.length})</span>
          </button>
        </div>

        {hydrated && activeCount > 0 && (
          <button
            type="button"
            className="btn btn--ghost btn--sm"
            onClick={handleClearActive}
          >
            <TrashIcon size={14} />
            <span>Xóa tất cả</span>
          </button>
        )}
      </div>

      {!hydrated ? (
        <div className="mgrid">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="skeleton" style={{ aspectRatio: "2 / 3" }} />
          ))}
        </div>
      ) : tab === "history" ? (
        history.length === 0 ? (
          <div className="empty-state">
            <span className="empty-state__icon">
              <ClockIcon size={26} />
            </span>
            <h2 className="empty-state__title">Chưa có phim đang xem dở</h2>
            <p className="empty-state__desc">
              Mỗi bộ phim bạn mở xem sẽ tự động lưu tiến độ và tập hiện tại để bạn tiếp tục ngay bất cứ lúc nào.
            </p>
            <Link href="/" className="btn btn--primary">
              Khám phá phim ngay
            </Link>
          </div>
        ) : (
          <div className="cw-grid">
            {history.map((item) => (
              <ContinueWatchingCard
                key={item.slug}
                item={item}
                onRemove={handleRemoveOne}
              />
            ))}
          </div>
        )
      ) : favorites.length === 0 ? (
        <div className="empty-state">
          <span className="empty-state__icon">
            <BookmarkIcon size={26} />
          </span>
          <h2 className="empty-state__title">Danh sách của tôi đang trống</h2>
          <p className="empty-state__desc">
            Nhấn biểu tượng trái tim trên bất kỳ bộ phim nào để lưu vào rạp cá nhân của bạn và xem lại sau.
          </p>
          <Link href="/" className="btn btn--primary">
            Chọn phim yêu thích
          </Link>
        </div>
      ) : (
        <div className="mgrid">
          {favorites.map((item) => (
            <MovieCard key={item.slug} item={item} />
          ))}
        </div>
      )}
    </div>
  );
}
