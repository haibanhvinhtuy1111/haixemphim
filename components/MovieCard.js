"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { img } from "../lib/api";
import { isFavorite, STORAGE_EVENT, toggleFavorite } from "../lib/storage";
import { HeartIcon, InfoIcon, PlayIcon, StarIcon } from "./Icons";
import { openQuickPreview } from "./QuickPreviewModal";
import { showToast } from "./Toast";

const str = (v) =>
  typeof v === "string" || typeof v === "number" ? String(v).trim() : "";

export default function MovieCard(props) {
  const m =
    props?.item || props?.movie || props?.m || props?.data || props || {};
  const slug = str(m?.slug);
  const name = str(m?.name) || "Đang cập nhật";

  const originName = str(m?.origin_name || m?.original_name);
  const year = str(m?.year);
  const quality = str(m?.quality);
  const epCurrent = str(m?.episode_current);
  const voteNum = Number(m?.tmdb?.vote_average);
  const vote = voteNum > 0 ? voteNum.toFixed(1) : "";

  const primaryPic = img(m?.thumb_url) || img(m?.poster_url);
  const fallbackPic = img(m?.poster_url) || img(m?.thumb_url);

  const [imgSrc, setImgSrc] = useState(primaryPic);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setImgSrc(primaryPic);
  }, [primaryPic]);

  useEffect(() => {
    if (!slug) return;
    const sync = () => setSaved(isFavorite(slug));
    sync();
    window.addEventListener(STORAGE_EVENT, sync);
    return () => window.removeEventListener(STORAGE_EVENT, sync);
  }, [slug]);

  if (!m || typeof m !== "object" || !slug) return null;

  const handleFavClick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    const nowSaved = toggleFavorite(m);
    setSaved(nowSaved);
    showToast(
      nowSaved
        ? `Đã lưu "${name}" vào Danh sách của tôi`
        : `Đã bỏ lưu "${name}"`
    );
  };

  const handlePreviewClick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    openQuickPreview(m);
  };

  return (
    <Link
      href={`/phim/${encodeURIComponent(slug)}`}
      className="mcard"
      aria-label={name}
    >
      <div className="mcard__poster">
        {imgSrc ? (
          <img
            src={imgSrc}
            alt={name}
            loading="lazy"
            decoding="async"
            className="mcard__img"
            onError={() => {
              if (fallbackPic && imgSrc !== fallbackPic) {
                setImgSrc(fallbackPic);
              }
            }}
          />
        ) : null}

        <div className="mcard__scrim" />

        {(epCurrent || quality) && (
          <div className="mcard__badges">
            {epCurrent && <span className="mcard__badge">{epCurrent}</span>}
            {quality && (
              <span className="mcard__badge mcard__badge--quality">
                {quality}
              </span>
            )}
          </div>
        )}

        <div className="mcard__actions-col">
          <button
            type="button"
            className={`mcard__fav ${saved ? "mcard__fav--saved" : ""}`}
            onClick={handleFavClick}
            aria-label={saved ? "Bỏ lưu phim" : "Lưu vào danh sách"}
            title={saved ? "Bỏ lưu" : "Lưu vào danh sách"}
          >
            <HeartIcon size={14} filled={saved} />
          </button>

          <button
            type="button"
            className="mcard__info"
            onClick={handlePreviewClick}
            aria-label={`Xem nhanh ${name}`}
            title="Xem nhanh mô tả & Trailer"
          >
            <InfoIcon size={14} />
          </button>
        </div>

        {vote && (
          <span className="mcard__rating">
            <StarIcon size={11} />
            {vote}
          </span>
        )}

        <div className="mcard__play" aria-hidden="true">
          <span className="mcard__play-ring">
            <PlayIcon size={20} />
          </span>
        </div>
      </div>

      <div className="mcard__body">
        <h3 className="mcard__title">{name}</h3>
        {(originName || year) && (
          <p className="mcard__sub">
            {originName}
            {originName && year ? " · " : ""}
            {year}
          </p>
        )}
      </div>
    </Link>
  );
}
