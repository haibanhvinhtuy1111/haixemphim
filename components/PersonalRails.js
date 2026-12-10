"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { img } from "../lib/api";
import {
  formatRemaining,
  getFavorites,
  getHistory,
  getProgress,
  removeHistoryItem,
  STORAGE_EVENT
} from "../lib/storage";
import MovieRow from "./MovieRow";
import { PlayIcon, XIcon } from "./Icons";
import { showToast } from "./Toast";

export function ContinueWatchingCard({ item, onRemove }) {
  const backdrop = img(item.poster_url) || img(item.thumb_url);
  const fallback = img(item.thumb_url) || img(item.poster_url);
  const [src, setSrc] = useState(backdrop);

  useEffect(() => {
    setSrc(backdrop);
  }, [backdrop]);

  const time = Number(item.time) || 0;
  const duration = Number(item.duration) || 0;
  const pct =
    duration > 0 ? Math.min(98, Math.max(4, Math.round((time / duration) * 100))) : 15;
  const remaining = formatRemaining(time, duration);

  return (
    <Link
      href={`/phim/${encodeURIComponent(item.slug)}`}
      className="cw-card"
      aria-label={`Tiếp tục xem ${item.name}`}
    >
      <div className="cw-card__media">
        {src && (
          <img
            src={src}
            alt={item.name}
            loading="lazy"
            className="cw-card__img"
            onError={() => {
              if (fallback && src !== fallback) setSrc(fallback);
            }}
          />
        )}
        <div className="cw-card__scrim" />

        <div className="cw-card__play" aria-hidden="true">
          <span className="cw-card__play-btn">
            <PlayIcon size={18} />
          </span>
        </div>

        {onRemove && (
          <button
            type="button"
            className="cw-card__remove"
            aria-label={`Xóa ${item.name} khỏi danh sách tiếp tục xem`}
            title="Xóa khỏi Tiếp tục xem"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onRemove(item.slug, item.name);
            }}
          >
            <XIcon size={14} />
          </button>
        )}

        {item.epName && <span className="cw-card__ep">{item.epName}</span>}
        {remaining && <span className="cw-card__rem">{remaining}</span>}

        <div className="cw-card__progress">
          <div className="cw-card__progress-fill" style={{ width: `${pct}%` }} />
        </div>
      </div>

      <div className="cw-card__body">
        <h3 className="cw-card__title">{item.name}</h3>
        <p className="cw-card__sub">
          {item.origin_name || "Đang xem dở"}
          {item.year ? ` · ${item.year}` : ""}
        </p>
      </div>
    </Link>
  );
}

export default function PersonalRails() {
  const [history, setHistory] = useState([]);
  const [favorites, setFavorites] = useState([]);

  useEffect(() => {
    const sync = () => {
      const rawHistory = getHistory().map((h) => {
        const prog = getProgress(h.slug);
        return {
          ...h,
          time: prog?.time ?? h.time ?? 0,
          duration: prog?.duration ?? h.duration ?? 0,
          epName: prog?.epName || h.epName || ""
        };
      });
      setHistory(rawHistory);
      setFavorites(getFavorites());
    };
    sync();
    window.addEventListener(STORAGE_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(STORAGE_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const handleRemoveHistory = (slug, name) => {
    removeHistoryItem(slug);
    showToast(`Đã xóa "${name}" khỏi Tiếp tục xem`);
  };

  if (history.length === 0 && favorites.length === 0) return null;

  return (
    <>
      {history.length > 0 && (
        <MovieRow
          title="Tiếp tục xem"
          href="/tu-phim?tab=history"
          items={history}
          wide
          renderItem={(item) => (
            <ContinueWatchingCard item={item} onRemove={handleRemoveHistory} />
          )}
        />
      )}

      {favorites.length > 0 && (
        <MovieRow
          title="Danh sách của tôi"
          href="/tu-phim?tab=favorites"
          items={favorites}
        />
      )}
    </>
  );
}
