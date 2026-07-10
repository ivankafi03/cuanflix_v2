"use server"

import { fetchCamel } from "@/lib/camel-client"
import { BASE_HEADERS, generateDeviceId, generateUid, generateUserAgentAndChUa } from "@/lib/camel-client"
import { formatSuccessAction, formatErrorAction } from "@/lib/api-response"

export async function getChatHistory(groupId: string, lang: string = "en") {
  if (!groupId) return formatErrorAction("Parameter 'groupId' is required")
  try {
    const formattedGroupId = groupId.startsWith("camel_") ? groupId : `camel_${groupId}`
    const { userAgent, secChUa } = generateUserAgentAndChUa()
    const headers = {
      ...BASE_HEADERS,
      "content-type": "application/json",
      "accept-language": lang,
      "deviceid": generateDeviceId(),
      "uid": generateUid(),
      "user-agent": userAgent,
      "sec-ch-ua": secChUa,
    }

    const response = await fetch("https://api.cameltv.live/account-service/ee/client/getHistoryMessage", {
      method: "POST",
      headers,
      body: JSON.stringify({ groupId: formattedGroupId }),
      cache: "no-store",
    })

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`)
    }

    const data = await response.json()
    const cleanData = data?.detail || data?.data || data
    return formatSuccessAction(cleanData)
  } catch (error) {
    console.error("[CHAT HISTORY ERROR]", error)
    return formatErrorAction("Failed to fetch chat history")
  }
}
