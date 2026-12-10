"use client";
import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { getFavorites, getHistory, STORAGE_EVENT } from "../lib/storage";
import { BookmarkIcon, CompassIcon, HomeIcon, SearchIcon } from "./Icons";

function BottomNavInner() {
  const path = usePathname();
  const searchParams = useSearchParams();
  const [libraryCount, setLibraryCount] = useState(0);

  const hasFilter = Boolean(
    searchParams.get("type") ||
      searchParams.get("genre") ||
      searchParams.get("country") ||
      searchParams.get("year") ||
      searchParams.get("sort")
  );

  useEffect(() => {
    const sync = () => {
      setLibraryCount(getFavorites().length + getHistory().length);
    };
    sync();
    window.addEventListener(STORAGE_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(STORAGE_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const tabs = [
    {
      href: "/",
      label: "Trang chủ",
      icon: HomeIcon,
      active: path === "/" && !hasFilter
    },
    {
      href: "/?type=phim-moi-cap-nhat",
      label: "Khám phá",
      icon: CompassIcon,
      active: path === "/" && hasFilter
    },
    {
      href: "/tim-kiem",
      label: "Tìm kiếm",
      icon: SearchIcon,
      active: path.startsWith("/tim-kiem")
    },
    {
      href: "/tu-phim",
      label: "Tủ phim",
      icon: BookmarkIcon,
      active: path.startsWith("/tu-phim"),
      badge: libraryCount
    }
  ];

  return (
    <nav className="bottom-nav" aria-label="Điều hướng di động">
      {tabs.map((tab) => {
        const Icon = tab.icon;
        return (
          <Link
            key={tab.label}
            href={tab.href}
            className={`bottom-nav__item ${tab.active ? "bottom-nav__item--active" : ""}`}
          >
            <span className="bottom-nav__icon">
              <Icon size={20} />
              {tab.badge > 0 && (
                <span className="bottom-nav__dot">
                  {tab.badge > 99 ? "99" : tab.badge}
                </span>
              )}
            </span>
            <span>{tab.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

export default function BottomNav() {
  return (
    <Suspense fallback={null}>
      <BottomNavInner />
    </Suspense>
  );
}
