import { NextRequest } from "next/server";
import { verifyProxyToken, generateSignedProxyUrl } from "@/lib/proxy";

const FETCH_TIMEOUT_MS = 15_000;

async function fetchWithTimeout(url: string, options: RequestInit, timeoutMs: number): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

export async function GET(request: NextRequest) {
  const urlParam = request.nextUrl.searchParams.get("url");
  const tokenParam = request.nextUrl.searchParams.get("token");
  const expiryParam = request.nextUrl.searchParams.get("expiry");

  if (!urlParam) {
    return new Response("Missing 'url' parameter", { status: 400 });
  }

  if (!verifyProxyToken(urlParam, expiryParam, tokenParam)) {
    return new Response("Forbidden: Invalid or expired token", { status: 403 });
  }

  try {
    const targetUrl = new URL(urlParam);

    const headers = new Headers();
    headers.set("Referer", "https://www.camel1.tv/");
    headers.set("Origin", "https://www.camel1.tv");
    headers.set(
      "User-Agent",
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
    );
    headers.set("Accept", "*/*");
    headers.set("Accept-Language", "en-US,en;q=0.9");
    headers.set("Cache-Control", "no-cache");

    const res = await fetchWithTimeout(targetUrl.href, { headers, cache: "no-store" }, FETCH_TIMEOUT_MS);

    if (!res.ok) {
      console.error(`[LIVE PROXY] Upstream error: ${res.status} ${res.statusText} for ${targetUrl.href}`);
      return new Response(`Failed to fetch stream: ${res.statusText}`, { status: res.status });
    }

    const contentType = res.headers.get("content-type") || "";
    const isM3u8 =
      contentType.includes("mpegurl") ||
      contentType.includes("x-mpegurl") ||
      targetUrl.pathname.endsWith(".m3u8") ||
      targetUrl.pathname.endsWith(".m3u");

    if (isM3u8) {
      const playlistText = await res.text();
      const lines = playlistText.split(/\r?\n/);

      const modifiedLines = lines.map((line) => {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith("#")) return line;

        try {
          const absoluteUrl = new URL(trimmed, targetUrl.href).href;

          return generateSignedProxyUrl(absoluteUrl);
        } catch (err) {
          console.error("[LIVE PROXY PARSE ERROR] Failed to parse line:", trimmed, err);
          return line;
        }
      });

      const rewrittenLines = modifiedLines.map((line) => {
        if (!line.startsWith("#")) return line;
        return line.replace(/URI="([^"]+)"/g, (_, uri) => {
          try {
            const absUri = new URL(uri, targetUrl.href).href;
            return `URI="${generateSignedProxyUrl(absUri)}"`;
          } catch {
            return `URI="${uri}"`;
          }
        });
      });

      const modifiedPlaylist = rewrittenLines.join("\n");

      return new Response(modifiedPlaylist, {
        status: 200,
        headers: {
          "Content-Type": "application/vnd.apple.mpegurl",
          "Access-Control-Allow-Origin": "*",
          "Cache-Control": "no-cache, no-store, must-revalidate",
          Pragma: "no-cache",
        },
      });
    }

    const isTs =
      contentType.includes("video/") ||
      contentType.includes("application/octet-stream") ||
      targetUrl.pathname.endsWith(".ts") ||
      targetUrl.pathname.endsWith(".aac") ||
      targetUrl.pathname.endsWith(".mp4");

    const responseContentType = isTs
      ? contentType || "video/mp2t"
      : contentType || "application/octet-stream";

    return new Response(res.body, {
      status: 200,
      headers: {
        "Content-Type": responseContentType,
        "Access-Control-Allow-Origin": "*",
        "Cache-Control": "no-cache, no-store, must-revalidate",
        Pragma: "no-cache",
        ...(res.headers.get("content-length")
          ? { "Content-Length": res.headers.get("content-length")! }
          : {}),
      },
    });
  } catch (error: any) {
    if (error?.name === "AbortError") {
      console.error("[LIVE PROXY TIMEOUT]", urlParam);
      return new Response("Gateway Timeout: upstream server too slow", { status: 504 });
    }
    console.error("[LIVE PROXY ERROR]", error);
    return new Response("Internal Server Error", { status: 500 });
  }
}
