import { type NextRequest } from "next/server";
import { sendSuccess, sendError } from "@/lib/api-response";
import { fetchCamel } from "@/lib/camel-client";

async function handleRequest(day: string | undefined, lang: string) {
  try {
    const url = day
      ? `/sports_live/home_match?day=${encodeURIComponent(day)}`
      : `/sports_live/home_match`;
    const data = await fetchCamel(url, {
      headers: { "accept": "*/*" },
      lang,
    });
    const cleanData = data?.detail || data?.data || data;
    return sendSuccess(cleanData);
  } catch (err: any) {
    console.error("[HOME MATCH ERROR]", err);
    return sendError("Failed to fetch home matches", 502);
  }
}

export async function GET(request: NextRequest) {
  const day = request.nextUrl.searchParams.get("day") || undefined;
  const lang = request.nextUrl.searchParams.get("lang") || "id";
  return handleRequest(day, lang);
}

export async function POST(request: NextRequest) {
  const lang = request.nextUrl.searchParams.get("lang") || "id";
  let body;
  try {
    const text = await request.text();
    if (text) {
      body = JSON.parse(text);
    }
  } catch {
    return sendError("Invalid JSON payload", 400);
  }

  const day = body?.day || undefined;
  if (day !== undefined && typeof day !== "string") {
    return sendError("Parameter 'day' must be a string", 400);
  }

  return handleRequest(day, lang);
}
