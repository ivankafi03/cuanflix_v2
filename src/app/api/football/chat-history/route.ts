import { type NextRequest } from "next/server";
import { sendSuccess, sendError } from "@/lib/api-response";
import { BASE_HEADERS, generateDeviceId, generateUid, generateUserAgentAndChUa } from "@/lib/camel-client";

async function handleRequest(groupId: string, lang: string) {
  try {
    const formattedGroupId = groupId.startsWith("camel_") ? groupId : `camel_${groupId}`;
    const { userAgent, secChUa } = generateUserAgentAndChUa();
    const headers = {
      ...BASE_HEADERS,
      "content-type": "application/json",
      "accept-language": lang,
      "deviceid": generateDeviceId(),
      "uid": generateUid(),
      "user-agent": userAgent,
      "sec-ch-ua": secChUa,
    };

    const response = await fetch("https://api.cameltv.live/account-service/ee/client/getHistoryMessage", {
      method: "POST",
      headers,
      body: JSON.stringify({ groupId: formattedGroupId }),
      cache: "no-store",
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    const cleanData = data?.detail || data?.data || data;
    return sendSuccess(cleanData);
  } catch (error) {
    console.error("[CHAT HISTORY ERROR]", error);
    return sendError("Failed to fetch chat history", 502);
  }
}

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const groupId = searchParams.get("groupId");
  const lang = searchParams.get("lang") || "en";

  if (!groupId) {
    return sendError("Parameter 'groupId' is required", 400);
  }

  return handleRequest(groupId, lang);
}

export async function POST(request: NextRequest) {
  const lang = request.nextUrl.searchParams.get("lang") || "en";
  let body;
  try {
    const text = await request.text();
    if (text) {
      body = JSON.parse(text);
    }
  } catch {
    return sendError("Invalid JSON payload", 400);
  }

  const groupId = body?.groupId;
  if (!groupId || typeof groupId !== "string") {
    return sendError("Parameter 'groupId' is required", 400);
  }

  return handleRequest(groupId, lang);
}
