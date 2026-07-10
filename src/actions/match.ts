"use server"

import { fetchCamel } from "@/lib/camel-client"
import { formatSuccessAction, formatErrorAction } from "@/lib/api-response"

export async function getMatchAnalysis(matchId: string, lang: string = "en") {
  if (!matchId) return formatErrorAction("Parameter 'matchId' is required")
  try {
    const res = await fetchCamel(`/sports_live/football/match/analysis?matchId=${matchId}`, { lang })
    const data = res?.detail || res?.data || res
    return formatSuccessAction(data)
  } catch (error) {
    console.error("[ACTION MATCH ANALYSIS ERROR]", error)
    return formatErrorAction("Failed to fetch match analysis")
  }
}
