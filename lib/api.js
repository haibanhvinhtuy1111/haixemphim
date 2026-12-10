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

async function getUrl(url, revalidate = 300, timeoutMs = 6500) {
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

async function get(path, revalidate = 300, timeoutMs = 6500) {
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
            `/quoc-gia/${cleanType}?page=${pg}`,
            `/v1/api/danh-sach/${cleanType}?page=${pg}`,
            `/v1/api/the-loai/${cleanType}?page=${pg}`
          ];

    for (const path of vsmovPaths) {
      const j = await get(path);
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
            `https://ophim1.com/v1/api/danh-sach/${cleanType}?page=${pg}`,
            `https://phimapi.com/v1/api/the-loai/${cleanType}?page=${pg}&limit=24`,
            `https://ophim1.com/v1/api/the-loai/${cleanType}?page=${pg}`,
            `https://phimapi.com/v1/api/quoc-gia/${cleanType}?page=${pg}&limit=24`
          ];

    for (const url of fallbackUrls) {
      const j = await getUrl(url, 300);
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
      `https://phimapi.com/v1/api/the-loai/${encodeURIComponent(clean)}?page=${pg}&limit=24`,
      `https://ophim1.com/v1/api/the-loai/${encodeURIComponent(clean)}?page=${pg}`
    ];

    for (const url of sources) {
      const j = await getUrl(url, 300);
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
      `https://phimapi.com/v1/api/quoc-gia/${encodeURIComponent(clean)}?page=${pg}&limit=24`,
      `https://ophim1.com/v1/api/quoc-gia/${encodeURIComponent(clean)}?page=${pg}`
    ];

    for (const url of sources) {
      const j = await getUrl(url, 300);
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

export async function search(keyword, page = 1) {
  try {
    const kw = str(keyword);
    if (!kw) return { items: [], totalPages: 1 };
    const pg = Math.max(1, Number(page) || 1);

    const [vs, kk, op] = await Promise.all([
      get(`/tim-kiem?keyword=${encodeURIComponent(kw)}&page=${pg}`, 60),
      getUrl(
        `https://phimapi.com/v1/api/tim-kiem?keyword=${encodeURIComponent(kw)}&page=${pg}&limit=24`,
        60
      ),
      getUrl(
        `https://ophim1.com/v1/api/tim-kiem?keyword=${encodeURIComponent(kw)}&page=${pg}`,
        60
      )
    ]);

    const vsItems = pickItems(vs);
    if (vsItems.length > 0) return { items: vsItems, totalPages: pickPages(vs) };

    const kkItems = pickItems(kk);
    if (kkItems.length > 0) return { items: kkItems, totalPages: pickPages(kk) };

    const opItems = pickItems(op);
    if (opItems.length > 0) return { items: opItems, totalPages: pickPages(op) };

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
 * Fetch lightweight movie detail (without backup server crawl) for Hero Billboard enrichment.
 */
export async function getMovieBrief(slug) {
  try {
    const cleanSlug = str(slug);
    if (!cleanSlug) return null;
    const j = await get(`/phim/${encodeURIComponent(cleanSlug)}`, 600, 4500);
    const m = j && j.status !== false ? findMovie(j) : null;
    if (m) return m;
    const kk = await getUrl(
      `https://phimapi.com/phim/${encodeURIComponent(cleanSlug)}`,
      600,
      4500
    );
    return findMovie(kk);
  } catch {
    return null;
  }
}

/**
 * Fetch curated Netflix-style homepage rails and enrich top hero featured items in parallel.
 */
export async function getHomeData() {
  const [latest, series, movies, anime, action, korea] = await Promise.all([
    getList("phim-moi-cap-nhat", 1),
    getList("phim-bo", 1),
    getList("phim-le", 1),
    getList("hoat-hinh", 1),
    getByGenre("hanh-dong", 1),
    getByCountry("han-quoc", 1)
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

  return {
    hero: enrichedHero.filter(Boolean),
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

function formatServers(raw, labelPrefix = "") {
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
        server_data: normalized
      };
    })
    .filter((s) => s.server_data.length > 0);
}

async function getBackupData(slug, baseMovie = null) {
  const baseSlug = str(slug).replace(/-\d{5,}$/, "");
  const candidateSlugs = [...new Set([baseSlug, slug].filter(Boolean))];

  const servers = [];
  let foundMovie = baseMovie;

  for (const s of candidateSlugs) {
    const [kk, op, nc] = await Promise.all([
      getUrl(`https://phimapi.com/phim/${encodeURIComponent(s)}`, 600),
      getUrl(`https://ophim1.com/v1/api/phim/${encodeURIComponent(s)}`, 600),
      getUrl(`https://phim.nguonc.com/api/film/${encodeURIComponent(s)}`, 600)
    ]);

    const kkMovie = findMovie(kk);
    const opMovie = findMovie(op);
    const ncMovie = findMovie(nc);

    if (!foundMovie) {
      foundMovie = kkMovie || opMovie || ncMovie || null;
    }

    if (kkMovie && (!foundMovie || isSameMovie(foundMovie, kkMovie))) {
      servers.push(...formatServers(kk?.episodes || findEpisodes(kk), "Bản Sạch KK · "));
    }
    if (opMovie && (!foundMovie || isSameMovie(foundMovie, opMovie))) {
      servers.push(
        ...formatServers(op?.data?.item?.episodes || findEpisodes(op), "Bản Sạch OP · ")
      );
    }
    if (ncMovie && (!foundMovie || isSameMovie(foundMovie, ncMovie))) {
      servers.push(
        ...formatServers(nc?.movie?.episodes || findEpisodes(nc), "Bản Sạch NC · ")
      );
    }

    if (servers.length > 0) return { movie: foundMovie, servers };
  }

  const keywords = [foundMovie?.name, foundMovie?.origin_name]
    .map((k) => str(k))
    .filter(Boolean);

  for (const kw of keywords) {
    const [kkSr, opSr, ncSr] = await Promise.all([
      getUrl(
        `https://phimapi.com/v1/api/tim-kiem?keyword=${encodeURIComponent(kw)}&limit=8`,
        600
      ),
      getUrl(
        `https://ophim1.com/v1/api/tim-kiem?keyword=${encodeURIComponent(kw)}`,
        600
      ),
      getUrl(
        `https://phim.nguonc.com/api/films/search?keyword=${encodeURIComponent(kw)}`,
        600
      )
    ]);

    const kkMatch = pickItems(kkSr).find((it) => isSameMovie(foundMovie, it));
    const opMatch = pickItems(opSr).find((it) => isSameMovie(foundMovie, it));
    const ncMatch = pickItems(ncSr).find((it) => isSameMovie(foundMovie, it));

    const [kkDetail, opDetail, ncDetail] = await Promise.all([
      kkMatch?.slug
        ? getUrl(`https://phimapi.com/phim/${encodeURIComponent(kkMatch.slug)}`, 600)
        : null,
      opMatch?.slug
        ? getUrl(
            `https://ophim1.com/v1/api/phim/${encodeURIComponent(opMatch.slug)}`,
            600
          )
        : null,
      ncMatch?.slug
        ? getUrl(
            `https://phim.nguonc.com/api/film/${encodeURIComponent(ncMatch.slug)}`,
            600
          )
        : null
    ]);

    if (kkDetail) {
      servers.push(
        ...formatServers(kkDetail.episodes || findEpisodes(kkDetail), "Bản Sạch KK · ")
      );
    }
    if (opDetail) {
      servers.push(
        ...formatServers(
          opDetail.data?.item?.episodes || findEpisodes(opDetail),
          "Bản Sạch OP · "
        )
      );
    }
    if (ncDetail) {
      servers.push(
        ...formatServers(
          ncDetail.movie?.episodes || findEpisodes(ncDetail),
          "Bản Sạch NC · "
        )
      );
    }

    if (servers.length > 0) break;
  }

  return { movie: foundMovie, servers };
}

export async function getMovie(slug) {
  try {
    const cleanSlug = str(slug);
    if (!cleanSlug) return null;

    const j = await get(`/phim/${encodeURIComponent(cleanSlug)}`, 600);
    const vsMovie = j && j.status !== false ? findMovie(j) : null;

    const raw = vsMovie
      ? j.episodes ||
        j.data?.item?.episodes ||
        j.movie?.episodes ||
        findEpisodes(j) ||
        []
      : [];

    const vsmovServers = formatServers(raw, "");

    const proxyServers = vsmovServers.map((s) => ({
      server_name: `${s.server_name} (Proxy)`,
      server_data: s.server_data.map((ep) => ({
        ...ep,
        link_embed: ep.link_embed
          ? `/api/debug?embed=${encodeURIComponent(ep.link_embed)}`
          : ""
      }))
    }));

    const { movie: backupMovie, servers: backupServers } = await getBackupData(
      cleanSlug,
      vsMovie
    );

    const finalMovie = vsMovie || backupMovie;
    if (!finalMovie) return null;

    const episodes = [...backupServers, ...proxyServers, ...vsmovServers];

    return { movie: finalMovie, episodes };
  } catch {
    return null;
  }
}
