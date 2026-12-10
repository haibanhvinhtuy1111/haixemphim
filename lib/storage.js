"use client";

export const STORAGE_EVENT = "hx:storage-updated";

function emitStorageUpdate() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(STORAGE_EVENT));
}

function readJson(key, fallback) {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key, value) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    emitStorageUpdate();
  } catch {}
}

export function getFavorites() {
  const list = readJson("hx_favorites", []);
  return Array.isArray(list) ? list : [];
}

export function isFavorite(slug) {
  if (!slug) return false;
  return getFavorites().some((f) => f?.slug === slug);
}

export function toggleFavorite(movie) {
  if (!movie?.slug) return false;
  const favs = getFavorites();
  const exists = favs.some((f) => f?.slug === movie.slug);
  let next;
  if (exists) {
    next = favs.filter((f) => f?.slug !== movie.slug);
  } else {
    const item = {
      slug: movie.slug,
      name: movie.name || "",
      origin_name: movie.origin_name || "",
      poster_url: movie.poster_url || movie.thumb_url || "",
      thumb_url: movie.thumb_url || movie.poster_url || "",
      year: movie.year || "",
      quality: movie.quality || "",
      episode_current: movie.episode_current || "",
      tmdb: movie.tmdb || undefined,
      savedAt: Date.now()
    };
    next = [item, ...favs.filter((f) => f?.slug !== movie.slug)].slice(0, 60);
  }
  writeJson("hx_favorites", next);
  return !exists;
}

export function clearFavorites() {
  writeJson("hx_favorites", []);
}

export function getHistory() {
  const list = readJson("hx_history", []);
  return Array.isArray(list) ? list : [];
}

export function saveHistoryItem(movie, extra = {}) {
  if (!movie?.slug) return;
  const history = getHistory();
  const existing = history.find((h) => h?.slug === movie.slug) || {};
  const item = {
    slug: movie.slug,
    name: movie.name || existing.name || "",
    origin_name: movie.origin_name || existing.origin_name || "",
    poster_url: movie.poster_url || existing.poster_url || movie.thumb_url || "",
    thumb_url: movie.thumb_url || existing.thumb_url || movie.poster_url || "",
    year: movie.year || existing.year || "",
    quality: movie.quality || existing.quality || "",
    epName: extra.epName ?? existing.epName ?? "",
    time: typeof extra.time === "number" ? extra.time : existing.time || 0,
    duration:
      typeof extra.duration === "number" && extra.duration > 0
        ? extra.duration
        : existing.duration || 0,
    updatedAt: Date.now()
  };
  const filtered = history.filter((h) => h?.slug !== movie.slug);
  writeJson("hx_history", [item, ...filtered].slice(0, 30));
}

export function removeHistoryItem(slug) {
  if (!slug) return;
  const next = getHistory().filter((h) => h?.slug !== slug);
  writeJson("hx_history", next);
}

export function clearHistory() {
  writeJson("hx_history", []);
}

export function getProgress(slug) {
  if (!slug) return null;
  return readJson(`hx_progress_${slug}`, null);
}

export function saveProgress(slug, patch) {
  if (!slug) return;
  const key = `hx_progress_${slug}`;
  const prev = readJson(key, {}) || {};
  const next = { ...prev, ...patch, updatedAt: Date.now() };
  try {
    window.localStorage.setItem(key, JSON.stringify(next));
  } catch {}
}

export function getRecentSearches() {
  const list = readJson("hx_recent_searches", []);
  return Array.isArray(list) ? list : [];
}

export function addRecentSearch(keyword) {
  const clean = String(keyword || "").trim();
  if (clean.length < 2) return;
  const list = getRecentSearches().filter(
    (item) => item.toLowerCase() !== clean.toLowerCase()
  );
  writeJson("hx_recent_searches", [clean, ...list].slice(0, 10));
}

export function removeRecentSearch(keyword) {
  const next = getRecentSearches().filter((item) => item !== keyword);
  writeJson("hx_recent_searches", next);
}

export function clearRecentSearches() {
  writeJson("hx_recent_searches", []);
}

export function formatClock(seconds) {
  const s = Math.max(0, Math.floor(Number(seconds) || 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const pad = (n) => String(n).padStart(2, "0");
  return h > 0 ? `${h}:${pad(m)}:${pad(sec)}` : `${m}:${pad(sec)}`;
}

export function formatRemaining(time, duration) {
  const t = Number(time) || 0;
  const d = Number(duration) || 0;
  if (!d || d <= t) return "";
  const remMin = Math.max(1, Math.round((d - t) / 60));
  return `Còn ${remMin} phút`;
}
