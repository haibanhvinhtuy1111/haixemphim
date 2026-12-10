const BASE = process.env.API_BASE || "https://vsmov.com/api";

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";

const str = (v) =>
  typeof v === "string" || typeof v === "number" ? String(v).trim() : "";

export const CATEGORIES = [
  { key: "phim-moi-cap-nhat", label: "Mới cập nhật" },
  { key: "phim-bo", label: "Phim bộ" },
  { key: "phim-le", label: "Phim lẻ" },
  { key: "hoat-hinh", label: "Hoạt hình" },
  { key: "tv-shows", label: "TV Shows" }
];

export const GENRES = [
  { key: "hanh-dong", label: "Hành động" },
  { key: "tinh-cam", label: "Tình cảm" },
  { key: "hai-huoc", label: "Hài hước" },
  { key: "kinh-di", label: "Kinh dị" },
  { key: "vien-tuong", label: "Viễn tưởng" },
  { key: "co-trang", label: "Cổ trang" },
  { key: "tam-ly", label: "Tâm lý" },
  { key: "hinh-su", label: "Hình sự" },
  { key: "phieu-luu", label: "Phiêu lưu" },
  { key: "vo-thuat", label: "Võ thuật" },
  { key: "gia-dinh", label: "Gia đình" },
  { key: "bi-an", label: "Bí ẩn" }
];

export const COUNTRIES = [
  { key: "han-quoc", label: "Hàn Quốc" },
  { key: "trung-quoc", label: "Trung Quốc" },
  { key: "au-my", label: "Âu Mỹ" },
  { key: "nhat-ban", label: "Nhật Bản" },
  { key: "thai-lan", label: "Thái Lan" },
  { key: "viet-nam", label: "Việt Nam" },
  { key: "hong-kong", label: "Hồng Kông" },
  { key: "dai-loan", label: "Đài Loan" }
];

export const YEARS = [
  "2026",
  "2025",
  "2024",
  "2023",
  "2022",
  "2021",
  "2020",
  "2019",
  "2018",
  "2017",
  "2016",
  "2015"
];

export const SORT_OPTIONS = [
  { key: "newest", label: "Mới cập nhật" },
  { key: "tmdb", label: "Điểm TMDB cao nhất" },
  { key: "year", label: "Năm phát hành mới nhất" }
];

async function getUrl(url, revalidate = 300, timeoutMs = 5500) {
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": UA, Accept: "application/json" },
      next: { revalidate },
      signal: AbortSignal.timeout(timeoutMs)
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

async function get(path, revalidate = 300, timeoutMs = 5500) {
  return getUrl(`${BASE}${path}`, revalidate, timeoutMs);
}

function resolveImg(u, cdn = "") {
  if (!u || typeof u !== "string") return "";
  const s = u.trim();
  if (!s || s === "[object Object]") return "";
  if (/^https?:\/\//i.test(s)) return s;

  const clean = s.replace(/^\/+/, "");
  if (clean.startsWith("upload/")) {
    const base = cdn ? cdn.replace(/\/+$/, "") : "https://phimimg.com";
    return `${base}/${clean}`;
  }
  if (clean.startsWith("uploads/")) {
    const base = cdn ? cdn.replace(/\/+$/, "") : "https://img.ophim.live";
    return `${base}/${clean}`;
  }
  if (cdn) {
    const base = cdn.replace(/\/+$/, "");
    if (base.includes("ophim") && !clean.startsWith("uploads/")) {
      return `${base}/uploads/movies/${clean}`;
    }
    return `${base}/${clean}`;
  }
  if (clean.startsWith("storage/")) return `https://vsmov.com/${clean}`;
  return `https://vsmov.com/storage/images/${clean}`;
}

export function img(u) {
  return resolveImg(u);
}

// Chỉ trích xuất các trường chuẩn, tuyệt đối không dùng ...it để tránh lọt Object lạ
function normalizeItem(it, cdn = "") {
  if (!it || typeof it !== "object" || Array.isArray(it)) return null;
  const name = str(it.name);
  const slug = str(it.slug);
  if (!name || !slug) return null;

  const poster = resolveImg(it.poster_url, cdn);
  const thumb = resolveImg(it.thumb_url, cdn);

  return {
    _id: str(it._id || slug),
    name,
    slug,
    origin_name: str(it.origin_name || it.original_name),
    year: str(it.year),
    quality: str(it.quality),
    lang: str(it.lang),
    episode_current: str(it.episode_current),
    episode_total: str(it.episode_total),
    time: str(it.time),
    content: str(it.content),
    trailer_url: str(it.trailer_url),
    type: str(it.type),
    status: str(it.status),
    poster_url: poster || thumb,
    thumb_url: thumb || poster,
    category: Array.isArray(it.category)
      ? it.category
          .map((c) => ({
            id: str(c?.id),
            name: str(c?.name),
            slug: str(c?.slug)
          }))
          .filter((c) => c.name)
      : [],
    country: Array.isArray(it.country)
      ? it.country
          .map((c) => ({
            id: str(c?.id),
            name: str(c?.name),
            slug: str(c?.slug)
          }))
          .filter((c) => c.name)
      : [],
    actor: Array.isArray(it.actor) ? it.actor.map((a) => str(a)).filter(Boolean) : [],
    director: Array.isArray(it.director)
      ? it.director.map((d) => str(d)).filter(Boolean)
      : [],
    tmdb: {
      type: str(it.tmdb?.type),
      id: str(it.tmdb?.id),
      vote_average: str(it.tmdb?.vote_average)
    }
  };
}

function pickItems(j) {
  if (!j || typeof j !== "object") return [];
  const cands = [
    j.items,
    j.data?.items,
    j.data?.data,
    j.movies?.data,
    j.movies,
    j.results,
    j.data
  ];
  const arr = cands.find((c) => Array.isArray(c)) || [];
  const cdn = str(
    j.pathImage || j.data?.APP_DOMAIN_CDN_IMAGE || j.APP_DOMAIN_CDN_IMAGE
  );
  return arr.map((it) => normalizeItem(it, cdn)).filter(Boolean);
}

function pickPages(j) {
  if (!j || typeof j !== "object") return 1;
  const p =
    j?.pagination ||
    j?.data?.params?.pagination ||
    j?.paginate ||
    j?.data ||
    {};
  const total = Number(
    p.totalPages || p.total_pages || p.last_page || p.total_page
  );
  if (total && !Number.isNaN(total)) return Math.max(1, total);
  const items = Number(p.totalItems || p.total_items || p.total);
  const per = Number(p.totalItemsPerPage || p.per_page || p.limit || 24);
  if (items && per) return Math.max(1, Math.ceil(items / per));
  return 1;
}

function sortMovieList(items, sort = "newest") {
  if (!Array.isArray(items) || items.length <= 1) return items || [];
  if (sort === "tmdb") {
    return [...items].sort((a, b) => {
      const va = Number(a?.tmdb?.vote_average) || 0;
      const vb = Number(b?.tmdb?.vote_average) || 0;
      if (vb !== va) return vb - va;
      return (Number(b?.year) || 0) - (Number(a?.year) || 0);
    });
  }
  if (sort === "year") {
    return [...items].sort((a, b) => {
      const ya = Number(a?.year) || 0;
      const yb = Number(b?.year) || 0;
      if (yb !== ya) return yb - ya;
      return (Number(b?.tmdb?.vote_average) || 0) - (Number(a?.tmdb?.vote_average) || 0);
    });
  }
  return items;
}

export async function getList(type = "phim-moi-cap-nhat", page = 1) {
  try {
    const cleanType = str(type) || "phim-moi-cap-nhat";
    const pg = Math.max(1, Number(page) || 1);

    const vsmovPaths =
      cleanType === "phim-moi-cap-nhat"
        ? [`/danh-sach/phim-moi-cap-nhat?page=${pg}`]
        : [
            `/danh-sach/${cleanType}?page=${pg}`,
            `/the-loai/${cleanType}?page=${pg}`,
            `/quoc-gia/${cleanType}?page=${pg}`
          ];

    for (const path of vsmovPaths) {
      const j = await get(path, 300, 4500);
      const items = pickItems(j);
      if (items.length > 0) {
        return { items, totalPages: pickPages(j) };
      }
    }

    const fallbackUrls =
      cleanType === "phim-moi-cap-nhat"
        ? [
            `https://phimapi.com/danh-sach/phim-moi-cap-nhat?page=${pg}`,
            `https://ophim1.com/danh-sach/phim-moi-cap-nhat?page=${pg}`
          ]
        : [
            `https://phimapi.com/v1/api/danh-sach/${cleanType}?page=${pg}&limit=24`,
            `https://phimapi.com/v1/api/the-loai/${cleanType}?page=${pg}&limit=24`,
            `https://phimapi.com/v1/api/quoc-gia/${cleanType}?page=${pg}&limit=24`
          ];

    for (const url of fallbackUrls) {
      const j = await getUrl(url, 300, 4500);
      const items = pickItems(j);
      if (items.length > 0) {
        return { items, totalPages: pickPages(j) };
      }
    }

    return { items: [], totalPages: 1 };
  } catch {
    return { items: [], totalPages: 1 };
  }
}

export async function getByGenre(genreSlug, page = 1) {
  try {
    const clean = str(genreSlug);
    if (!clean) return { items: [], totalPages: 1 };
    const pg = Math.max(1, Number(page) || 1);

    const sources = [
      `${BASE}/the-loai/${encodeURIComponent(clean)}?page=${pg}`,
      `https://phimapi.com/v1/api/the-loai/${encodeURIComponent(clean)}?page=${pg}&limit=24`
    ];

    for (const url of sources) {
      const j = await getUrl(url, 300, 4500);
      const items = pickItems(j);
      if (items.length > 0) {
        return { items, totalPages: pickPages(j) };
      }
    }
    return { items: [], totalPages: 1 };
  } catch {
    return { items: [], totalPages: 1 };
  }
}

export async function getByCountry(countrySlug, page = 1) {
  try {
    const clean = str(countrySlug);
    if (!clean) return { items: [], totalPages: 1 };
    const pg = Math.max(1, Number(page) || 1);

    const sources = [
      `${BASE}/quoc-gia/${encodeURIComponent(clean)}?page=${pg}`,
      `https://phimapi.com/v1/api/quoc-gia/${encodeURIComponent(clean)}?page=${pg}&limit=24`
    ];

    for (const url of sources) {
      const j = await getUrl(url, 300, 4500);
      const items = pickItems(j);
      if (items.length > 0) {
        return { items, totalPages: pickPages(j) };
      }
    }
    return { items: [], totalPages: 1 };
  } catch {
    return { items: [], totalPages: 1 };
  }
}

/**
 * Combined multi-filter catalog query supporting Type + Genre + Country + Year + Sort simultaneously.
 */
export async function getFilteredMovies({
  type = "",
  genre = "",
  country = "",
  year = "",
  sort = "newest",
  page = 1
} = {}) {
  try {
    const cleanType = str(type);
    const cleanGenre = str(genre);
    const cleanCountry = str(country);
    const cleanYear = str(year);
    const cleanSort = str(sort) || "newest";
    const pg = Math.max(1, Number(page) || 1);

    const activeCount = [cleanType, cleanGenre, cleanCountry, cleanYear].filter(Boolean).length;
    const needsMultiApi = activeCount > 1 || Boolean(cleanYear) || cleanSort !== "newest";

    // Single basic filter without year/sort -> fast VSMOV primary with PhimAPI fallback
    if (!needsMultiApi) {
      if (cleanGenre) return getByGenre(cleanGenre, pg);
      if (cleanCountry) return getByCountry(cleanCountry, pg);
      return getList(cleanType || "phim-moi-cap-nhat", pg);
    }

    const params = new URLSearchParams();
    params.set("page", String(pg));
    params.set("limit", "24");
    params.set("sort_field", cleanSort === "year" ? "year" : "modified.time");
    params.set("sort_type", "desc");

    let endpoint = "";
    if (cleanType) {
      endpoint = `https://phimapi.com/v1/api/danh-sach/${encodeURIComponent(cleanType)}`;
      if (cleanGenre) params.set("category", cleanGenre);
      if (cleanCountry) params.set("country", cleanCountry);
      if (cleanYear) params.set("year", cleanYear);
    } else if (cleanGenre) {
      endpoint = `https://phimapi.com/v1/api/the-loai/${encodeURIComponent(cleanGenre)}`;
      if (cleanCountry) params.set("country", cleanCountry);
      if (cleanYear) params.set("year", cleanYear);
    } else if (cleanCountry) {
      endpoint = `https://phimapi.com/v1/api/quoc-gia/${encodeURIComponent(cleanCountry)}`;
      if (cleanYear) params.set("year", cleanYear);
    } else if (cleanYear) {
      endpoint = `https://phimapi.com/v1/api/nam/${encodeURIComponent(cleanYear)}`;
    } else {
      endpoint = "https://phimapi.com/v1/api/danh-sach/phim-moi-cap-nhat";
    }

    const j = await getUrl(`${endpoint}?${params.toString()}`, 240, 5500);
    const items = pickItems(j);
    if (items.length > 0) {
      return {
        items: sortMovieList(items, cleanSort),
        totalPages: pickPages(j)
      };
    }

    // Fallback: fetch base list and filter client-side if multi-endpoint returned empty
    const base = cleanGenre
      ? await getByGenre(cleanGenre, pg)
      : cleanCountry
      ? await getByCountry(cleanCountry, pg)
      : await getList(cleanType || "phim-moi-cap-nhat", pg);

    let fallbackItems = base.items || [];
    if (cleanYear) {
      const yearFiltered = fallbackItems.filter((it) => str(it.year) === cleanYear);
      if (yearFiltered.length > 0) fallbackItems = yearFiltered;
    }
    return {
      items: sortMovieList(fallbackItems, cleanSort),
      totalPages: base.totalPages || 1
    };
  } catch {
    return { items: [], totalPages: 1 };
  }
}

export async function search(keyword, page = 1) {
  try {
    const kw = str(keyword);
    if (!kw) return { items: [], totalPages: 1 };
    const pg = Math.max(1, Number(page) || 1);

    const [vs, kk] = await Promise.all([
      get(`/tim-kiem?keyword=${encodeURIComponent(kw)}&page=${pg}`, 60, 4500),
      getUrl(
        `https://phimapi.com/v1/api/tim-kiem?keyword=${encodeURIComponent(kw)}&page=${pg}&limit=24`,
        60,
        4500
      )
    ]);

    const vsItems = pickItems(vs);
    if (vsItems.length > 0) return { items: vsItems, totalPages: pickPages(vs) };

    const kkItems = pickItems(kk);
    if (kkItems.length > 0) return { items: kkItems, totalPages: pickPages(kk) };

    return { items: [], totalPages: 1 };
  } catch {
    return { items: [], totalPages: 1 };
  }
}

function findEpisodes(o, depth = 0) {
  if (!o || depth > 5) return null;
  if (Array.isArray(o)) {
    if (
      o.length &&
      o[0] &&
      typeof o[0] === "object" &&
      (o[0].server_data || o[0].items || o[0].episodes)
    ) {
      return o;
    }
    for (const v of o) {
      const r = findEpisodes(v, depth + 1);
      if (r) return r;
    }
    return null;
  }
  if (typeof o === "object") {
    for (const k of Object.keys(o)) {
      const r = findEpisodes(o[k], depth + 1);
      if (r) return r;
    }
  }
  return null;
}

function findMovie(j) {
  if (!j || typeof j !== "object") return null;
  const cands = [j.movie, j.data?.movie, j.data?.item, j.item, j.data, j];
  const m =
    cands.find(
      (c) => c && typeof c === "object" && !Array.isArray(c) && str(c.name)
    ) || null;
  if (!m) return null;
  const cdn = str(
    j.pathImage || j.data?.APP_DOMAIN_CDN_IMAGE || j.APP_DOMAIN_CDN_IMAGE
  );
  return normalizeItem(m, cdn);
}

/**
 * Fetch lightweight movie detail (without backup server crawl) for Hero Billboard & Quick Preview Modal.
 */
export async function getMovieBrief(slug) {
  try {
    const cleanSlug = str(slug);
    if (!cleanSlug) return null;
    const baseSlug = cleanSlug.replace(/-\d{5,}$/, "");

    const [vsJson, kkJson] = await Promise.all([
      get(`/phim/${encodeURIComponent(cleanSlug)}`, 600, 3800),
      getUrl(`https://phimapi.com/phim/${encodeURIComponent(baseSlug)}`, 600, 3800)
    ]);

    const vsMovie = vsJson && vsJson.status !== false ? findMovie(vsJson) : null;
    const kkMovie = findMovie(kkJson);

    if (vsMovie && kkMovie && isSameMovie(vsMovie, kkMovie)) {
      return {
        ...kkMovie,
        ...vsMovie,
        content: vsMovie.content || kkMovie.content,
        trailer_url: vsMovie.trailer_url || kkMovie.trailer_url,
        poster_url: vsMovie.poster_url || kkMovie.poster_url,
        thumb_url: vsMovie.thumb_url || kkMovie.thumb_url,
        category: vsMovie.category?.length ? vsMovie.category : kkMovie.category,
        country: vsMovie.country?.length ? vsMovie.country : kkMovie.country,
        actor: vsMovie.actor?.length ? vsMovie.actor : kkMovie.actor,
        director: vsMovie.director?.length ? vsMovie.director : kkMovie.director,
        tmdb: {
          ...kkMovie.tmdb,
          ...vsMovie.tmdb,
          vote_average:
            Number(vsMovie.tmdb?.vote_average) > 0
              ? vsMovie.tmdb.vote_average
              : kkMovie.tmdb?.vote_average || ""
        }
      };
    }

    return vsMovie || kkMovie || null;
  } catch {
    return null;
  }
}

/**
 * Fetch curated Netflix-style homepage rails, Top 10 Trending, and enriched hero items in parallel.
 */
export async function getHomeData() {
  const [latest, series, movies, anime, action, korea, kkHot] = await Promise.all([
    getList("phim-moi-cap-nhat", 1),
    getList("phim-bo", 1),
    getList("phim-le", 1),
    getList("hoat-hinh", 1),
    getByGenre("hanh-dong", 1),
    getByCountry("han-quoc", 1),
    getUrl(
      "https://phimapi.com/v1/api/danh-sach/phim-moi-cap-nhat?page=1&limit=20",
      300,
      4500
    )
  ]);

  const heroCandidates = (latest.items || []).slice(0, 5);
  const enrichedHero = await Promise.all(
    heroCandidates.map(async (item) => {
      const brief = await getMovieBrief(item.slug);
      if (!brief) return item;
      return {
        ...item,
        ...brief,
        poster_url: brief.poster_url || item.poster_url,
        thumb_url: brief.thumb_url || item.thumb_url
      };
    })
  );

  // Curate Top 10 Trending by blending newest high-TMDB titles (deduplicated)
  const topPool = [
    ...pickItems(kkHot),
    ...(latest.items || []),
    ...(series.items || []).slice(0, 8),
    ...(movies.items || []).slice(0, 8)
  ];
  const seen = new Set();
  const dedupedPool = [];
  for (const it of topPool) {
    if (!it?.slug || seen.has(it.slug)) continue;
    seen.add(it.slug);
    dedupedPool.push(it);
  }
  const topTen = dedupedPool
    .sort((a, b) => {
      const va = Number(a?.tmdb?.vote_average) || 0;
      const vb = Number(b?.tmdb?.vote_average) || 0;
      const ya = Number(a?.year) || 0;
      const yb = Number(b?.year) || 0;
      const scoreA = va * 2 + (ya >= 2024 ? 3 : 0);
      const scoreB = vb * 2 + (yb >= 2024 ? 3 : 0);
      return scoreB - scoreA;
    })
    .slice(0, 10);

  return {
    hero: enrichedHero.filter(Boolean),
    topTen,
    rails: [
      {
        id: "latest",
        title: "Mới cập nhật hôm nay",
        href: "/?type=phim-moi-cap-nhat",
        items: latest.items || []
      },
      {
        id: "series",
        title: "Phim bộ đang thịnh hành",
        href: "/?type=phim-bo",
        items: series.items || []
      },
      {
        id: "movies",
        title: "Phim lẻ tuyển chọn",
        href: "/?type=phim-le",
        items: movies.items || []
      },
      {
        id: "korea",
        title: "Phim Hàn Quốc nổi bật",
        href: "/?country=han-quoc",
        items: korea.items || []
      },
      {
        id: "action",
        title: "Hành động kịch tính",
        href: "/?genre=hanh-dong",
        items: action.items || []
      },
      {
        id: "anime",
        title: "Hoạt hình & Anime",
        href: "/?type=hoat-hinh",
        items: anime.items || []
      }
    ].filter((r) => r.items.length > 0)
  };
}

function cleanTitle(s) {
  if (!s || typeof s !== "string") return "";
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/\([^)]*\)/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function isSameMovie(a, b) {
  if (!a || !b) return false;
  if (a.tmdb?.id && b.tmdb?.id && str(a.tmdb.id) === str(b.tmdb.id)) {
    return true;
  }

  const nameA = cleanTitle(a.name);
  const nameB = cleanTitle(b.name);
  const origA = cleanTitle(a.origin_name || a.original_name);
  const origB = cleanTitle(b.origin_name || b.original_name);

  if (origA && origB && (origA === origB || origA.includes(origB) || origB.includes(origA))) {
    return true;
  }
  if (nameA && nameB && (nameA === nameB || nameA.includes(nameB) || nameB.includes(nameA))) {
    return true;
  }
  if (nameA && origB && nameA === origB) return true;
  if (origA && nameB && origA === nameB) return true;

  return false;
}

function formatServers(raw, labelPrefix = "", extraMeta = {}) {
  return (Array.isArray(raw) ? raw : [])
    .map((s, idx) => {
      const list = s.server_data || s.items || s.episodes || [];
      const normalized = (Array.isArray(list) ? list : [])
        .map((ep) => ({
          name: str(ep?.name || ep?.slug),
          slug: str(ep?.slug || ep?.name),
          link_m3u8: str(ep?.link_m3u8 || ep?.m3u8),
          link_embed: str(ep?.link_embed || ep?.embed)
        }))
        .filter((ep) => ep.link_m3u8 || ep.link_embed);

      return {
        server_name: `${labelPrefix}${str(s?.server_name || s?.name) || `Server #${idx + 1}`}`,
        preferEmbed: Boolean(extraMeta.preferEmbed),
        source: extraMeta.source || "vsmov",
        server_data: normalized
      };
    })
    .filter((s) => s.server_data.length > 0);
}

function dedupeServers(list) {
  const seen = new Set();
  const out = [];
  for (const sv of list) {
    if (!sv?.server_data?.length) continue;
    const first = sv.server_data[0];
    const sig = `${sv.server_name}|${first.link_embed || first.link_m3u8}`;
    if (seen.has(sig)) continue;
    seen.add(sig);
    out.push(sv);
  }
  return out;
}

/**
 * Fast initial movie loader for SSR (~300-600ms):
 * Runs VSMOV + direct KKPhim slug lookup in parallel without blocking on slow title searches.
 * Prioritizes reliable direct streams (Bản Sạch KK Embed & VSMOV Direct) ahead of Proxy fallback.
 */
export async function getMovieFast(slug) {
  try {
    const cleanSlug = str(slug);
    if (!cleanSlug) return null;
    const baseSlug = cleanSlug.replace(/-\d{5,}$/, "");

    const [vsJson, kkJson] = await Promise.all([
      get(`/phim/${encodeURIComponent(cleanSlug)}`, 600, 4500),
      getUrl(`https://phimapi.com/phim/${encodeURIComponent(baseSlug)}`, 600, 3500)
    ]);

    const vsMovie = vsJson && vsJson.status !== false ? findMovie(vsJson) : null;
    const kkMovie = findMovie(kkJson);

    const vsRaw = vsMovie
      ? vsJson.episodes ||
        vsJson.data?.item?.episodes ||
        vsJson.movie?.episodes ||
        findEpisodes(vsJson) ||
        []
      : [];

    const vsmovDirect = formatServers(vsRaw, "", {
      preferEmbed: true,
      source: "vsmov"
    });

    const vsmovProxy = vsmovDirect.map((s) => ({
      server_name: `${s.server_name} (Proxy)`,
      preferEmbed: true,
      source: "proxy",
      server_data: s.server_data.map((ep) => ({
        ...ep,
        link_embed: ep.link_embed
          ? `/api/debug?embed=${encodeURIComponent(ep.link_embed)}`
          : ""
      }))
    }));

    const kkMatchOk =
      kkMovie && (!vsMovie || isSameMovie(vsMovie, kkMovie));

    // KKPhim direct m3u8 domains (kvp1202/phim1280/kkphimplayer) require signed resolution via player.phimapi.com
    const kkServers = kkMatchOk
      ? formatServers(kkJson?.episodes || findEpisodes(kkJson), "Bản Sạch KK · ", {
          preferEmbed: true,
          source: "kkphim"
        })
      : [];

    let finalMovie = vsMovie || kkMovie;
    if (vsMovie && kkMatchOk) {
      finalMovie = {
        ...kkMovie,
        ...vsMovie,
        content: vsMovie.content || kkMovie.content,
        trailer_url: vsMovie.trailer_url || kkMovie.trailer_url,
        poster_url: vsMovie.poster_url || kkMovie.poster_url,
        thumb_url: vsMovie.thumb_url || kkMovie.thumb_url,
        category: vsMovie.category?.length ? vsMovie.category : kkMovie.category,
        country: vsMovie.country?.length ? vsMovie.country : kkMovie.country,
        actor: vsMovie.actor?.length ? vsMovie.actor : kkMovie.actor,
        director: vsMovie.director?.length ? vsMovie.director : kkMovie.director,
        tmdb: {
          ...kkMovie.tmdb,
          ...vsMovie.tmdb,
          vote_average:
            Number(vsMovie.tmdb?.vote_average) > 0
              ? vsMovie.tmdb.vote_average
              : kkMovie.tmdb?.vote_average || ""
        }
      };
    }

    if (!finalMovie) {
      // Last-chance direct lookup on OPhim if both VSMOV and KK missed
      const opJson = await getUrl(
        `https://ophim1.com/v1/api/phim/${encodeURIComponent(baseSlug)}`,
        600,
        3500
      );
      const opMovie = findMovie(opJson);
      if (!opMovie) return null;
      const opServers = formatServers(
        opJson?.data?.item?.episodes || findEpisodes(opJson),
        "Bản Sạch OP · ",
        { preferEmbed: false, source: "ophim" }
      );
      return {
        movie: opMovie,
        episodes: dedupeServers(opServers),
        hasCleanServer: opServers.length > 0
      };
    }

    // Order: Clean KK (reliable embed) -> Direct VSMOV (works natively) -> Proxy fallback (last)
    const episodes = dedupeServers([...kkServers, ...vsmovDirect, ...vsmovProxy]);

    return {
      movie: finalMovie,
      episodes,
      hasCleanServer: kkServers.length > 0
    };
  } catch {
    return null;
  }
}

/**
 * Background server discovery used by /api/servers to find clean backup servers by title/tmdb
 * without blocking initial page rendering.
 */
export async function findBackupServers({ slug = "", name = "", origin_name = "", tmdbId = "" } = {}) {
  try {
    const cleanSlug = str(slug);
    const baseSlug = cleanSlug.replace(/-\d{5,}$/, "");
    const targetMovie = {
      name: str(name),
      origin_name: str(origin_name),
      tmdb: { id: str(tmdbId) }
    };

    const servers = [];

    // 1. Direct slug probe on KK, OP, NC with tight timeouts
    const [kkDirect, opDirect, ncDirect] = await Promise.all([
      baseSlug ? getUrl(`https://phimapi.com/phim/${encodeURIComponent(baseSlug)}`, 600, 3500) : null,
      baseSlug ? getUrl(`https://ophim1.com/v1/api/phim/${encodeURIComponent(baseSlug)}`, 600, 3000) : null,
      baseSlug ? getUrl(`https://phim.nguonc.com/api/film/${encodeURIComponent(baseSlug)}`, 600, 2500) : null
    ]);

    const kkM = findMovie(kkDirect);
    const opM = findMovie(opDirect);
    const ncM = findMovie(ncDirect);

    if (kkM && (!targetMovie.name || isSameMovie(targetMovie, kkM))) {
      servers.push(
        ...formatServers(kkDirect?.episodes || findEpisodes(kkDirect), "Bản Sạch KK · ", {
          preferEmbed: true,
          source: "kkphim"
        })
      );
    }
    if (opM && (!targetMovie.name || isSameMovie(targetMovie, opM))) {
      servers.push(
        ...formatServers(opDirect?.data?.item?.episodes || findEpisodes(opDirect), "Bản Sạch OP · ", {
          preferEmbed: false,
          source: "ophim"
        })
      );
    }
    if (ncM && (!targetMovie.name || isSameMovie(targetMovie, ncM))) {
      servers.push(
        ...formatServers(ncDirect?.movie?.episodes || findEpisodes(ncDirect), "Bản Sạch NC · ", {
          preferEmbed: true,
          source: "nguonc"
        })
      );
    }

    if (servers.length > 0) {
      return dedupeServers(servers);
    }

    // 2. Title search fallback on KKPhim & OPhim when slug differs (e.g. slugs with numeric suffix)
    const keywords = [...new Set([targetMovie.name, targetMovie.origin_name].filter(Boolean))];
    for (const kw of keywords) {
      const [kkSr, opSr] = await Promise.all([
        getUrl(
          `https://phimapi.com/v1/api/tim-kiem?keyword=${encodeURIComponent(kw)}&limit=8`,
          600,
          3800
        ),
        getUrl(
          `https://ophim1.com/v1/api/tim-kiem?keyword=${encodeURIComponent(kw)}`,
          600,
          3000
        )
      ]);

      const kkMatch = pickItems(kkSr).find((it) => isSameMovie(targetMovie, it));
      const opMatch = pickItems(opSr).find((it) => isSameMovie(targetMovie, it));

      const [kkDetail, opDetail] = await Promise.all([
        kkMatch?.slug
          ? getUrl(`https://phimapi.com/phim/${encodeURIComponent(kkMatch.slug)}`, 600, 3800)
          : null,
        opMatch?.slug
          ? getUrl(`https://ophim1.com/v1/api/phim/${encodeURIComponent(opMatch.slug)}`, 600, 3000)
          : null
      ]);

      if (kkDetail) {
        servers.push(
          ...formatServers(kkDetail.episodes || findEpisodes(kkDetail), "Bản Sạch KK · ", {
            preferEmbed: true,
            source: "kkphim"
          })
        );
      }
      if (opDetail) {
        servers.push(
          ...formatServers(
            opDetail.data?.item?.episodes || findEpisodes(opDetail),
            "Bản Sạch OP · ",
            { preferEmbed: false, source: "ophim" }
          )
        );
      }

      if (servers.length > 0) break;
    }

    return dedupeServers(servers);
  } catch {
    return [];
  }
}

export async function getMovie(slug) {
  return getMovieFast(slug);
}
