"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  formatClock,
  getProgress,
  isFavorite,
  saveHistoryItem,
  saveProgress,
  STORAGE_EVENT,
  toggleFavorite
} from "../lib/storage";
import {
  FilmIcon,
  HeartIcon,
  KeyboardIcon,
  MoonIcon,
  PlayIcon,
  RepeatIcon,
  ServerIcon,
  ShareIcon,
  ShieldIcon,
  SkipBackIcon,
  SkipForwardIcon,
  SunIcon
} from "./Icons";
import { showToast } from "./Toast";

function pickM3u8(ep) {
  if (!ep || typeof ep !== "object") return "";
  const cand = ep.link_m3u8 || ep.m3u8 || ep.url_m3u8 || ep.file || "";
  return typeof cand === "string" && cand.includes(".m3u8") ? cand.trim() : "";
}

function pickEmbed(ep) {
  if (!ep || typeof ep !== "object") return "";
  const cand = ep.link_embed || ep.embed || ep.url_embed || ep.link || ep.url || "";
  return typeof cand === "string" ? cand.trim() : "";
}

function getYoutubeEmbed(url) {
  if (!url || typeof url !== "string") return "";
  const m = url.match(
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([a-zA-Z0-9_-]{6,})/
  );
  return m ? `https://www.youtube.com/embed/${m[1]}?autoplay=1` : "";
}

/**
 * KKPhim raw .m3u8 URLs (kvp1202 / phim1280 / kkphimplayer) are token-gated and return 404
 * when fetched directly via hls.js, whereas player.phimapi.com resolves them cleanly in embed mode.
 */
function shouldDefaultToEmbed(server, m3u8Url, embedUrl) {
  if (!embedUrl) return false;
  if (!m3u8Url) return true;
  if (server?.preferEmbed) return true;
  if (/kvp1202\.com|phim1280\.tv|kkphimplayer/i.test(m3u8Url)) return true;
  if (/player\.phimapi\.com/i.test(embedUrl)) return true;
  return false;
}

function dedupeMergeServers(current, incoming) {
  const existingSigs = new Set(
    current.map((s) => {
      const f = s?.server_data?.[0];
      return `${s?.server_name}|${f?.link_embed || f?.link_m3u8 || ""}`;
    })
  );
  const additions = [];
  for (const sv of incoming || []) {
    if (!Array.isArray(sv?.server_data) || sv.server_data.length === 0) continue;
    const f = sv.server_data[0];
    const sig = `${sv.server_name}|${f?.link_embed || f?.link_m3u8 || ""}`;
    if (existingSigs.has(sig)) continue;
    existingSigs.add(sig);
    additions.push(sv);
  }
  return additions;
}

const CHUNK_SIZE = 40;
const SPEEDS = [0.75, 1, 1.25, 1.5, 2];

export default function Player({
  servers: initialServers = [],
  movie = null,
  hasCleanServer = false
}) {
  const [serverList, setServerList] = useState(() =>
    Array.isArray(initialServers)
      ? initialServers.filter((s) => Array.isArray(s?.server_data) && s.server_data.length > 0)
      : []
  );

  // Reset servers if route changes to another movie
  useEffect(() => {
    setServerList(
      Array.isArray(initialServers)
        ? initialServers.filter((s) => Array.isArray(s?.server_data) && s.server_data.length > 0)
        : []
    );
    setFailedServers({});
    setDiscoveredCleanIdx(null);
  }, [movie?.slug, initialServers]);

  const validServers = useMemo(
    () =>
      serverList.filter((s) => Array.isArray(s?.server_data) && s.server_data.length > 0),
    [serverList]
  );

  const [sIdx, setSIdx] = useState(0);
  const [eIdx, setEIdx] = useState(0);
  const [mode, setMode] = useState("auto"); // "auto" | "m3u8" | "embed" | "trailer"
  const [hideBurnIn, setHideBurnIn] = useState(false);
  const [lightsOff, setLightsOff] = useState(false);
  const [autoNext, setAutoNext] = useState(true);
  const [epSearch, setEpSearch] = useState("");
  const [activeChunk, setActiveChunk] = useState(0);
  const [watchedEps, setWatchedEps] = useState([]);
  const [isFav, setIsFav] = useState(false);
  const [resumeTime, setResumeTime] = useState(0);
  const [resumedBanner, setResumedBanner] = useState(0);
  const [nextCountdown, setNextCountdown] = useState(null);
  const [seekHud, setSeekHud] = useState("");
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [failedServers, setFailedServers] = useState({});
  const [loadingBackup, setLoadingBackup] = useState(false);
  const [discoveredCleanIdx, setDiscoveredCleanIdx] = useState(null);

  const videoRef = useRef(null);
  const lastSaveRef = useRef(0);
  const hudTimerRef = useRef(null);
  const slug = movie?.slug || "";

  const currentServer = validServers[sIdx] || validServers[0];
  const episodes = currentServer?.server_data || [];
  const currentEp = episodes[eIdx] || episodes[0] || null;
  const nextEp = eIdx + 1 < episodes.length ? episodes[eIdx + 1] : null;

  const m3u8Url = pickM3u8(currentEp);
  const embedUrl = pickEmbed(currentEp);
  const trailerEmbed = getYoutubeEmbed(movie?.trailer_url);

  const preferEmbed = shouldDefaultToEmbed(currentServer, m3u8Url, embedUrl);

  const useM3u8 =
    mode === "trailer"
      ? false
      : mode === "m3u8"
      ? Boolean(m3u8Url)
      : mode === "embed"
      ? false
      : Boolean(m3u8Url) && !preferEmbed;

  const isCleanServer = String(currentServer?.server_name || "").includes("Bản Sạch");

  const flashHud = useCallback((label) => {
    setSeekHud(label);
    if (hudTimerRef.current) clearTimeout(hudTimerRef.current);
    hudTimerRef.current = setTimeout(() => setSeekHud(""), 800);
  }, []);

  // Lazy background fetch for clean backup servers without blocking initial SSR page load
  useEffect(() => {
    if (!slug || hasCleanServer) return;
    let cancelled = false;
    const controller = new AbortController();

    const params = new URLSearchParams({ slug });
    if (movie?.name) params.set("name", movie.name);
    if (movie?.origin_name) params.set("origin", movie.origin_name);
    if (movie?.tmdb?.id) params.set("tmdbId", movie.tmdb.id);

    setLoadingBackup(true);
    fetch(`/api/servers?${params.toString()}`, { signal: controller.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (cancelled || !Array.isArray(data?.servers) || data.servers.length === 0) {
          return;
        }
        setServerList((prev) => {
          const additions = dedupeMergeServers(prev, data.servers);
          if (additions.length === 0) return prev;
          const next = [...prev, ...additions];
          const firstCleanIdx = prev.length;
          setDiscoveredCleanIdx(firstCleanIdx);
          return next;
        });
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoadingBackup(false);
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [slug, hasCleanServer, movie?.name, movie?.origin_name, movie?.tmdb?.id]);

  // Sync favorite state across components
  useEffect(() => {
    if (!slug) return;
    const syncFav = () => setIsFav(isFavorite(slug));
    syncFav();
    window.addEventListener(STORAGE_EVENT, syncFav);
    return () => window.removeEventListener(STORAGE_EVENT, syncFav);
  }, [slug]);

  // Restore saved progress on movie mount
  useEffect(() => {
    if (!slug) return;
    const saved = getProgress(slug);
    if (!saved) return;

    if (
      typeof saved.sIdx === "number" &&
      saved.sIdx >= 0 &&
      saved.sIdx < validServers.length
    ) {
      setSIdx(saved.sIdx);
    }
    if (typeof saved.eIdx === "number" && saved.eIdx >= 0) {
      setEIdx(saved.eIdx);
      setActiveChunk(Math.floor(saved.eIdx / CHUNK_SIZE));
    }
    if (Array.isArray(saved.watched)) {
      setWatchedEps(saved.watched);
    }
    if (typeof saved.time === "number" && saved.time > 10) {
      setResumeTime(saved.time);
    }
  }, [slug, validServers.length]);

  // Keep active chunk aligned with selected episode
  useEffect(() => {
    setActiveChunk(Math.floor(eIdx / CHUNK_SIZE));
  }, [eIdx]);

  // Sync playback rate on native HLS video
  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.playbackRate = playbackRate;
    }
  }, [playbackRate, useM3u8, sIdx, eIdx]);

  // Helper to seamlessly failover to the next healthy server
  const switchToNextHealthyServer = useCallback(
    (reason = "") => {
      setFailedServers((prev) => ({ ...prev, [sIdx]: true }));
      const nextIdx = validServers.findIndex(
        (_, i) => i !== sIdx && !failedServers[i]
      );
      if (nextIdx !== -1) {
        const target = validServers[nextIdx];
        setSIdx(nextIdx);
        setMode("auto");
        setResumeTime(0);
        setResumedBanner(0);
        if (eIdx >= (target.server_data?.length || 0)) {
          setEIdx(0);
        }
        showToast(
          reason || `Đã tự chuyển sang nguồn ${target.server_name}`
        );
        return true;
      }
      return false;
    },
    [sIdx, validServers, failedServers, eIdx]
  );

  // Record active episode into progress & watch history
  useEffect(() => {
    if (!currentEp) return;
    setNextCountdown(null);
    setMode((prev) => (prev === "trailer" ? "auto" : prev));
    setHideBurnIn(!isCleanServer);

    const epKey = `${sIdx}_${eIdx}`;
    const epName = currentEp.name || `Tập ${eIdx + 1}`;

    setWatchedEps((prev) => {
      const nextWatched = prev.includes(epKey) ? prev : [...prev, epKey];
      if (slug) {
        const prevSaved = getProgress(slug) || {};
        const isSameEp = prevSaved.sIdx === sIdx && prevSaved.eIdx === eIdx;
        const keptTime = isSameEp ? prevSaved.time || 0 : 0;
        const keptDur = isSameEp ? prevSaved.duration || 0 : 0;

        saveProgress(slug, {
          sIdx,
          eIdx,
          epName,
          watched: nextWatched,
          time: keptTime,
          duration: keptDur
        });

        saveHistoryItem(movie, {
          epName,
          time: keptTime,
          duration: keptDur
        });
      }
      return nextWatched;
    });
  }, [sIdx, eIdx, isCleanServer, slug]);

  // Countdown tick for Netflix Auto-Next overlay
  useEffect(() => {
    if (nextCountdown === null) return;
    if (nextCountdown <= 0) {
      setNextCountdown(null);
      if (eIdx + 1 < episodes.length) {
        setResumeTime(0);
        setResumedBanner(0);
        setEIdx((p) => p + 1);
      }
      return;
    }
    const timer = setTimeout(() => {
      setNextCountdown((c) => (c === null ? null : c - 1));
    }, 1000);
    return () => clearTimeout(timer);
  }, [nextCountdown, eIdx, episodes.length]);

  // Initialize bundled HLS.js player + smart error failover + 7s stall watchdog
  useEffect(() => {
    if (!useM3u8 || !m3u8Url || !videoRef.current) return;
    const video = videoRef.current;
    let hls = null;
    let cancelled = false;
    let ready = false;
    let netRetries = 0;

    const triggerFallback = () => {
      if (cancelled) return;
      if (embedUrl && !/player\.phimapi\.com/i.test(embedUrl)) {
        setMode("embed");
        showToast("Luồng M3U8 gián đoạn — đã chuyển sang Embed");
        return;
      }
      if (embedUrl) {
        setMode("embed");
        showToast("Đã chuyển sang trình phát Embed ổn định");
        return;
      }
      switchToNextHealthyServer("Luồng phát hiện tại lỗi — tự chuyển server khác");
    };

    const persistPosition = (force = false) => {
      if (!slug || !video.currentTime || video.currentTime < 5) return;
      const now = Date.now();
      if (!force && now - lastSaveRef.current < 4000) return;
      lastSaveRef.current = now;

      const t = Math.floor(video.currentTime);
      const dur = Number.isFinite(video.duration) ? Math.floor(video.duration) : 0;
      const epName = currentEp?.name || `Tập ${eIdx + 1}`;
      saveProgress(slug, { time: t, duration: dur, epName, sIdx, eIdx });
      saveHistoryItem(movie, { epName, time: t, duration: dur });
    };

    const handleLoaded = () => {
      ready = true;
      video.playbackRate = playbackRate;
      if (resumeTime > 10 && video.duration && resumeTime < video.duration - 15) {
        video.currentTime = resumeTime;
        setResumedBanner(resumeTime);
        setResumeTime(0);
      }
    };

    const handleCanPlay = () => {
      ready = true;
    };

    const handleTimeUpdate = () => persistPosition(false);
    const handlePause = () => persistPosition(true);

    const handleEnded = () => {
      persistPosition(true);
      if (autoNext && eIdx + 1 < episodes.length) {
        setNextCountdown(5);
      }
    };

    // Watchdog: if HLS fails to become ready within 7 seconds, automatically fall back
    const watchdog = setTimeout(() => {
      if (!ready && !cancelled) {
        triggerFallback();
      }
    }, 7000);

    video.addEventListener("loadedmetadata", handleLoaded);
    video.addEventListener("canplay", handleCanPlay);
    video.addEventListener("timeupdate", handleTimeUpdate);
    video.addEventListener("pause", handlePause);
    video.addEventListener("ended", handleEnded);

    if (video.canPlayType("application/vnd.apple.mpegurl")) {
      video.src = m3u8Url;
      video.onerror = () => triggerFallback();
    } else {
      import("hls.js")
        .then(({ default: Hls }) => {
          if (cancelled || !videoRef.current) return;
          if (Hls && Hls.isSupported()) {
            hls = new Hls({
              maxBufferLength: 30,
              maxMaxBufferLength: 60,
              enableWorker: true,
              manifestLoadingMaxRetry: 1,
              levelLoadingMaxRetry: 1
            });
            hls.loadSource(m3u8Url);
            hls.attachMedia(video);
            hls.on(Hls.Events.ERROR, (_, data) => {
              if (!data?.fatal) return;
              const statusCode = data?.response?.code || 0;
              // Never retry 403/404/410 dead manifests — failover immediately
              if (statusCode === 404 || statusCode === 403 || statusCode === 410) {
                hls?.destroy();
                triggerFallback();
                return;
              }
              if (data.type === Hls.ErrorTypes.NETWORK_ERROR && netRetries < 1) {
                netRetries += 1;
                hls.startLoad();
              } else if (data.type === Hls.ErrorTypes.MEDIA_ERROR && netRetries < 1) {
                netRetries += 1;
                hls.recoverMediaError();
              } else {
                hls?.destroy();
                triggerFallback();
              }
            });
          } else {
            triggerFallback();
          }
        })
        .catch(() => {
          if (!cancelled) triggerFallback();
        });
    }

    return () => {
      cancelled = true;
      clearTimeout(watchdog);
      persistPosition(true);
      video.removeEventListener("loadedmetadata", handleLoaded);
      video.removeEventListener("canplay", handleCanPlay);
      video.removeEventListener("timeupdate", handleTimeUpdate);
      video.removeEventListener("pause", handlePause);
      video.removeEventListener("ended", handleEnded);
      video.onerror = null;
      if (hls) hls.destroy();
    };
  }, [
    useM3u8,
    m3u8Url,
    embedUrl,
    autoNext,
    eIdx,
    sIdx,
    episodes.length,
    resumeTime,
    slug,
    playbackRate,
    switchToNextHealthyServer
  ]);

  // PC Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e) => {
      const tag = e.target?.tagName?.toLowerCase();
      if (tag === "input" || tag === "textarea" || tag === "select" || e.metaKey || e.ctrlKey || e.altKey) {
        return;
      }
      const key = e.key.toLowerCase();
      const video = videoRef.current;

      if (key === "l") {
        setLightsOff((v) => !v);
        return;
      }
      if (key === "n" && eIdx + 1 < episodes.length) {
        setResumeTime(0);
        setResumedBanner(0);
        setEIdx((p) => p + 1);
        showToast("Đã chuyển sang tập tiếp theo");
        return;
      }

      if (!useM3u8 || !video) return;

      if (key === " " || key === "k") {
        e.preventDefault();
        if (video.paused) {
          video.play().catch(() => {});
          flashHud("▶ Phát");
        } else {
          video.pause();
          flashHud("⏸ Tạm dừng");
        }
      } else if (key === "arrowright") {
        e.preventDefault();
        video.currentTime = Math.min(video.duration || Infinity, video.currentTime + 10);
        flashHud("+10 giây");
      } else if (key === "arrowleft") {
        e.preventDefault();
        video.currentTime = Math.max(0, video.currentTime - 10);
        flashHud("-10 giây");
      } else if (key === "m") {
        video.muted = !video.muted;
        flashHud(video.muted ? "Tắt tiếng" : "Bật tiếng");
      } else if (key === "f") {
        if (document.fullscreenElement) {
          document.exitFullscreen().catch(() => {});
        } else {
          video.requestFullscreen?.().catch(() => {});
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [useM3u8, eIdx, episodes.length, flashHud]);

  const handleToggleFav = () => {
    if (!movie?.slug) return;
    const nowSaved = toggleFavorite(movie);
    setIsFav(nowSaved);
    showToast(
      nowSaved
        ? `Đã thêm "${movie.name}" vào Danh sách của tôi`
        : `Đã xóa "${movie.name}" khỏi Danh sách`
    );
  };

  const handleShare = async () => {
    try {
      const url = window.location.href;
      if (navigator.share) {
        await navigator.share({ title: movie?.name || "HAIXEMPHIM", url });
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(url);
        showToast("Đã sao chép liên kết phim");
      }
    } catch {}
  };

  const selectEpisode = (idx) => {
    setMode("auto");
    setResumeTime(0);
    setResumedBanner(0);
    setNextCountdown(null);
    setEIdx(idx);
  };

  const selectServer = (idx) => {
    const target = validServers[idx];
    if (!target) return;
    setSIdx(idx);
    setMode("auto");
    setResumeTime(0);
    setResumedBanner(0);
    setDiscoveredCleanIdx(null);
    if (eIdx >= (target.server_data?.length || 0)) {
      setEIdx(0);
    }
  };

  const cycleSpeed = () => {
    const next = SPEEDS[(SPEEDS.indexOf(playbackRate) + 1) % SPEEDS.length];
    setPlaybackRate(next);
    flashHud(`Tốc độ ${next}x`);
  };

  if (!validServers.length || !currentEp) {
    return (
      <div className="notice">
        {loadingBackup
          ? "Đang tìm nguồn phát khả dụng cho phim này..."
          : "Phim hiện chưa có tập phát. Vui lòng quay lại sau ít phút."}
      </div>
    );
  }

  const totalChunks = Math.ceil(episodes.length / CHUNK_SIZE);
  const isSearchingEp = epSearch.trim().length > 0;

  const visibleEpisodes = episodes
    .map((ep, idx) => ({ ep, idx }))
    .filter(({ ep, idx }) => {
      if (isSearchingEp) {
        const label = String(ep.name || idx + 1).toLowerCase();
        return label.includes(epSearch.trim().toLowerCase());
      }
      if (totalChunks > 1) {
        const start = activeChunk * CHUNK_SIZE;
        return idx >= start && idx < start + CHUNK_SIZE;
      }
      return true;
    });

  return (
    <div>
      {lightsOff && (
        <div
          className="lights-backdrop"
          onClick={() => setLightsOff(false)}
          aria-label="Nhấn để bật đèn"
        />
      )}

      <div className={`player-wrapper ${lightsOff ? "player-wrapper--cinema" : ""}`}>
        {/* 16:9 Cinema Stage */}
        <div className="player-stage" id="cinema-player-stage">
          {mode === "trailer" && trailerEmbed ? (
            <iframe
              key={trailerEmbed}
              src={trailerEmbed}
              allowFullScreen
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            />
          ) : useM3u8 ? (
            <video ref={videoRef} controls playsInline preload="metadata" />
          ) : embedUrl ? (
            <iframe
              key={`${sIdx}_${eIdx}_${embedUrl}`}
              src={embedUrl}
              allowFullScreen
              referrerPolicy="no-referrer"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            />
          ) : (
            <div
              style={{
                height: "100%",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: 12,
                color: "var(--text-2)",
                padding: 24,
                textAlign: "center"
              }}
            >
              <span>Không tìm thấy luồng phát cho tập này.</span>
              {validServers.length > 1 && (
                <button
                  type="button"
                  className="btn btn--primary btn--sm"
                  onClick={() => switchToNextHealthyServer()}
                >
                  Thử nguồn phát khác
                </button>
              )}
            </div>
          )}

          {/* Seek / Play HUD */}
          {seekHud && <div className="seek-hud">{seekHud}</div>}

          {/* Auto-Next Countdown Overlay */}
          {nextCountdown !== null && nextEp && (
            <div className="next-ep-overlay">
              <div className="next-ep-overlay__label">
                Tự chuyển sau {nextCountdown} giây
              </div>
              <div className="next-ep-overlay__title">
                Tiếp theo: {nextEp.name || `Tập ${eIdx + 2}`}
              </div>
              <div className="next-ep-overlay__actions">
                <button
                  type="button"
                  className="btn btn--primary btn--sm"
                  onClick={() => selectEpisode(eIdx + 1)}
                >
                  <PlayIcon size={14} />
                  <span>Phát ngay</span>
                </button>
                <button
                  type="button"
                  className="btn btn--ghost btn--sm"
                  onClick={() => setNextCountdown(null)}
                >
                  Hủy
                </button>
              </div>
            </div>
          )}

          {/* Lớp phủ che dòng chữ quảng cáo burn-in ở mép trên & logo góc dưới */}
          {hideBurnIn && mode !== "trailer" && (
            <>
              <div
                style={{
                  position: "absolute",
                  top: 0,
                  left: 0,
                  right: 0,
                  height: "14%",
                  background:
                    "linear-gradient(to bottom, rgba(0,0,0,0.92) 60%, rgba(0,0,0,0))",
                  backdropFilter: "blur(10px)",
                  WebkitBackdropFilter: "blur(10px)",
                  pointerEvents: "none",
                  zIndex: 10
                }}
              />
              <div
                style={{
                  position: "absolute",
                  bottom: "7%",
                  right: "1.5%",
                  width: "14%",
                  height: "9%",
                  borderRadius: 6,
                  background: "rgba(15, 15, 15, 0.75)",
                  backdropFilter: "blur(12px)",
                  WebkitBackdropFilter: "blur(12px)",
                  pointerEvents: "none",
                  zIndex: 10
                }}
              />
            </>
          )}
        </div>

        {/* Discovered Clean Backup Server Banner */}
        {discoveredCleanIdx !== null &&
          !isCleanServer &&
          validServers[discoveredCleanIdx] && (
            <div className="server-discover-bar">
              <span>
                Đã tìm thấy thêm nguồn{" "}
                <strong style={{ color: "var(--green)" }}>
                  {validServers[discoveredCleanIdx].server_name}
                </strong>{" "}
                (ít quảng cáo, ổn định hơn)
              </span>
              <div style={{ display: "flex", gap: 8 }}>
                <button
                  type="button"
                  className="btn btn--primary btn--sm"
                  onClick={() => selectServer(discoveredCleanIdx)}
                >
                  Chuyển ngay
                </button>
                <button
                  type="button"
                  className="btn btn--ghost btn--sm"
                  onClick={() => setDiscoveredCleanIdx(null)}
                >
                  Giữ nguyên
                </button>
              </div>
            </div>
          )}

        {/* Resume Notice Bar */}
        {resumedBanner > 0 && (
          <div className="player-resume-bar">
            <span>
              Đã tự động tiếp tục từ <strong>{formatClock(resumedBanner)}</strong> (
              {currentEp.name || `Tập ${eIdx + 1}`})
            </span>
            <div style={{ display: "flex", gap: 8 }}>
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                onClick={() => {
                  if (videoRef.current) videoRef.current.currentTime = 0;
                  setResumedBanner(0);
                }}
              >
                Xem từ đầu
              </button>
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                onClick={() => setResumedBanner(0)}
              >
                Đóng
              </button>
            </div>
          </div>
        )}

        {/* Cinema Toolbar */}
        <div className="player-toolbar">
          <div className="player-toolbar__group">
            {episodes.length > 1 && (
              <>
                <button
                  type="button"
                  className="tool-btn"
                  disabled={eIdx <= 0}
                  onClick={() => selectEpisode(Math.max(0, eIdx - 1))}
                >
                  <SkipBackIcon size={15} />
                  <span>Tập trước</span>
                </button>

                <button
                  type="button"
                  className="tool-btn"
                  disabled={eIdx >= episodes.length - 1}
                  onClick={() => selectEpisode(Math.min(episodes.length - 1, eIdx + 1))}
                >
                  <SkipForwardIcon size={15} />
                  <span>Tập tiếp</span>
                </button>

                <button
                  type="button"
                  className={`tool-btn ${autoNext ? "tool-btn--active" : ""}`}
                  onClick={() => setAutoNext((v) => !v)}
                >
                  <RepeatIcon size={15} />
                  <span>Tự chuyển: {autoNext ? "Bật" : "Tắt"}</span>
                </button>
              </>
            )}

            <button
              type="button"
              className={`tool-btn ${lightsOff ? "tool-btn--active" : ""}`}
              onClick={() => setLightsOff((v) => !v)}
            >
              {lightsOff ? <SunIcon size={15} /> : <MoonIcon size={15} />}
              <span>{lightsOff ? "Bật đèn" : "Tắt đèn"}</span>
            </button>

            {movie?.slug && (
              <button
                type="button"
                className={`tool-btn ${isFav ? "tool-btn--active" : ""}`}
                onClick={handleToggleFav}
              >
                <HeartIcon size={15} filled={isFav} />
                <span>{isFav ? "Đã lưu" : "Lưu phim"}</span>
              </button>
            )}
          </div>

          <div className="player-toolbar__group">
            {validServers.length > 1 && (
              <button
                type="button"
                className="tool-btn"
                onClick={() =>
                  switchToNextHealthyServer("Đang chuyển sang nguồn dự phòng khác...")
                }
                title="Nếu phim bị lag hoặc không tải được, nhấn để đổi server ngay"
              >
                <ServerIcon size={15} />
                <span>Lỗi? Đổi nguồn</span>
              </button>
            )}

            {trailerEmbed && (
              <button
                type="button"
                className={`tool-btn ${mode === "trailer" ? "tool-btn--active" : ""}`}
                onClick={() => setMode((m) => (m === "trailer" ? "auto" : "trailer"))}
              >
                <FilmIcon size={15} />
                <span>{mode === "trailer" ? "Quay lại phim" : "Trailer"}</span>
              </button>
            )}

            <button
              type="button"
              className={`tool-btn ${hideBurnIn ? "tool-btn--active" : ""}`}
              onClick={() => setHideBurnIn((v) => !v)}
            >
              <ShieldIcon size={15} />
              <span>Che QC: {hideBurnIn ? "Bật" : "Tắt"}</span>
            </button>

            {m3u8Url && embedUrl && (
              <button
                type="button"
                className="tool-btn"
                onClick={() => setMode(useM3u8 ? "embed" : "m3u8")}
              >
                <ServerIcon size={15} />
                <span>Luồng: {useM3u8 ? "M3U8" : "Embed"}</span>
              </button>
            )}

            {useM3u8 && (
              <button
                type="button"
                className="tool-btn"
                onClick={cycleSpeed}
                title="Đổi tốc độ phát"
              >
                <span>{playbackRate}x</span>
              </button>
            )}

            <button type="button" className="tool-btn" onClick={handleShare}>
              <ShareIcon size={15} />
              <span>Chia sẻ</span>
            </button>

            {useM3u8 && (
              <button
                type="button"
                className={`tool-btn ${showShortcuts ? "tool-btn--active" : ""}`}
                onClick={() => setShowShortcuts((v) => !v)}
                aria-label="Phím tắt bàn phím"
              >
                <KeyboardIcon size={15} />
                <span>Phím tắt</span>
              </button>
            )}
          </div>
        </div>

        {showShortcuts && (
          <div className="shortcuts-box">
            <span><kbd className="kbd">Space</kbd> Phát / Tạm dừng</span>
            <span><kbd className="kbd">←</kbd><kbd className="kbd">→</kbd> Tua ±10 giây</span>
            <span><kbd className="kbd">F</kbd> Toàn màn hình</span>
            <span><kbd className="kbd">M</kbd> Tắt / Bật tiếng</span>
            <span><kbd className="kbd">L</kbd> Chế độ rạp phim</span>
            <span><kbd className="kbd">N</kbd> Tập tiếp theo</span>
          </div>
        )}
      </div>

      {/* Server & Episode Selector Panel */}
      <div className="ep-panel">
        {(validServers.length > 1 || loadingBackup) && (
          <>
            <div className="ep-panel__row" style={{ marginBottom: 10 }}>
              <h2 className="ep-panel__title">
                <ServerIcon size={16} />
                <span>Nguồn phát ({validServers.length} server)</span>
              </h2>
              {loadingBackup ? (
                <span className="server-loading-pill">
                  <span className="server-pulse" aria-hidden="true" />
                  Đang tìm thêm nguồn Bản Sạch...
                </span>
              ) : (
                <span style={{ fontSize: 12.5, color: "var(--text-2)" }}>
                  Ưu tiên <strong style={{ color: "var(--green)" }}>Bản Sạch</strong> · Lỗi có thể bấm <strong>Đổi nguồn</strong>
                </span>
              )}
            </div>

            <div className="server-tabs">
              {validServers.map((sv, i) => {
                const clean = String(sv.server_name || "").includes("Bản Sạch");
                const isFailed = Boolean(failedServers[i]);
                return (
                  <button
                    key={`${sv.server_name}-${i}`}
                    type="button"
                    className={`server-tab ${
                      i === sIdx ? "server-tab--active" : ""
                    } ${isFailed ? "server-tab--failed" : ""}`}
                    onClick={() => selectServer(i)}
                  >
                    {isFailed ? (
                      <span className="server-dot server-dot--err" aria-hidden="true" />
                    ) : clean ? (
                      <span className="server-dot" aria-hidden="true" />
                    ) : null}
                    <span>{sv.server_name || `Server #${i + 1}`}</span>
                  </button>
                );
              })}
            </div>
          </>
        )}

        <div className="ep-panel__row">
          <h2 className="ep-panel__title">
            <span>Danh sách tập ({episodes.length})</span>
            <span style={{ fontSize: 13, fontWeight: 600, color: "var(--brand-hover)" }}>
              · Đang phát: {currentEp.name || `Tập ${eIdx + 1}`}
            </span>
          </h2>

          {episodes.length > 12 && (
            <input
              type="text"
              className="ep-search-input"
              placeholder={`Tìm nhanh tập (1 - ${episodes.length})...`}
              value={epSearch}
              onChange={(e) => setEpSearch(e.target.value)}
              aria-label="Tìm nhanh số tập"
            />
          )}
        </div>

        {/* Episode Range Chunks for Long Series */}
        {!isSearchingEp && totalChunks > 1 && (
          <div className="ep-chunks no-scrollbar">
            {Array.from({ length: totalChunks }).map((_, ci) => {
              const start = ci * CHUNK_SIZE + 1;
              const end = Math.min(episodes.length, (ci + 1) * CHUNK_SIZE);
              return (
                <button
                  key={ci}
                  type="button"
                  className={`ep-chunk ${ci === activeChunk ? "ep-chunk--active" : ""}`}
                  onClick={() => setActiveChunk(ci)}
                >
                  Tập {start} – {end}
                </button>
              );
            })}
          </div>
        )}

        <div className="ep-grid">
          {visibleEpisodes.map(({ ep, idx }) => {
            const isCurrent = idx === eIdx && mode !== "trailer";
            const isWatched = watchedEps.includes(`${sIdx}_${idx}`);
            return (
              <button
                key={ep.slug || ep.name || idx}
                type="button"
                className={`ep-btn ${
                  isCurrent ? "ep-btn--active" : isWatched ? "ep-btn--watched" : ""
                }`}
                onClick={() => selectEpisode(idx)}
                title={isWatched ? "Đã xem" : ep.name || `Tập ${idx + 1}`}
              >
                {ep.name || `Tập ${idx + 1}`}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
