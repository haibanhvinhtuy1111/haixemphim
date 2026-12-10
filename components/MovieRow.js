"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import MovieCard from "./MovieCard";
import { ChevronLeftIcon, ChevronRightIcon } from "./Icons";

export default function MovieRow({ title, href, items = [], wide = false, renderItem }) {
  const trackRef = useRef(null);
  const [canLeft, setCanLeft] = useState(false);
  const [canRight, setCanRight] = useState(true);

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
  }, [items.length, updateArrows]);

  const scrollByDir = (dir) => {
    const el = trackRef.current;
    if (!el) return;
    const distance = Math.max(280, Math.round(el.clientWidth * 0.82));
    el.scrollBy({ left: dir * distance, behavior: "smooth" });
  };

  if (!Array.isArray(items) || items.length === 0) return null;

  return (
    <section className="rail">
      <div className="rail__head">
        <div className="rail__title-wrap">
          <span className="rail__accent" aria-hidden="true" />
          <h2 className="rail__title">{title}</h2>
        </div>
        {href && (
          <Link href={href} className="rail__more">
            <span>Xem tất cả</span>
            <ChevronRightIcon size={15} />
          </Link>
        )}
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
          className="rail__track no-scrollbar"
          onScroll={updateArrows}
        >
          {items.map((item, idx) => (
            <div
              key={item?.slug || item?._id || idx}
              className={wide ? "rail__item--wide" : "rail__item"}
            >
              {renderItem ? renderItem(item, idx) : <MovieCard item={item} />}
            </div>
          ))}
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
