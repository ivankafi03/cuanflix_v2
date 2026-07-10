"use server";

import { fetchCamel, STATUS_MAP } from "@/lib/camel-client";
import { formatSuccessAction, formatErrorAction } from "@/lib/api-response";

function getMatchMinute(kickoffTime: number) {
  return Math.max(0, Math.floor((Date.now() / 1000 - kickoffTime) / 60));
}

function resolveMatchPeriod(statusId: number, kickoffTime?: number) {
  if (statusId !== 4) return STATUS_MAP[statusId] ?? `Unknown(${statusId})`;
  if (!kickoffTime) return STATUS_MAP[4];
  const minute = getMatchMinute(kickoffTime);
  if (minute <= 45) return `First Half ${minute}'`;
  if (minute <= 50) return "Half Time";
  return `Second Half ${Math.min(minute - 5, 90)}'`;
}

function parseOdds(oddsArr: string[]) {
  if (!oddsArr || !oddsArr[1]) return null;
  const n = (s: string) => s.split(",").map(Number);
  const [h, x, a] = n(oddsArr[1]);
  const [ahH, ahLine, ahA] = oddsArr[0] ? n(oddsArr[0]) : [null, null, null];
  const [ouO, ouLine, ouU] = oddsArr[2] ? n(oddsArr[2]) : [null, null, null];
  const [coO, coLine, coU] = oddsArr[3] ? n(oddsArr[3]) : [null, null, null];
  return { win1: h, draw: x, win2: a, ahHome: ahH, ahLine, ahAway: ahA, ouOver: ouO, ouLine, ouUnder: ouU, cornerLine: coLine, cornerOver: coO, cornerUnder: coU };
}

interface MatchResult {
  id: string;
  status_id: number;
  match_time: number;
  home_team_id: string;
  away_team_id: string;
  home_scores: number[];
  away_scores: number[];
  home_position?: string;
  away_position?: string;
  home_team?: { id: string; name: string; name_en: string; logo: string; country_logo?: string };
  away_team?: { id: string; name: string; name_en: string; logo: string; country_logo?: string };
  competition?: { id: string; name: string; name_en: string; logo: string };
  round?: { stage_id: string; group_num: number; round_num: number };
  real_time_data?: { status_id: number; kickoff_time?: number };
  coverage?: { has_stream: number };
}

function calcStats(results: MatchResult[], teamId: string) {
  return results.filter(m => m.status_id === 8).reduce(
    (acc, m) => {
      const isHome = m.home_team_id === teamId;
      const gf = isHome ? m.home_scores[0] : m.away_scores[0];
      const ga = isHome ? m.away_scores[0] : m.home_scores[0];
      acc.played++;
      acc.gf += gf;
      acc.ga += ga;
      if (gf > ga) { acc.w++; acc.pts += 3; }
      else if (gf === ga) { acc.d++; acc.pts++; }
      else acc.l++;
      return acc;
    },
    { played: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0 }
  );
}

function mapRecentResult(m: MatchResult, teamId: string) {
  const isHome = m.home_team_id === teamId;
  const gf = isHome ? m.home_scores[0] : m.away_scores[0];
  const ga = isHome ? m.away_scores[0] : m.home_scores[0];
  return {
    id: m.id,
    date: m.match_time,
    competition: m.competition ?? null,
    homeTeam: m.home_team ?? null,
    awayTeam: m.away_team ?? null,
    scoreFT: `${m.home_scores[0]}-${m.away_scores[0]}`,
    scoreHT: `${m.home_scores[1]}-${m.away_scores[1]}`,
    result: gf > ga ? "W" : gf === ga ? "D" : "L",
  };
}

function mapPlayer(p: Record<string, unknown>) {
  return {
    id: p.id as string,
    name: p.name as string,
    logo: (p.logo as string) || null,
    shirtNumber: p.shirt_number as number,
    position: p.position as string,
    isStarter: p.first === 1,
    isCaptain: p.captain === 1,
    rating: (p.rating as string) ?? null,
    x: p.x as number,
    y: p.y as number,
    incidents: ((p.incidents ?? []) as Record<string, unknown>[]).map(inc => ({
      type: inc.type as number,
      time: inc.time as string,
      minute: inc.minute as number,
      addtime: inc.addtime as number,
      belong: inc.belong as number,
      homeScore: inc.home_score as number,
      awayScore: inc.away_score as number,
      player: inc.player ? { id: (inc.player as Record<string, string>).id, name: (inc.player as Record<string, string>).name } : null,
      assist: inc.assist1 ? { id: (inc.assist1 as Record<string, string>).id, name: (inc.assist1 as Record<string, string>).name } : null,
      inPlayer: inc.in_player ? { id: (inc.in_player as Record<string, string>).id, name: (inc.in_player as Record<string, string>).name } : null,
      outPlayer: inc.out_player ? { id: (inc.out_player as Record<string, string>).id, name: (inc.out_player as Record<string, string>).name } : null,
    })),
  };
}


export async function buildMatchDetail(params: {
  matchId: string;
  homeTeamId?: string | null;
  awayTeamId?: string | null;
  competitionId?: string | null;
  lang: string;
  includeLineup: boolean;
}) {
  const { matchId, lang, includeLineup } = params;
  let homeTeamId = params.homeTeamId;
  let awayTeamId = params.awayTeamId;
  let competitionId = params.competitionId;

  let preFetchedAnalysis: { data?: { results?: { info?: unknown[] } } } | null = null;

  if (!homeTeamId || !awayTeamId || !competitionId) {
    try {
      const analysisRaw = await fetchCamel(`/sports_live/football/match/analysis?matchId=${matchId}`, { lang });
      preFetchedAnalysis = analysisRaw;
      const info = analysisRaw?.data?.results?.info;
      if (info) {
        if (!competitionId) competitionId = info[1] as string;
        if (!homeTeamId) homeTeamId = info[5]?.[0] as string;
        if (!awayTeamId) awayTeamId = info[6]?.[0] as string;
      }
    } catch { /* fallback ke endpoint berikutnya */ }
  }

  if (!homeTeamId || !awayTeamId || !competitionId) {
    try {
      const matchInfoRaw = await fetchCamel(`/sports_live/football/match/info?matchId=${matchId}`, { lang });
      const matchInfo = matchInfoRaw?.data?.results;
      if (matchInfo) {
        if (!competitionId) competitionId = matchInfo.competition_id as string;
        if (!homeTeamId) homeTeamId = matchInfo.home_team_id as string;
        if (!awayTeamId) awayTeamId = matchInfo.away_team_id as string;
      }
    } catch { /* fallback ke endpoint berikutnya */ }
  }

  if (!homeTeamId || !awayTeamId || !competitionId) {
    try {
      const homeMatchRaw = await fetchCamel("/sports_live/home_match", { lang });
      const liveData = (homeMatchRaw?.data ?? {}) as Record<string, unknown>;
      const allMatches: MatchResult[] = [];
      const directGroups = [liveData.living_group, liveData.obs_group, liveData.hot_group, liveData.other_group];
      for (const group of directGroups) {
        if (Array.isArray(group)) {
          for (const item of group) {
            if (item && Array.isArray(item.match)) allMatches.push(...(item.match as MatchResult[]));
            else if (item?.id) allMatches.push(item as unknown as MatchResult);
          }
        }
      }
      const nestedGroups = [liveData.category_group, liveData.country_group];
      for (const group of nestedGroups) {
        if (Array.isArray(group)) {
          for (const cat of group) {
            if (cat && Array.isArray(cat.competition_match)) {
              for (const item of cat.competition_match) {
                if (item && Array.isArray(item.match)) allMatches.push(...(item.match as MatchResult[]));
              }
            }
          }
        }
      }
      const found = allMatches.find(m => m.id === matchId);
      if (found) {
        if (!homeTeamId) homeTeamId = found.home_team_id;
        if (!awayTeamId) awayTeamId = found.away_team_id;
        if (!competitionId) competitionId = found.competition?.id ?? null;
      }
    } catch { /* semua fallback gagal */ }
  }

  const idsResolved = !!(homeTeamId && awayTeamId && competitionId);
  const hId = homeTeamId ?? "";
  const aId = awayTeamId ?? "";


  const safeVal = (r: PromiseSettledResult<unknown>) =>
    r.status === "fulfilled" ? (r.value as Record<string, Record<string, unknown>>) : null;

  const requests: Promise<unknown>[] = idsResolved
    ? [
      fetchCamel(`/sports_live/football/season/match?${new URLSearchParams({ teamId: hId, competitionId: competitionId!, page: "1", size: "10" })}`, { lang }),
      fetchCamel(`/sports_live/football/season/match?${new URLSearchParams({ teamId: aId, competitionId: competitionId!, page: "1", size: "10" })}`, { lang }),
      fetchCamel(`/sports_live/football/season/match?${new URLSearchParams({ teamId: hId, competitionId: competitionId!, page: "1", size: "20" })}`, { lang }),
      fetchCamel(`/sports_live/football/season/match?${new URLSearchParams({ teamId: aId, competitionId: competitionId!, page: "1", size: "20" })}`, { lang }),
      preFetchedAnalysis ? Promise.resolve(preFetchedAnalysis) : fetchCamel(`/sports_live/football/match/analysis?matchId=${matchId}`, { lang }),
      fetchCamel("/sports_live/home_match", { lang }),
    ]
    : [
      Promise.resolve(null),
      Promise.resolve(null),
      Promise.resolve(null),
      Promise.resolve(null),
      preFetchedAnalysis ? Promise.resolve(preFetchedAnalysis) : Promise.resolve(null),
      fetchCamel("/sports_live/home_match", { lang }),
    ];

  if (includeLineup) {
    requests.push(fetchCamel(`/sports_live/football/match/lineup?matchId=${matchId}`, { lang }));
  }

  const settled = await Promise.allSettled(requests);
  const [s0, s1, s2, s3, s4, s5, s6] = settled;
  const homeRecentRaw = safeVal(s0);
  const awayRecentRaw = safeVal(s1);
  const homeLeagueRaw = safeVal(s2);
  const awayLeagueRaw = safeVal(s3);
  const analysisRaw = safeVal(s4);
  const homeMatchRaw = safeVal(s5);
  const lineupRaw = s6 ? safeVal(s6) : null;

  const homeRecent: MatchResult[] = (homeRecentRaw?.data?.results as MatchResult[]) ?? [];
  const awayRecent: MatchResult[] = (awayRecentRaw?.data?.results as MatchResult[]) ?? [];
  const homeLeague: MatchResult[] = (homeLeagueRaw?.data?.results as MatchResult[]) ?? [];
  const awayLeague: MatchResult[] = (awayLeagueRaw?.data?.results as MatchResult[]) ?? [];
  const liveMatch = homeRecent[0];
  const allLive: MatchResult[] = [];
  const liveData = (homeMatchRaw?.data ?? {}) as Record<string, unknown>;

  const directGroups = [liveData.living_group, liveData.obs_group, liveData.hot_group, liveData.other_group];
  for (const group of directGroups) {
    if (Array.isArray(group)) {
      for (const item of group) {
        if (item && Array.isArray(item.match)) {
          allLive.push(...(item.match as MatchResult[]));
        } else if (item && item.id) {
          allLive.push(item as unknown as MatchResult);
        }
      }
    }
  }

  const nestedGroups = [liveData.category_group, liveData.country_group];
  for (const group of nestedGroups) {
    if (Array.isArray(group)) {
      for (const cat of group) {
        if (cat && Array.isArray(cat.competition_match)) {
          for (const item of cat.competition_match) {
            if (item && Array.isArray(item.match)) {
              allLive.push(...(item.match as MatchResult[]));
            }
          }
        }
      }
    }
  }

  const foundMatch = allLive.find(m => m.id === matchId);
  const rtd = foundMatch?.real_time_data;
  const effectiveStatusId = rtd?.status_id ?? foundMatch?.status_id ?? liveMatch?.status_id ?? 1;
  const kickoffTime = rtd?.kickoff_time ?? foundMatch?.match_time ?? liveMatch?.match_time;

  const ar = (analysisRaw?.data?.results ?? {}) as Record<string, unknown>;
  const analysisTeams = (ar.teams ?? []) as { id: string; name_en: string }[];
  const analysisComps = (ar.competitions ?? []) as { id: string; name_en: string }[];
  const findTeam = (id: string) => analysisTeams.find(t => t.id === id);
  const findComp = (id: string) => analysisComps.find(c => c.id === id);
  const info = (ar.info ?? []) as unknown[];

  const mapFuture = (m: unknown) => {
    const row = m as unknown[];
    const home = row[5] as unknown[];
    const away = row[6] as unknown[];
    const info8 = row[8] as unknown[];
    return {
      id: row[0] as string,
      date: row[3] as number,
      competition: findComp(row[1] as string)?.name_en ?? null,
      home: findTeam(home[0] as string)?.name_en ?? home[0],
      homeId: home[0] as string,
      homeRank: home[1] as string,
      away: findTeam(away[0] as string)?.name_en ?? away[0],
      awayId: away[0] as string,
      awayRank: away[1] as string,
      round: (info8?.[2] as number) ?? null,
    };
  };

  const future = (ar.future ?? {}) as { home?: unknown[]; away?: unknown[] };

  let lineup: any = null;
  if (includeLineup && lineupRaw) {
    const d = (lineupRaw?.data?.results ?? {}) as Record<string, unknown>;
    if (d.lineup) {
      lineup = {
        confirmed: d.confirmed === 1,
        homeFormation: (d.home_formation as string) ?? null,
        awayFormation: (d.away_formation as string) ?? null,
        homeCoach: {
          id: ((d.coach_id as Record<string, string>)?.home) ?? null,
          name: ((d.coach_name as Record<string, string>)?.home) ?? null,
          logo: ((d.coach_id as Record<string, string>)?.home) ? `https://img.thesports.com/football/player/${(d.coach_id as Record<string, string>).home}.png` : null,
        },
        awayCoach: {
          id: ((d.coach_id as Record<string, string>)?.away) ?? null,
          name: ((d.coach_name as Record<string, string>)?.away) ?? null,
          logo: ((d.coach_id as Record<string, string>)?.away) ? `https://img.thesports.com/football/player/${(d.coach_id as Record<string, string>).away}.png` : null,
        },
        home: ((d.lineup as Record<string, unknown[]>)?.home ?? []).map(p => mapPlayer(p as Record<string, unknown>)),
        away: ((d.lineup as Record<string, unknown[]>)?.away ?? []).map(p => mapPlayer(p as Record<string, unknown>)),
      };
    }
  }

  return {
    match: {
      id: matchId,
      period: resolveMatchPeriod(effectiveStatusId, kickoffTime),
      statusId: effectiveStatusId,
      kickoffTime: kickoffTime ?? null,
      minute: (effectiveStatusId === 4 && kickoffTime) ? getMatchMinute(kickoffTime) : null,
      homeScore: foundMatch?.home_scores?.[0] ?? liveMatch?.home_scores?.[0] ?? 0,
      awayScore: foundMatch?.away_scores?.[0] ?? liveMatch?.away_scores?.[0] ?? 0,
      homeScoreHT: foundMatch?.home_scores?.[1] ?? liveMatch?.home_scores?.[1] ?? 0,
      awayScoreHT: foundMatch?.away_scores?.[1] ?? liveMatch?.away_scores?.[1] ?? 0,
      homeRank: foundMatch?.home_position ?? liveMatch?.home_position ?? null,
      awayRank: foundMatch?.away_position ?? liveMatch?.away_position ?? null,
      homeTeam: foundMatch?.home_team ?? liveMatch?.home_team ?? null,
      awayTeam: foundMatch?.away_team ?? liveMatch?.away_team ?? null,
      competition: foundMatch?.competition ?? liveMatch?.competition ?? null,
      matchTime: foundMatch?.match_time ?? liveMatch?.match_time ?? null,
      round: foundMatch?.round?.round_num ?? liveMatch?.round?.round_num ?? null,
      coverage: foundMatch?.coverage ?? liveMatch?.coverage ?? null,
    },
    seasonStats: {
      home: idsResolved ? calcStats(homeLeague, hId) : { played: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0 },
      away: idsResolved ? calcStats(awayLeague, aId) : { played: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0 },
    },
    odds: idsResolved ? parseOdds(info[7] as string[]) : null,
    schedule: {
      home: idsResolved ? (future.home ?? []).map(mapFuture) : [],
      away: idsResolved ? (future.away ?? []).map(mapFuture) : [],
    },
    recentResults: {
      home: idsResolved ? homeRecent.filter(m => m.status_id === 8).slice(0, 10).map(m => mapRecentResult(m, hId)) : [],
      away: idsResolved ? awayRecent.filter(m => m.status_id === 8).slice(0, 10).map(m => mapRecentResult(m, aId)) : [],
    },
    lineup,
  };
}

export async function getMatchDetail(params: {
  matchId: string;
  homeTeamId?: string | null;
  awayTeamId?: string | null;
  competitionId?: string | null;
  lang?: string;
  lineup?: boolean;
}) {
  const { matchId, lang = "en", lineup: includeLineup = false } = params;
  if (!matchId) {
    return formatErrorAction("Parameter 'matchId' is required");
  }
  try {
    const data = await buildMatchDetail({
      matchId,
      homeTeamId: params.homeTeamId,
      awayTeamId: params.awayTeamId,
      competitionId: params.competitionId,
      lang,
      includeLineup,
    });
    return formatSuccessAction(data);
  } catch (error) {
    console.error("[ACTION MATCH DETAIL ERROR]", error);
    return formatErrorAction("Failed to fetch match detail");
  }
}

export async function getMatchLineup(params: { matchId: string; lang?: string }) {
  const { matchId, lang = "en" } = params;

  if (!matchId) return formatErrorAction("Parameter 'matchId' is required");

  try {
    const res = await fetchCamel(`/sports_live/football/match/lineup?matchId=${matchId}`, { lang });
    const d = res?.data?.results;

    if (!d || (!d.lineup?.home?.length && !d.lineup?.away?.length)) {
      return formatErrorAction("Lineup not available for this match");
    }

    const coachPhotoUrl = (coachId: string) =>
      coachId ? `https://img.thesports.com/football/player/${coachId}.png` : null;

    return formatSuccessAction({
      confirmed: d.confirmed === 1,
      homeFormation: (d.home_formation as string) ?? null,
      awayFormation: (d.away_formation as string) ?? null,
      homeCoach: {
        id: (d.coach_id?.home as string) ?? null,
        name: (d.coach_name?.home as string) ?? null,
        logo: coachPhotoUrl(d.coach_id?.home as string),
      },
      awayCoach: {
        id: (d.coach_id?.away as string) ?? null,
        name: (d.coach_name?.away as string) ?? null,
        logo: coachPhotoUrl(d.coach_id?.away as string),
      },
      home: ((d.lineup?.home ?? []) as Record<string, unknown>[]).map(mapPlayer),
      away: ((d.lineup?.away ?? []) as Record<string, unknown>[]).map(mapPlayer),
    });
  } catch (error) {
    console.error("[ACTION MATCH LINEUP ERROR]", error);
    return formatErrorAction("Failed to fetch lineup");
  }
}
