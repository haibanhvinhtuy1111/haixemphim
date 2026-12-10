"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { img } from "../lib/api";
import FavoriteButton from "./FavoriteButton";
import { FilmIcon, PlayIcon, StarIcon, XIcon } from "./Icons";

const PREVIEW_EVENT = "hx:quick-preview";
const detailCache = new Map();

const stripHtml = (s) =>
  typeof s === "string" ? s.replace(/<[^>]+>/g, "").trim() : "";

function getYoutubeEmbed(url) {
  if (!url || typeof url !== "string") return "";
  const m = url.match(
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([a-zA-Z0-9_-]{6,})/
  );
  return m ? `https://www.youtube.com/embed/${m[1]}?autoplay=1&rel=0` : "";
}

export function openQuickPreview(movie) {
  if (typeof window === "undefined" || !movie?.slug) return;
  window.dispatchEvent(new CustomEvent(PREVIEW_EVENT, { detail: { movie } }));
}

export default function QuickPreviewModal() {
  const [movie, setMovie] = useState(null);
  const [loading, setLoading] = useState(false);
  const [showTrailer, setShowTrailer] = useState(false);

  useEffect(() => {
    let activeController = null;

    const onOpen = (e) => {
      const base = e?.detail?.movie;
      if (!base?.slug) return;

      setShowTrailer(false);
      const cached = detailCache.get(base.slug);
      if (cached) {
        setMovie({ ...base, ...cached });
        setLoading(false);
        return;
      }

      setMovie(base);
      setLoading(true);

      if (activeController) activeController.abort();
      activeController = new AbortController();

      fetch(`/api/movie?slug=${encodeURIComponent(base.slug)}`, {
        signal: activeController.signal
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (data?.movie) {
            detailCache.set(base.slug, data.movie);
            setMovie((prev) =>
              prev && prev.slug === base.slug ? { ...prev, ...data.movie } : prev
            );
          }
        })
        .catch(() => {})
        .finally(() => setLoading(false));
    };

    window.addEventListener(PREVIEW_EVENT, onOpen);
    return () => {
      window.removeEventListener(PREVIEW_EVENT, onOpen);
      if (activeController) activeController.abort();
    };
  }, []);

  // Body scroll lock & Escape key close
  useEffect(() => {
    if (!movie) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKey = (e) => {
      if (e.key === "Escape") setMovie(null);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [movie]);

  if (!movie) return null;

  const close = () => {
    setShowTrailer(false);
    setMovie(null);
  };

  const backdrop = img(movie.poster_url) || img(movie.thumb_url);
  const trailerEmbed = getYoutubeEmbed(movie.trailer_url);
  const voteNum = Number(movie?.tmdb?.vote_average);
  const vote = voteNum > 0 ? voteNum.toFixed(1) : "";
  const desc = stripHtml(movie.content);
  const categories = Array.isArray(movie.category)
    ? movie.category.filter((c) => c?.name)
    : [];
  const countries = Array.isArray(movie.country)
    ? movie.country.filter((c) => c?.name)
    : [];
  const directors = Array.isArray(movie.director) ? movie.director.slice(0, 4) : [];
  const actors = Array.isArray(movie.actor) ? movie.actor.slice(0, 8) : [];

  return (
    <div
      className="preview-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={`Xem nhanh ${movie.name}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div className="preview-modal">
        <button
          type="button"
          className="preview-modal__close"
          onClick={close}
          aria-label="Đóng xem nhanh"
        >
          <XIcon size={18} />
        </button>

        <div className="preview-modal__media">
          {showTrailer && trailerEmbed ? (
            <iframe
              src={trailerEmbed}
              className="preview-modal__iframe"
              allowFullScreen
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              title={`Trailer ${movie.name}`}
            />
          ) : (
            <>
              {backdrop && (
                <img
                  src={backdrop}
                  alt={movie.name}
                  className="preview-modal__img"
                />
              )}
              <div className="preview-modal__scrim" />
              <div className="preview-modal__hero-bottom">
                <h2 className="preview-modal__title">{movie.name}</h2>
                {movie.origin_name && movie.origin_name !== movie.name && (
                  <p className="preview-modal__origin">{movie.origin_name}</p>
                )}

                <div className="preview-modal__actions">
                  <Link
                    href={`/phim/${encodeURIComponent(movie.slug)}`}
                    className="btn btn--white"
                    onClick={close}
                  >
                    <PlayIcon size={18} />
                    <span>Xem ngay</span>
                  </Link>

                  <FavoriteButton movie={movie} variant="glass" />

                  {trailerEmbed && (
                    <button
                      type="button"
                      className="btn btn--glass"
                      onClick={() => setShowTrailer(true)}
                    >
                      <FilmIcon size={17} />
                      <span>Trailer</span>
                    </button>
                  )}
                </div>
              </div>
            </>
          )}
        </div>

        <div className="preview-modal__body">
          {showTrailer && trailerEmbed && (
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 10,
                marginBottom: 14
              }}
            >
              <div>
                <h2 className="preview-modal__title" style={{ fontSize: 22 }}>
                  {movie.name}
                </h2>
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                <button
                  type="button"
                  className="btn btn--ghost btn--sm"
                  onClick={() => setShowTrailer(false)}
                >
                  Đóng Trailer
                </button>
                <Link
                  href={`/phim/${encodeURIComponent(movie.slug)}`}
                  className="btn btn--primary btn--sm"
                  onClick={close}
                >
                  <PlayIcon size={14} />
                  <span>Xem phim</span>
                </Link>
              </div>
            </div>
          )}

          <div className="movie-info__facts">
            {vote && (
              <span className="fact-pill fact-pill--gold">
                <StarIcon size={12} />
                {vote} TMDB
              </span>
            )}
            {movie.quality && (
              <span className="fact-pill fact-pill--brand">{movie.quality}</span>
            )}
            {movie.episode_current && (
              <span className="fact-pill">{movie.episode_current}</span>
            )}
            {movie.lang && <span className="fact-pill">{movie.lang}</span>}
            {movie.year && <span className="fact-pill">{movie.year}</span>}
            {movie.time && (
              <span className="fact-pill">
                {movie.time.includes("phút") ? movie.time : `${movie.time} phút`}
              </span>
            )}
          </div>

          {(categories.length > 0 || countries.length > 0) && (
            <div className="movie-info__tags">
              {categories.map((c, idx) =>
                c.slug ? (
                  <Link
                    key={`pc-${c.slug}-${idx}`}
                    href={`/?genre=${encodeURIComponent(c.slug)}`}
                    className="pill-link"
                    onClick={close}
                  >
                    {c.name}
                  </Link>
                ) : (
                  <span key={`pc-${c.name}-${idx}`} className="pill-link">
                    {c.name}
                  </span>
                )
              )}
              {countries.map((c, idx) =>
                c.slug ? (
                  <Link
                    key={`pct-${c.slug}-${idx}`}
                    href={`/?country=${encodeURIComponent(c.slug)}`}
                    className="pill-link"
                    onClick={close}
                  >
                    {c.name}
                  </Link>
                ) : (
                  <span key={`pct-${c.name}-${idx}`} className="pill-link">
                    {c.name}
                  </span>
                )
              )}
            </div>
          )}

          {loading && !desc ? (
            <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 14 }}>
              <div className="skeleton" style={{ height: 14, width: "100%" }} />
              <div className="skeleton" style={{ height: 14, width: "92%" }} />
              <div className="skeleton" style={{ height: 14, width: "68%" }} />
            </div>
          ) : (
            <p className="preview-modal__desc">
              {desc || "Chưa có mô tả chi tiết cho phim này."}
            </p>
          )}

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
      </div>
    </div>
  );
}
