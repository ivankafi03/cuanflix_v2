"use client";

import React, { useState, useEffect, useRef, use } from "react";
import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";
import { AlertTriangle, ChevronLeft, Tv, Users, BarChart3, MessageSquare } from "lucide-react";
import { getMatchAnalysis } from "@/actions/match";
import { getLiveStream } from "@/actions/live-stream";
import { getChatHistory } from "@/actions/chat-history";
import { getMatchDetail } from "@/actions/match-detail";
import PromoBanner from "@/components/PromoBanner";

interface SafeImageProps {
  src?: string | null;
  alt: string;
  width?: number;
  height?: number;
  className?: string;
  fill?: boolean;
  unoptimized?: boolean;
  priority?: boolean;
}

function SafeImage({ src, alt, width, height, className, fill, unoptimized = true, priority }: SafeImageProps) {
  const [imgSrc, setImgSrc] = useState<string>(src || "/common/profile.webp");
  useEffect(() => { setImgSrc(src || "/common/profile.webp"); }, [src]);
  return (
    <Image
      src={imgSrc}
      alt={alt}
      width={fill ? undefined : (width || 32)}
      height={fill ? undefined : (height || 32)}
      fill={fill}
      className={className}
      style={fill ? undefined : { width: `${width || 32}px`, height: `${height || 32}px` }}
      onError={() => setImgSrc("/common/profile.webp")}
      unoptimized={unoptimized}
      priority={priority}
    />
  );
}

const resolveName = (nameLocal: string, nameEn?: string, lang?: string) => {
  if (!lang || lang === "en") return nameEn || nameLocal;
  return nameLocal || nameEn || "";
};

const formatShortDate = (ts: number, lang: string) =>
  new Date(ts * 1000).toLocaleDateString(lang === "id" ? "id-ID" : "en-GB", { day: "2-digit", month: "short" });

const resultBadgeCls = (r: string) =>
  r === "W"
    ? "text-emerald-400"
    : r === "D"
    ? "text-amber-400"
    : "text-rose-400";

function SectionHeader({ logo, name, title }: { logo?: string | null; name: string; title?: string }) {
  return (
    <div className="flex items-center gap-2 px-3 py-2 bg-zinc-800 border-b border-white/[0.04]">
      {logo && <SafeImage src={logo} alt={name} width={16} height={16} className="object-contain shrink-0" />}
      <span className="text-[11px] font-bold text-white/90 truncate tracking-wide">{title || name}</span>
    </div>
  );
}

function HlsPlayer({ src, streams, activeStreamIndex, onChangeStream, lang, isVip, targetAdUrl }: {
  src: string; streams: MatchStream[]; activeStreamIndex: number | null; onChangeStream: (i: number) => void; lang: string;
  isVip: boolean; targetAdUrl: string;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamsRef = useRef(streams);
  const activeStreamIndexRef = useRef(activeStreamIndex);
  const onChangeStreamRef = useRef(onChangeStream);
  const langRef = useRef(lang);
  const isPlayingRef = useRef(false);
  const [showAdOverlay, setShowAdOverlay] = useState(true);

  useEffect(() => {
    setShowAdOverlay(true);
  }, [src]);

  useEffect(() => {
    streamsRef.current = streams;
    activeStreamIndexRef.current = activeStreamIndex;
    onChangeStreamRef.current = onChangeStream;
    langRef.current = lang;
  }, [streams, activeStreamIndex, onChangeStream, lang]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (!document.getElementById("plyr-css")) {
      const link = document.createElement("link");
      link.id = "plyr-css"; link.rel = "stylesheet";
      link.href = "https://cdn.plyr.io/3.8.4/plyr.css";
      document.head.appendChild(link);
    }
    let hlsInstance: any = null;
    let plyrInstance: any = null;
    let stallWatchdog: ReturnType<typeof setInterval> | null = null;
    let lastTime = 0;
    let stallCount = 0;

    const handlePlay = () => { isPlayingRef.current = true; };
    const handlePause = () => { isPlayingRef.current = false; };
    video.addEventListener("play", handlePlay);
    video.addEventListener("pause", handlePause);
    video.addEventListener("playing", handlePlay);

    const updateLabels = () => {
      if (!plyrInstance) return;
      const settings = plyrInstance.elements.settings;
      if (!settings) return;
      const qualityPanel = settings.panels?.quality;
      if (qualityPanel) {
        qualityPanel.querySelectorAll('button[role="menuitemradio"], [data-plyr="quality"]').forEach((btn: any) => {
          const idx = parseInt(btn.getAttribute("value"), 10);
          if (!isNaN(idx) && streamsRef.current[idx]) {
            const label = streamsRef.current[idx].isBackup ? `Backup ${idx}` : `Stream ${idx + 1}`;
            const span = btn.querySelector("span");
            if (span) span.textContent = label; else btn.textContent = label;
          }
        });
      }
      const homePanel = settings.panels?.home;
      if (homePanel) {
        homePanel.querySelectorAll(".plyr__menu__value").forEach((span: any) => {
          if (span.textContent?.endsWith("p")) {
            const idx = parseInt(span.textContent.slice(0, -1), 10);
            if (!isNaN(idx) && streamsRef.current[idx])
              span.textContent = streamsRef.current[idx].isBackup ? `Backup ${idx}` : `Stream ${idx + 1}`;
          }
        });
      }
    };

    const startStallWatchdog = () => {
      if (stallWatchdog) clearInterval(stallWatchdog);
      lastTime = video.currentTime;
      stallCount = 0;
      stallWatchdog = setInterval(() => {
        if (!hlsInstance || video.paused || video.ended) return;
        if (video.currentTime === lastTime && video.readyState < 3) {
          stallCount++;
          if (stallCount >= 2 && hlsInstance) {
            hlsInstance.startLoad();
            stallCount = 0;
          }
        } else {
          stallCount = 0;
        }
        lastTime = video.currentTime;
      }, 4000);
    };

    const setupPlyr = () => {
      if (plyrInstance) return;
      const gw = window as any;
      const shouldAutoplay = isPlayingRef.current;
      plyrInstance = new gw.Plyr(video, {
        autoplay: shouldAutoplay, muted: false,
        controls: streamsRef.current.length > 1
          ? ["play-large", "play", "mute", "volume", "settings", "fullscreen"]
          : ["play-large", "play", "mute", "volume", "fullscreen"],
        settings: ["quality"],
        storage: { enabled: false },
        quality: {
          default: activeStreamIndexRef.current ?? 0,
          options: streamsRef.current.map((_, idx) => idx),
          forced: true,
          onChange: (newIndex: number) => onChangeStreamRef.current(newIndex),
        },
        i18n: { quality: langRef.current === "id" ? "Pilih" : "Select" },
      });
      plyrInstance.on("ready", () => {
        const plyrContainer = video.closest(".plyr");
        if (plyrContainer && !plyrContainer.querySelector(".plyr-logo-overlay")) {
          const logo = document.createElement("img");
          logo.src = "/main-logo.webp"; logo.className = "plyr-logo-overlay";
          logo.style.cssText = "position:absolute;top:6px;right:8px;width:60px;height:auto;opacity:0.5;z-index:3;pointer-events:none;transition:opacity 0.3s";
          plyrContainer.appendChild(logo);
        }
        setTimeout(updateLabels, 0);
        startStallWatchdog();
        if (shouldAutoplay) {
          plyrInstance.play().catch(() => {});
        }
      });
      plyrInstance.on("settingchanged", (e: any) => {
        if (e.detail.setting === "quality") setTimeout(updateLabels, 0);
      });
    };

    const initPlayer = () => {
      const gw = window as any;
      if (!gw.Plyr) return;
      if (gw.Hls?.isSupported()) {
        hlsInstance = new gw.Hls({
          liveSyncDurationCount: 3,
          liveMaxLatencyDurationCount: 10,
          maxBufferLength: 30,
          maxMaxBufferLength: 60,
          maxBufferSize: 60 * 1000 * 1000,
          maxBufferHole: 0.5,
          lowLatencyMode: false,
          progressive: false,
          enableWorker: true,
        });
        hlsInstance.loadSource(src);
        hlsInstance.attachMedia(video);
        hlsInstance.on(gw.Hls.Events.MANIFEST_PARSED, setupPlyr);
        hlsInstance.on(gw.Hls.Events.ERROR, (_: any, data: any) => {
          if (data.fatal) {
            switch (data.type) {
              case gw.Hls.ErrorTypes.NETWORK_ERROR:
                setTimeout(() => {
                  if (hlsInstance) hlsInstance.startLoad();
                }, 1000);
                break;
              case gw.Hls.ErrorTypes.MEDIA_ERROR:
                hlsInstance.recoverMediaError();
                break;
              default:
                break;
            }
          } else {
            if (data.type === gw.Hls.ErrorTypes.NETWORK_ERROR && data.details === gw.Hls.ErrorDetails.FRAG_LOAD_ERROR) {
              if (hlsInstance) hlsInstance.startLoad();
            }
          }
        });
      } else if (video.canPlayType("application/vnd.apple.mpegurl")) {
        video.src = src;
        setupPlyr();
      }
    };

    const loadScript = (url: string, global: string, cb: () => void) => {
      const gw = window as any;
      if (gw[global]) { cb(); return; }
      const existing = document.querySelector(`script[src="${url}"]`);
      if (existing) { existing.addEventListener("load", cb); return; }
      const s = document.createElement("script");
      s.src = url; s.async = true; s.onload = cb;
      document.body.appendChild(s);
    };

    loadScript("https://cdn.jsdelivr.net/npm/hls.js@latest", "Hls", () => {
      loadScript("https://cdn.plyr.io/3.8.4/plyr.js", "Plyr", initPlayer);
    });

    return () => {
      if (stallWatchdog) clearInterval(stallWatchdog);
      video.removeEventListener("play", handlePlay);
      video.removeEventListener("pause", handlePause);
      video.removeEventListener("playing", handlePlay);
      if (plyrInstance) plyrInstance.destroy();
      if (hlsInstance) { hlsInstance.detachMedia(); hlsInstance.destroy(); }
      if (video) {
        video.pause();
        video.removeAttribute("src");
      }
    };
  }, [src]);

  return (
    <div className="relative w-full h-full">
      {showAdOverlay && (
        <div
          className="absolute inset-0 z-50 cursor-pointer"
          onClick={(e) => {
            e.stopPropagation();
            window.open(targetAdUrl, "_blank", "noopener,noreferrer");
            setShowAdOverlay(false);
          }}
        />
      )}
      <video ref={videoRef} playsInline className="w-full h-full bg-black aspect-video rounded-xl overflow-hidden"
        style={{ "--plyr-color-main": "#22c55e" } as React.CSSProperties} />
    </div>
  );
}

function PlayerIcon({ p, left, top }: { p: any; left: number; top: number }) {
  const ratingVal = parseFloat(p.rating);
  const ratingColor = !isNaN(ratingVal) && ratingVal > 0
    ? ratingVal >= 7.0 ? "bg-emerald-600 text-white"
    : ratingVal >= 6.0 ? "bg-amber-600 text-white"
    : "bg-rose-600 text-white"
    : "bg-zinc-700 text-white/90";

  const goals = p.incidents?.filter((i: any) => i.type === 1) || [];
  const yellows = p.incidents?.filter((i: any) => i.type === 3) || [];
  const reds = p.incidents?.filter((i: any) => i.type === 4) || [];
  const subs = p.incidents?.filter((i: any) => i.type === 9) || [];
  const [first, ...rest] = (p.name || "").split(" ");

  return (
    <div className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-0.5 z-10"
      style={{ left: `${left}%`, top: `${top}%` }}>
      <div className="w-10 h-10 rounded-full border-[1.5px] border-white bg-zinc-800 relative flex items-center justify-center shadow-lg hover:scale-105 transition-transform duration-200">
        <SafeImage src={p.logo} alt={p.name || ""} fill className="rounded-full object-cover" />
        <span className="absolute -top-1 -left-1 bg-black/85 text-white text-[7.5px] font-black w-3.5 h-3.5 rounded-full flex items-center justify-center border border-white/20 shadow">
          {p.shirtNumber}
        </span>
        {!isNaN(ratingVal) && ratingVal > 0 && (
          <span className={`absolute -bottom-1 -left-1 text-[7.5px] font-black px-0.5 min-w-3.5 h-3.5 rounded-full flex items-center justify-center border border-black/25 shadow ${ratingColor}`}>
            {p.rating}
          </span>
        )}
        <div className="absolute -top-1.5 -right-1.5 flex flex-col items-end gap-0.5 z-20">
          {goals.map((inc: any, idx: number) => (
            <div key={`g-${idx}`} className="flex items-center gap-0.5 drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
              {inc.minute && <span className="text-[7px] text-white font-black font-mono">{inc.minute}'</span>}
            </div>
          ))}
          {yellows.map((inc: any, idx: number) => (
            <div key={`yc-${idx}`} className="flex items-center gap-0.5 drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
              <div className="w-1.5 h-2 bg-yellow-400 rounded-sm border border-black/20" />
              {inc.minute && <span className="text-[7px] text-yellow-400 font-black font-mono">{inc.minute}'</span>}
            </div>
          ))}
          {reds.map((inc: any, idx: number) => (
            <div key={`rc-${idx}`} className="flex items-center gap-0.5 drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
              <div className="w-1.5 h-2 bg-red-500 rounded-sm border border-black/20" />
              {inc.minute && <span className="text-[7px] text-red-400 font-black font-mono">{inc.minute}'</span>}
            </div>
          ))}
          {subs.map((inc: any, idx: number) => (
            <div key={`sub-${idx}`} className="flex items-center gap-0.5 drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
              {inc.minute && (
                <span className={`text-[7.5px] font-black font-mono ${p.isStarter ? "text-rose-500" : "text-emerald-400"}`}>
                  {p.isStarter ? "↓" : "↑"} {inc.minute}'
                </span>
              )}
            </div>
          ))}
        </div>
      </div>
      <div className="text-white text-[8px] font-bold text-center leading-tight tracking-wide max-w-[75px] drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)] select-none mt-1">
        {first && <span className="block truncate">{first}</span>}
        {rest.length > 0 && <span className="block truncate text-white/90 font-medium">{rest.join(" ")}</span>}
      </div>
    </div>
  );
}

function SubstitutesSection({ teamName, teamLogo, coach, players, lang }: {
  teamName: string; teamLogo: string; coach: { name: string | null; logo: string | null } | null; players: any[]; lang: string;
}) {
  const subs = players.filter((p: any) => !p.isStarter);
  return (
    <div className="bg-zinc-900 border border-white/[0.05] rounded-xl overflow-hidden shadow-md">
      <div className="flex items-center justify-between px-3 py-2 bg-zinc-800 border-b border-white/[0.04]">
        <div className="flex items-center gap-1.5">
          <SafeImage src={teamLogo} alt={teamName} width={16} height={16} className="object-contain" />
          <span className="text-[11px] font-bold text-white uppercase tracking-wider">{teamName}</span>
        </div>
        {coach?.name && (
          <div className="flex items-center gap-1.5 bg-white/[0.03] px-2 py-0.5 max-w-[200px]">
            {coach.logo && (
              <div className="w-4 h-4 rounded-full overflow-hidden bg-zinc-800 shrink-0 border border-white/10 relative">
                <SafeImage src={coach.logo} alt={coach.name} fill className="object-cover" />
              </div>
            )}
            <span className="text-[10px] text-white/85 font-medium truncate">
              {lang === "id" ? "Pelatih" : "Coach"}: {coach.name}
            </span>
          </div>
        )}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 p-3">
        {subs.map((p: any) => {
          const rv = parseFloat(p.rating);
          const rCls = !isNaN(rv) && rv > 0
            ? rv >= 7.0 ? "text-emerald-400" : rv >= 6.0 ? "text-amber-400" : "text-rose-400"
            : "";
          const pGoals = p.incidents?.filter((i: any) => i.type === 1) || [];
          const pYellow = p.incidents?.filter((i: any) => i.type === 3) || [];
          const pRed = p.incidents?.filter((i: any) => i.type === 4) || [];
          const pSubs = p.incidents?.filter((i: any) => i.type === 9) || [];
          return (
            <div key={p.id} className="flex items-center justify-between py-1.5 px-3 hover:bg-white/[0.02] transition-colors rounded-lg border border-white/[0.03] bg-zinc-950/20">
              <div className="flex items-center gap-2 min-w-0">
                <span className="font-mono text-white text-[10px] w-4 shrink-0 text-center">{p.shirtNumber}</span>
                <div className="w-7 h-7 rounded-full bg-zinc-800 shrink-0 overflow-hidden relative">
                  <SafeImage src={p.logo} alt={p.name} fill className="object-cover" />
                </div>
                <span className="text-[12px] font-medium text-white/85 truncate">{p.name}</span>
                <div className="flex items-center gap-1 ml-1.5 shrink-0 select-none">
                  {pGoals.map((_: any, idx: number) => <span key={`g-${idx}`} className="text-[10px]">⚽</span>)}
                  {pYellow.map((inc: any, idx: number) => (
                    <div key={`yc-${idx}`} className="w-2 h-2.5 bg-yellow-400 rounded-sm border border-black/10" title={`Yellow ${inc.minute}'`} />
                  ))}
                  {pRed.map((inc: any, idx: number) => (
                    <div key={`rc-${idx}`} className="w-2 h-2.5 bg-red-500 rounded-sm border border-black/10" title={`Red ${inc.minute}'`} />
                  ))}
                  {pSubs.map((inc: any, idx: number) => {
                    const isIn = inc.inPlayer?.id === p.id;
                    return (
                      <span key={`sub-${idx}`} className={`text-[9.5px] font-bold ${isIn ? "text-emerald-400" : "text-rose-400"}`}
                        title={isIn ? `In ${inc.minute}'` : `Out ${inc.minute}'`}>
                        {isIn ? `↑ ${inc.minute}'` : `↓ ${inc.minute}'`}
                      </span>
                    );
                  })}
                </div>
              </div>
              {p.rating && parseFloat(p.rating) > 0 && (
                <span className={`text-[9.5px] font-black px-1.5 py-0.5 rounded leading-none ${rCls}`}>{p.rating}</span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

interface ChatMessage { id: string; user: string; text: string; time: string; team?: "home" | "away" | "neutral"; }
interface TeamDetail { id: string; name: string; logo: string; country_logo?: string; name_en?: string; }
interface CompDetail { id: string; name: string; logo: string; name_en?: string; }
interface MatchStream { streamName: string; signedUrl: string; isBackup: boolean; isCustom?: number; }
interface MatchAnalysisData { results?: { info?: unknown[]; teams?: TeamDetail[]; competitions?: CompDetail[] }; }

const USER_COLORS = ["text-cyan-400", "text-purple-400", "text-orange-400", "text-pink-400", "text-emerald-400", "text-sky-400", "text-amber-400"];
const getUserColor = (user: string) => USER_COLORS[user.charCodeAt(0) % USER_COLORS.length];

export default function LivePage() {
  const params = useParams();
  const lang = ((Array.isArray(params.lang) ? params.lang[0] : params.lang) || "en") as string;
  const matchId = params.id as string;
  const slug = params.slug as string;
  const [loading, setLoading] = useState(true);
  const [matchData, setMatchData] = useState<any>(null);
  const [matchDetail, setMatchDetail] = useState<any>(null);
  const [streams, setStreams] = useState<MatchStream[]>([]);
  const [activeStreamIndex, setActiveStreamIndex] = useState<number | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [activeTab, setActiveTab] = useState("status");
  const [isVip, setIsVip] = useState(false);
  // URL iklan langsung dari env — tidak tergantung API
  const targetAdUrl = process.env.NEXT_PUBLIC_AD_URL || "https://www.effectivecpmnetwork.com/xzgfq5xkc8?key=55406436bb6e7d868ad1a2c1d9a3f4fc";

  useEffect(() => { window.scrollTo({ top: 0, behavior: "instant" }); }, [matchId]);

  const slugParts = slug.split("-vs-");
  const toTitle = (s: string) => s.split("-").map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
  const fallbackHome = slugParts[0] ? toTitle(slugParts[0]) : "Home Team";
  const fallbackAway = slugParts[1] ? toTitle(slugParts[1]) : "Away Team";

  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true);
        const [resAnalysis, resStreams, resDetail] = await Promise.all([
          getMatchAnalysis(matchId, lang) as Promise<{ success: boolean; data?: MatchAnalysisData }>,
          getLiveStream(matchId, lang) as Promise<{ success: boolean; data?: { streams: MatchStream[] } }>,
          getMatchDetail({ matchId, lang, lineup: true }) as Promise<{ success: boolean; data?: any }>,
        ]);
        if (resAnalysis.success && resAnalysis.data) setMatchData(resAnalysis.data);
        if (resDetail.success && resDetail.data) setMatchDetail(resDetail.data);
        if (resStreams.success && resStreams.data?.streams) {
          const filtered = resStreams.data.streams.filter((s: MatchStream) => Number(s.isCustom) !== 1);
          setStreams(filtered);
          if (filtered.length > 0) setActiveStreamIndex(filtered.length - 1);
        }
        // Fetch VIP status
        try {
          const jsonProfile = await fetch("/api/user/profile").then(r => r.json());
          if (jsonProfile?.isVip) setIsVip(true);
        } catch {}
      } catch {}
      finally { setLoading(false); }
    }
    loadData();

    const pollDetail = setInterval(async () => {
      try {
        const res = await getMatchDetail({ matchId, lang, lineup: false }) as { success: boolean; data?: any };
        if (res.success && res.data) {
          setMatchDetail((prev: any) => ({ ...res.data, lineup: prev?.lineup ?? res.data?.lineup ?? null }));
        }
      } catch {}
    }, 30000);
    return () => clearInterval(pollDetail);
  }, [matchId, lang]);

  useEffect(() => {
    async function loadChat() {
      try {
        const res = await getChatHistory(matchId, lang) as { success: boolean; data?: string[] };
        if (res.success && Array.isArray(res.data)) {
          const parsed = res.data.map((itemStr: string): ChatMessage | null => {
            try {
              const item = JSON.parse(itemStr);
              const barrage = JSON.parse(item.resource?.barrage || "{}");
              return {
                id: item.id || String(Math.random()),
                user: item.user?.nickname || "User",
                text: barrage.text || "",
                time: item.eventTime
                  ? new Date(item.eventTime).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
                  : new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
                team: "neutral" as const,
              };
            } catch { return null; }
          }).filter((msg): msg is ChatMessage => 
            msg !== null && 
            msg.text.trim() !== "" && 
            !/camel\s*live/i.test(msg.text)
          );
          setChatMessages(parsed);
        }
      } catch {}
    }
    loadChat();
    const interval = setInterval(loadChat, 10000);
    return () => clearInterval(interval);
  }, [matchId, lang]);

  const info = matchData?.results?.info;
  const teamsList = matchData?.results?.teams || [];
  const compList = matchData?.results?.competitions || [];
  const homeTeamId = info?.[5] ? (info[5] as unknown[])[0] as string : undefined;
  const awayTeamId = info?.[6] ? (info[6] as unknown[])[0] as string : undefined;
  const compId = info?.[1] as string | undefined;
  const resolvedHome = teamsList.find((t: any) => t.id === homeTeamId) || { name: fallbackHome, logo: "/common/profile.webp", name_en: fallbackHome, country_logo: undefined as string | undefined };
  const resolvedAway = teamsList.find((t: any) => t.id === awayTeamId) || { name: fallbackAway, logo: "/common/profile.webp", name_en: fallbackAway, country_logo: undefined as string | undefined };
  const resolvedComp = compList.find((c: any) => c.id === compId) || { name: "Competition", logo: "/common/profile.webp", name_en: "Competition" };
  const md = matchDetail;
  
  const homeName = md?.match?.homeTeam?.name || resolveName(resolvedHome.name, resolvedHome.name_en, lang);
  const awayName = md?.match?.awayTeam?.name || resolveName(resolvedAway.name, resolvedAway.name_en, lang);
  const compName = md?.match?.competition?.name_en || resolvedComp.name_en || "Liga";
  const homeLogo = md?.match?.homeTeam?.logo || resolvedHome.logo;
  const awayLogo = md?.match?.awayTeam?.logo || resolvedAway.logo;

  const isLive = [2, 3, 4, 5, 7].includes(md?.match?.statusId || 1);
  const isFT = md?.match?.statusId === 8;
  const homeScore = md?.match?.homeScore ?? 0;
  const awayScore = md?.match?.awayScore ?? 0;

  if (loading) {
    return (
      <div className="flex-1 w-full bg-[var(--bg-primary)] text-[var(--text-primary)] min-h-screen pb-16 md:pb-8 flex flex-col items-center justify-center">
        <div className="w-12 h-12 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin" />
        <span className="text-xs font-bold text-[var(--text-muted)] mt-4">Memuat tayangan premium...</span>
      </div>
    );
  }

  return (
    <div className="flex-1 w-full bg-[var(--bg-primary)] text-[var(--text-primary)] min-h-screen pb-16 md:pb-8">
      <div className="max-w-[1280px] mx-auto px-0 md:px-4 py-4 flex flex-col gap-4 md:gap-6 w-full max-md:-mx-1.5 max-md:w-[calc(100%+12px)]">
        
        {/* Navigation back */}
        <div className="flex justify-between items-center border-b border-[var(--border)] pb-3 px-4 md:px-0">
          <Link href="/dashboard/football" className="flex items-center gap-1.5 text-xs font-black text-[var(--text-muted)] hover:text-white transition-colors">
            <ChevronLeft size={16} />
            Kembali
          </Link>
          <span className="text-[9px] font-black border border-[var(--border)] px-2.5 py-1 rounded-full text-emerald-400 uppercase tracking-widest">
            ANTI-BLOCK PROXY
          </span>
        </div>

        {/* Scoreboard banner — always landscape */}
        <div className="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-4 md:p-6 flex flex-row items-center justify-between gap-3 relative overflow-hidden shadow-2xl">
          <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/5 rounded-full blur-[100px]" />
          
          {/* Home team */}
          <div className="flex items-center gap-2 flex-1 min-w-0">
            <div className="w-9 h-9 shrink-0 relative flex items-center justify-center bg-[var(--bg-primary)]/60 p-1.5 rounded-xl border border-[var(--border)]">
              <SafeImage src={homeLogo} alt={homeName} fill className="object-contain" />
            </div>
            <h2 className="text-xs font-black text-[var(--text-primary)] truncate leading-tight">{homeName}</h2>
          </div>

          {/* Scores */}
          <div className="flex flex-col items-center justify-center text-center gap-0.5 shrink-0 px-2">
            <span className="text-[8px] font-black text-emerald-400 uppercase tracking-widest truncate max-w-[90px]">
              {compName}
            </span>
            <div className="text-2xl font-black text-[var(--text-primary)] flex items-center gap-2 tabular-nums tracking-tighter">
              <span>{homeScore}</span>
              <span className="text-slate-600 font-medium text-lg">:</span>
              <span>{awayScore}</span>
            </div>
            <span className={`px-2 py-0.5 rounded-full font-black text-[8px] uppercase tracking-wider ${
              isLive
                ? "bg-red-500/10 text-red-500 border border-red-500/20 animate-pulse"
                : isFT
                ? "bg-[var(--bg-primary)] text-[var(--text-muted)] border border-[var(--border)]"
                : "bg-[var(--bg-primary)] text-[var(--text-light)] border border-[var(--border)]"
            }`}>
              {md?.match?.period || "Scheduled"}
            </span>
          </div>

          {/* Away team */}
          <div className="flex items-center gap-2 flex-1 min-w-0 justify-end">
            <h2 className="text-xs font-black text-[var(--text-primary)] truncate leading-tight text-right">{awayName}</h2>
            <div className="w-9 h-9 shrink-0 relative flex items-center justify-center bg-[var(--bg-primary)]/60 p-1.5 rounded-xl border border-[var(--border)]">
              <SafeImage src={awayLogo} alt={awayName} fill className="object-contain" />
            </div>
          </div>
        </div>

        {/* Stream & Chat section (Split view on Desktop) */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-0 md:gap-6 items-start">
          
          {/* Left / Center: Stream Video + Tabs */}
          <div className="lg:col-span-2 space-y-0 md:space-y-6">
            
            {/* Stream Player */}
            <div className="bg-[var(--bg-card)] border border-[var(--border)] p-0 rounded-3xl shadow-xl overflow-hidden">
              {streams.length > 0 && activeStreamIndex !== null && streams[activeStreamIndex]?.signedUrl ? (
                <div className="space-y-3">
                  <HlsPlayer
                    src={streams[activeStreamIndex].signedUrl}
                    streams={streams}
                    activeStreamIndex={activeStreamIndex}
                    onChangeStream={(idx) => setActiveStreamIndex(idx)}
                    lang={lang}
                    isVip={isVip}
                    targetAdUrl={targetAdUrl}
                  />
                  {/* Backup selector buttons */}
                  {streams.length > 1 && (
                    <div className="flex items-center gap-2 px-2 py-1">
                      <span className="text-[9px] font-black text-[var(--text-muted)] uppercase mr-1">SERVER SOURCE:</span>
                      {streams.map((s, idx) => (
                        <button
                          key={s.streamName}
                          onClick={() => setActiveStreamIndex(idx)}
                          className={`px-3 py-1.5 rounded-xl text-[9px] font-black border transition-all cursor-pointer ${
                            activeStreamIndex === idx
                              ? "bg-emerald-500 border-emerald-500 text-white"
                              : "bg-[var(--bg-primary)] border-[var(--border)] text-[var(--text-muted)] hover:text-white"
                          }`}
                        >
                          Server {idx + 1} {s.isBackup ? "(Backup)" : "(Utama)"}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <div className="aspect-video w-full bg-[var(--bg-primary)]/60 rounded-2xl flex flex-col items-center justify-center text-center gap-2 p-6 border border-[var(--border)]">
                  <AlertTriangle size={32} className="text-amber-500 animate-bounce" />
                  <h4 className="text-xs font-black">Link Streaming Belum Aktif</h4>
                  <p className="text-[10px] text-[var(--text-muted)] max-w-xs leading-relaxed">
                    Siaran langsung siap diputar beberapa menit menjelang waktu kick-off pertandingan.
                  </p>
                </div>
              )}
            </div>

            {/* Tabs selector — grid 3 col, no scroll */}
            <div className="grid grid-cols-3 border-b border-[var(--border)]">
              {[
                { id: "status", label: "Info", icon: Tv },
                { id: "lineup", label: "Lineup", icon: Users },
                { id: "analysis", label: "Statistik", icon: BarChart3 },
              ].map((tab) => {
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex items-center justify-center gap-1.5 py-2.5 border-b-2 font-black text-[11px] transition-all cursor-pointer ${
                      activeTab === tab.id
                        ? "border-emerald-500 text-emerald-500"
                        : "border-transparent text-[var(--text-muted)] hover:text-[var(--text-secondary)]"
                    }`}
                  >
                    <Icon size={13} />
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* Tabs contents */}
            <div className="min-h-[150px] px-0 py-4">
              
              {/* Tab 1: Info */}
              {activeTab === "status" && (
                <div className="space-y-4">
                  {/* Odds Info */}
                  {md?.odds ? (
                    <div className="bg-[var(--bg-card)] border border-[var(--border)] p-4 rounded-2xl space-y-3">
                      <h4 className="text-[10px] font-black text-[var(--text-muted)] uppercase tracking-wider">Odds 1X2</h4>
                      <div className="grid grid-cols-3 gap-2">
                        <div className="bg-[var(--bg-primary)]/40 p-3 rounded-xl text-center border border-[var(--border)]">
                          <p className="text-[8px] text-[var(--text-light)] font-black uppercase truncate">{homeName}</p>
                          <p className="text-sm font-black text-emerald-400 mt-1">{md.odds.win1 || "-"}</p>
                        </div>
                        <div className="bg-[var(--bg-primary)]/40 p-3 rounded-xl text-center border border-[var(--border)]">
                          <p className="text-[8px] text-[var(--text-light)] font-black uppercase">Seri</p>
                          <p className="text-sm font-black text-amber-400 mt-1">{md.odds.draw || "-"}</p>
                        </div>
                        <div className="bg-[var(--bg-primary)]/40 p-3 rounded-xl text-center border border-[var(--border)]">
                          <p className="text-[8px] text-[var(--text-light)] font-black uppercase truncate">{awayName}</p>
                          <p className="text-sm font-black text-rose-400 mt-1">{md.odds.win2 || "-"}</p>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="text-center py-6 text-[11px] text-[var(--text-muted)] font-bold">Data tidak tersedia</div>
                  )}
                  {/* Promo & Iklan */}
                  <PromoBanner isVip={isVip} />
                </div>
              )}

              {/* Tab 2: Lineup Pemain */}
              {activeTab === "lineup" && (
                <div className="space-y-6">
                  {md?.lineup ? (
                    <div className="space-y-6">
                      
                      {/* Coach details */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="bg-[var(--bg-card)] border border-[var(--border)] p-4 rounded-2xl flex items-center justify-between">
                          <div>
                            <span className="text-[9px] text-[var(--text-muted)] font-black uppercase">Formasi {homeName}</span>
                            <p className="text-sm font-black text-white mt-0.5">{md.lineup.homeFormation || "Tidak ada"}</p>
                          </div>
                          {md.lineup.homeCoach?.name && (
                            <div className="text-right">
                              <span className="text-[9px] text-[var(--text-muted)] font-black uppercase">Pelatih</span>
                              <p className="text-xs font-bold text-white mt-0.5">{md.lineup.homeCoach.name}</p>
                            </div>
                          )}
                        </div>
                        <div className="bg-[var(--bg-card)] border border-[var(--border)] p-4 rounded-2xl flex items-center justify-between">
                          <div>
                            <span className="text-[9px] text-[var(--text-muted)] font-black uppercase">Formasi {awayName}</span>
                            <p className="text-sm font-black text-white mt-0.5">{md.lineup.awayFormation || "Tidak ada"}</p>
                          </div>
                          {md.lineup.awayCoach?.name && (
                            <div className="text-right">
                              <span className="text-[9px] text-[var(--text-muted)] font-black uppercase">Pelatih</span>
                              <p className="text-xs font-bold text-white mt-0.5">{md.lineup.awayCoach.name}</p>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Tactic Pitch field (2D Soccer Pitch layout) */}
                      <div className="relative w-full aspect-[4/5] sm:aspect-[1.6] bg-[var(--bg-card)] border border-[var(--border)] rounded-3xl overflow-hidden shadow-2xl">
                        
                        {/* Soccer Field markings */}
                        <div className="absolute inset-4 border border-white/5 z-0" />
                        <div className="absolute top-1/2 inset-x-4 border-t border-white/5 z-0 -translate-y-1/2" />
                        <div className="absolute top-1/2 left-1/2 w-32 h-32 border border-white/5 rounded-full z-0 -translate-x-1/2 -translate-y-1/2" />
                        
                        {/* Home team starters */}
                        <div className="absolute inset-x-0 bottom-4 top-1/2 z-10 flex items-center justify-center">
                          {md.lineup.home.filter((p: any) => p.isStarter).map((p: any) => {
                            const leftPos = p.y ? (p.y / 100) * 100 : 50;
                            const bottomPos = p.x ? (p.x / 100) * 100 : 10;
                            return (
                              <PlayerIcon
                                key={p.id}
                                p={p}
                                left={leftPos}
                                top={100 - (bottomPos / 2 + 5)}
                              />
                            );
                          })}
                        </div>

                        {/* Away team starters */}
                        <div className="absolute inset-x-0 top-4 bottom-1/2 z-10 flex items-center justify-center">
                          {md.lineup.away.filter((p: any) => p.isStarter).map((p: any) => {
                            const leftPos = p.y ? (p.y / 100) * 100 : 50;
                            const topPos = p.x ? (p.x / 100) * 100 : 10;
                            return (
                              <PlayerIcon
                                key={p.id}
                                p={p}
                                left={100 - leftPos}
                                top={topPos / 2 + 5}
                              />
                            );
                          })}
                        </div>

                      </div>

                      {/* Substitutes lists */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <SubstitutesSection
                          teamName={homeName}
                          teamLogo={homeLogo}
                          coach={md.lineup.homeCoach}
                          players={md.lineup.home}
                          lang={lang}
                        />
                        <SubstitutesSection
                          teamName={awayName}
                          teamLogo={awayLogo}
                          coach={md.lineup.awayCoach}
                          players={md.lineup.away}
                          lang={lang}
                        />
                      </div>

                    </div>
                  ) : (
                    <div className="bg-[var(--bg-card)] border border-[var(--border)] p-10 rounded-3xl text-center flex flex-col items-center justify-center gap-2">
                      <Users size={28} className="text-slate-600" />
                      <h4 className="text-xs font-black">Lineup Belum Tersedia</h4>
                      <p className="text-[10px] text-[var(--text-muted)] max-w-xs leading-normal">
                        Formasi pemain akan dirilis secara resmi oleh tim beberapa menit sebelum pertandingan dimulai.
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* Tab 3: Statistik & Analisis */}
              {activeTab === "analysis" && (
                <div className="space-y-6">
                  
                  {/* Season statistics comparison */}
                  <div className="bg-[var(--bg-card)] border border-[var(--border)] p-5 rounded-3xl space-y-4">
                    <h3 className="text-xs font-black text-[var(--text-muted)] uppercase tracking-wider flex items-center gap-2">
                      <BarChart3 size={14} className="text-emerald-500" />
                      Statistik Performa Liga
                    </h3>
                    
                    <div className="grid grid-cols-3 text-center text-[10px] font-black uppercase text-[var(--text-muted)] pb-2 border-b border-[var(--border)]">
                      <span className="text-left truncate max-w-[120px]">{homeName}</span>
                      <span>Kategori</span>
                      <span className="text-right truncate max-w-[120px]">{awayName}</span>
                    </div>

                    <div className="space-y-3">
                      {[
                        { label: "Main", key: "played" },
                        { label: "Menang", key: "w" },
                        { label: "Seri", key: "d" },
                        { label: "Kalah", key: "l" },
                        { label: "Gol Memasukkan", key: "gf" },
                        { label: "Gol Kemasukan", key: "ga" },
                        { label: "Poin Liga", key: "pts" }
                      ].map((stat) => (
                        <div key={stat.key} className="grid grid-cols-3 text-center items-center text-xs font-bold">
                          <span className="text-left text-white">{md?.seasonStats?.home?.[stat.key] ?? 0}</span>
                          <span className="text-[10px] text-[var(--text-muted)] font-medium">{stat.label}</span>
                          <span className="text-right text-white">{md?.seasonStats?.away?.[stat.key] ?? 0}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Formations and recent results history */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    
                    {/* Home Team recent forms */}
                    <div className="bg-[var(--bg-card)] border border-[var(--border)] p-4 rounded-2xl">
                      <h4 className="text-[10px] font-black text-[var(--text-muted)] uppercase mb-3">10 Laga Terakhir {homeName}</h4>
                      <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none">
                        {md?.recentResults?.home?.map((item: any) => (
                          <span
                            key={item.id}
                            className={`w-6 h-6 rounded-lg flex items-center justify-center text-[9px] font-black border border-[var(--border)] shrink-0 ${
                              item.result === "W"
                                ? "bg-emerald-500/15 text-emerald-400"
                                : item.result === "D"
                                ? "bg-amber-500/15 text-amber-400"
                                : "bg-rose-500/15 text-rose-450"
                            }`}
                            title={`${item.homeTeam?.name || "Tim"} vs ${item.awayTeam?.name || "Tim"} (${item.scoreFT})`}
                          >
                            {item.result}
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Away Team recent forms */}
                    <div className="bg-[var(--bg-card)] border border-[var(--border)] p-4 rounded-2xl">
                      <h4 className="text-[10px] font-black text-[var(--text-muted)] uppercase mb-3">10 Laga Terakhir {awayName}</h4>
                      <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none">
                        {md?.recentResults?.away?.map((item: any) => (
                          <span
                            key={item.id}
                            className={`w-6 h-6 rounded-lg flex items-center justify-center text-[9px] font-black border border-[var(--border)] shrink-0 ${
                              item.result === "W"
                                ? "bg-emerald-500/15 text-emerald-400"
                                : item.result === "D"
                                ? "bg-amber-500/15 text-amber-400"
                                : "bg-rose-500/15 text-rose-450"
                            }`}
                            title={`${item.homeTeam?.name || "Tim"} vs ${item.awayTeam?.name || "Tim"} (${item.scoreFT})`}
                          >
                            {item.result}
                          </span>
                        ))}
                      </div>
                    </div>

                  </div>

                </div>
              )}

            </div>

          </div>

          {/* Right Panel: Live Chat — on mobile directly below, on desktop sidebar */}
          <div className="bg-[var(--bg-card)] border border-[var(--border)] rounded-3xl overflow-hidden flex flex-col h-[400px] md:h-[580px] shadow-2xl">
            
            {/* Header */}
            <div className="px-4 py-3 bg-[var(--bg-primary)] border-b border-[var(--border)] flex justify-between items-center shrink-0">
              <span className="text-xs font-black flex items-center gap-1.5">
                <MessageSquare size={14} className="text-emerald-500" />
                Obrolan Langsung ({chatMessages.length})
              </span>
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
            </div>

            {/* Message log */}
            <div className="flex-1 p-3 overflow-y-auto space-y-2 scrollbar-thin scrollbar-track-transparent">
              {chatMessages.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-slate-500 gap-2">
                  <MessageSquare size={24} className="opacity-30" />
                  <span className="text-[10px] font-black">Belum ada obrolan</span>
                </div>
              ) : (
                chatMessages.map((msg) => (
                  <div key={msg.id} className="text-[11px] leading-relaxed break-words bg-[var(--bg-primary)]/45 p-2 rounded-xl border border-[var(--border)]">
                    <div className="flex justify-between items-center gap-1">
                      <span className={`font-black truncate ${getUserColor(msg.user)}`}>{msg.user}</span>
                      <span className="text-[8px] text-[var(--text-light)] font-bold shrink-0">{msg.time}</span>
                    </div>
                    <p className="text-slate-200 mt-0.5">{msg.text}</p>
                  </div>
                ))
              )}
            </div>

            {/* Footer */}
            <div className="px-3 py-2 bg-[var(--bg-primary)] border-t border-[var(--border)] text-[9px] text-[var(--text-muted)] font-bold text-center">
              Dilarang menyebarkan ujaran kebencian atau spam.
            </div>

          </div>

        </div>

      </div>
    </div>
  );
}
