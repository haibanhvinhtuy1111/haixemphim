"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import MovieCard from "./MovieCard";
import { ChevronLeftIcon, ChevronRightIcon } from "./Icons";

export default function TopTenRow({ items = [] }) {
  const trackRef = useRef(null);
  const [canLeft, setCanLeft] = useState(false);
  const [canRight, setCanRight] = useState(true);

  const list = Array.isArray(items) ? items.slice(0, 10) : [];

  const updateArrows = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    setCanLeft(el.scrollLeft > 12);
    setCanRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 12);
  }, []);

  useEffect(() => {
    updateArrows();
    window.addEventListener("resize", updateArrows, { passive: true });
    return () => window.removeEventListener("resize", updateArrows);
  }, [list.length, updateArrows]);

  const scrollByDir = (dir) => {
    const el = trackRef.current;
    if (!el) return;
    const distance = Math.max(300, Math.round(el.clientWidth * 0.8));
    el.scrollBy({ left: dir * distance, behavior: "smooth" });
  };

  if (list.length === 0) return null;

  return (
    <section className="rail" aria-label="Top 10 Thịnh hành">
      <div className="rail__head">
        <div className="rail__title-wrap">
          <span className="rail__accent" aria-hidden="true" />
          <h2 className="rail__title">Top 10 thịnh hành hôm nay</h2>
        </div>
        <Link href="/?type=phim-moi-cap-nhat&sort=tmdb" className="rail__more">
          <span>Bảng xếp hạng</span>
          <ChevronRightIcon size={15} />
        </Link>
      </div>

      <div className="rail__viewport">
        <button
          type="button"
          className={`rail__arrow rail__arrow--left ${canLeft ? "rail__arrow--visible" : ""}`}
          onClick={() => scrollByDir(-1)}
          aria-label="Cuộn sang trái"
        >
          <ChevronLeftIcon size={24} />
        </button>

        <div
          ref={trackRef}
          className="top10-track no-scrollbar"
          onScroll={updateArrows}
        >
          {list.map((item, idx) => {
            const rank = idx + 1;
            const isDouble = rank >= 10;
            return (
              <div key={item.slug || idx} className="top10-item">
                <div className="top10-card">
                  <svg
                    className={`top10-card__rank ${isDouble ? "top10-card__rank--double" : ""}`}
                    viewBox={isDouble ? "0 0 120 140" : "0 0 90 140"}
                    aria-hidden="true"
                  >
                    <text
                      x={isDouble ? "4" : "6"}
                      y="124"
                      fontSize={isDouble ? "102" : "124"}
                      letterSpacing={isDouble ? "-8" : "-4"}
                    >
                      {rank}
                    </text>
                  </svg>

                  <div className="top10-card__poster-wrap">
                    <MovieCard item={item} />
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <button
          type="button"
          className={`rail__arrow rail__arrow--right ${canRight ? "rail__arrow--visible" : ""}`}
          onClick={() => scrollByDir(1)}
          aria-label="Cuộn sang phải"
        >
          <ChevronRightIcon size={24} />
        </button>
      </div>
    </section>
  );
}
