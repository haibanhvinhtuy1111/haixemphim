"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { img } from "../lib/api";
import FavoriteButton from "./FavoriteButton";
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  InfoIcon,
  PlayIcon,
  StarIcon
} from "./Icons";
import { openQuickPreview } from "./QuickPreviewModal";

const stripHtml = (s) =>
  typeof s === "string" ? s.replace(/<[^>]+>/g, "").trim() : "";

export default function HeroCarousel({ items = [] }) {
  const slides = Array.isArray(items) ? items.filter((it) => it?.slug) : [];
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchStartX = useRef(0);

  useEffect(() => {
    if (slides.length <= 1 || paused) return;
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % slides.length);
    }, 10000);
    return () => clearInterval(timer);
  }, [slides.length, paused]);

  if (slides.length === 0) return null;

  const active = slides[index] || slides[0];
  const voteNum = Number(active?.tmdb?.vote_average);
  const vote = voteNum > 0 ? voteNum.toFixed(1) : "";
  const desc = stripHtml(active?.content);
  const categories = Array.isArray(active?.category)
    ? active.category.slice(0, 4)
    : [];

  const go = (delta) => {
    setIndex((prev) => (prev + delta + slides.length) % slides.length);
  };

  const onTouchStart = (e) => {
    touchStartX.current = e.touches?.[0]?.clientX || 0;
  };

  const onTouchEnd = (e) => {
    const endX = e.changedTouches?.[0]?.clientX || 0;
    const diff = touchStartX.current - endX;
    if (Math.abs(diff) > 48) {
      go(diff > 0 ? 1 : -1);
    }
  };

  return (
    <section
      className="hero"
      aria-label="Phim nổi bật"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
    >
      <div className="hero__slides" aria-hidden="true">
        {slides.map((slide, i) => {
          const backdrop = img(slide.poster_url) || img(slide.thumb_url);
          return (
            <div
              key={slide.slug}
              className={`hero__slide ${i === index ? "hero__slide--active" : ""}`}
            >
              {backdrop && (
                <img
                  src={backdrop}
                  alt=""
                  className="hero__bg"
                  loading={i === 0 ? "eager" : "lazy"}
                />
              )}
            </div>
          );
        })}
        <div className="hero__scrim" />
      </div>

      <div className="container hero__content-wrap">
        <div className="hero__content">
          <div className="hero__meta-row">
            {vote && (
              <span className="hero__rating">
                <StarIcon size={14} />
                {vote}
              </span>
            )}
            {active.quality && (
              <span className="hero__pill hero__pill--brand">
                {active.quality}
              </span>
            )}
            {active.episode_current && (
              <span className="hero__pill">{active.episode_current}</span>
            )}
            {active.year && <span>{active.year}</span>}
            {active.lang && <span>· {active.lang}</span>}
            {active.time && (
              <span>
                · {active.time.includes("phút") ? active.time : `${active.time} phút`}
              </span>
            )}
          </div>

          <h1 className="hero__title">{active.name}</h1>

          {active.origin_name && active.origin_name !== active.name && (
            <p className="hero__origin">{active.origin_name}</p>
          )}

          {categories.length > 0 && (
            <div className="hero__genres">
              {categories.map((cat) =>
                cat.slug ? (
                  <Link
                    key={cat.slug}
                    href={`/?genre=${encodeURIComponent(cat.slug)}`}
                    className="hero__genre"
                  >
                    {cat.name}
                  </Link>
                ) : (
                  <span key={cat.name} className="hero__genre">
                    {cat.name}
                  </span>
                )
              )}
            </div>
          )}

          {desc && <p className="hero__desc">{desc}</p>}

          <div className="hero__actions">
            <Link
              href={`/phim/${encodeURIComponent(active.slug)}`}
              className="btn btn--white"
              id="hero-watch-now"
            >
              <PlayIcon size={18} />
              <span>Xem ngay</span>
            </Link>

            <FavoriteButton movie={active} variant="glass" />

            <button
              type="button"
              className="btn btn--glass hero__btn-info"
              onClick={() => openQuickPreview(active)}
            >
              <InfoIcon size={18} />
              <span>Xem nhanh</span>
            </button>
          </div>
        </div>
      </div>

      {slides.length > 1 && (
        <div className="hero__controls">
          <div className="hero__dots" role="tablist" aria-label="Chọn phim nổi bật">
            {slides.map((s, i) => (
              <button
                key={s.slug}
                type="button"
                role="tab"
                aria-selected={i === index}
                aria-label={`Xem ${s.name}`}
                className={`hero__dot ${i === index ? "hero__dot--active" : ""}`}
                onClick={() => setIndex(i)}
              />
            ))}
          </div>

          <button
            type="button"
            className="hero__nav-btn"
            onClick={() => go(-1)}
            aria-label="Phim trước"
          >
            <ChevronLeftIcon size={18} />
          </button>
          <button
            type="button"
            className="hero__nav-btn"
            onClick={() => go(1)}
            aria-label="Phim tiếp theo"
          >
            <ChevronRightIcon size={18} />
          </button>
        </div>
      )}
    </section>
  );
}
