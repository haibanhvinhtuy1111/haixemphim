"use client";
import { useEffect, useState } from "react";
import { isFavorite, STORAGE_EVENT, toggleFavorite } from "../lib/storage";
import { CheckIcon, PlusIcon } from "./Icons";
import { showToast } from "./Toast";

export default function FavoriteButton({ movie, variant = "glass", size = "md" }) {
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const sync = () => setSaved(isFavorite(movie?.slug));
    sync();
    window.addEventListener(STORAGE_EVENT, sync);
    return () => window.removeEventListener(STORAGE_EVENT, sync);
  }, [movie?.slug]);

  if (!movie?.slug) return null;

  const handleToggle = () => {
    const nowSaved = toggleFavorite(movie);
    setSaved(nowSaved);
    showToast(
      nowSaved
        ? `Đã thêm "${movie.name}" vào Danh sách của tôi`
        : `Đã xóa "${movie.name}" khỏi Danh sách`
    );
  };

  const cls =
    variant === "ghost"
      ? `btn ${saved ? "btn--glass-active" : "btn--ghost"} ${size === "sm" ? "btn--sm" : ""}`
      : `btn ${saved ? "btn--glass-active" : "btn--glass"} ${size === "sm" ? "btn--sm" : ""}`;

  return (
    <button type="button" className={cls} onClick={handleToggle}>
      {saved ? <CheckIcon size={17} /> : <PlusIcon size={17} />}
      <span>{saved ? "Đã lưu" : "Danh sách"}</span>
    </button>
  );
}
