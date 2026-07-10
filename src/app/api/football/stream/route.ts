import { type NextRequest } from "next/server";
import crypto from "crypto";
import { sendSuccess, sendError } from "@/lib/api-response";
import { fetchCamel } from "@/lib/camel-client";
import { generateSignedProxyUrl } from "@/lib/proxy";

interface Stream {
  pushUrl?: string;
  streamUrl: string;
  streamUrlM3u8: string;
  matchTime?: number;
  isBackup: number;
  isCustom?: number;
}

function decryptTxSecret(encryptedBase64: string): string {
  try {
    const keyBase64 = "tVIVSag6HwBa2ixdiJhyoVGv2VhR/2ALR8zNrt+jjcU=";
    const rawKey = Buffer.from(keyBase64, "base64");
    const encryptedBuf = Buffer.from(encryptedBase64.trim(), "base64");

    if (encryptedBuf.length < 28) {
      return encryptedBase64;
    }

    const iv = encryptedBuf.subarray(0, 12);
    const dataAndTag = encryptedBuf.subarray(12);
    const ciphertext = dataAndTag.subarray(0, dataAndTag.length - 16);
    const authTag = dataAndTag.subarray(dataAndTag.length - 16);
    const decipher = crypto.createDecipheriv("aes-256-gcm", rawKey, iv);
    decipher.setAuthTag(authTag);

    let decrypted = decipher.update(ciphertext).toString("utf8");
    decrypted += decipher.final("utf8");
    return decrypted;
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error(`[DECRYPT ERROR] ${message}`);
    return encryptedBase64;
  }
}

async function fetchStreamsByMatchId(matchId: string, lang: string): Promise<Stream[]> {
  const json = await fetchCamel(`/sports_live/loadAnchorsByMatchId?matchId=${encodeURIComponent(matchId)}`, {
    headers: { "content-type": "application/json" },
    lang,
  });

  if (!json.success || json.code !== 0) {
    throw new Error(json.msg || "External API returned failure");
  }

  return json.detail?.streams ?? [];
}

async function fetchStreamToken(streamName: string, lang: string): Promise<{ txSecret: string; txTime: string }> {
  const json = await fetchCamel(`/sports_live/token?streamName=${encodeURIComponent(streamName)}`, {
    headers: { "content-type": "multipart/form-data" },
    lang,
  });

  if (json.status !== 200) {
    throw new Error(json.msg || "Token API returned failure");
  }

  const { txSecret, txTime } = json.data ?? {};
  if (!txSecret || !txTime) {
    throw new Error("Token response missing txSecret or txTime");
  }

  return { txSecret, txTime };
}

function extractStreamName(streamUrl: string): string | null {
  const match = streamUrl.match(/\/live\/([^.]+)\.m3u8/);
  return match ? match[1] : null;
}

function buildSignedUrl(streamUrl: string, txSecret: string, txTime: string): string {
  const baseUrl = streamUrl.replace(/^http:\/\//, "https://");
  const signedUrl = `${baseUrl}?txSecret=${encodeURIComponent(txSecret)}&txTime=${txTime}&lat=9000`;
  return generateSignedProxyUrl(signedUrl);
}

async function getLiveStreamUrl(matchId: string, lang: string) {
  const rawStreams = await fetchStreamsByMatchId(matchId, lang);
  if (rawStreams.length === 0) {
    throw new Error("No streams available for this match");
  }

  const streams = rawStreams.filter((s) => Number(s.isCustom) !== 1);
  if (streams.length === 0) {
    throw new Error("No streams available for this match");
  }

  const signedStreams = await Promise.all(
    streams.map(async (stream) => {
      const streamUrl = stream.streamUrlM3u8 || stream.streamUrl;
      if (!streamUrl) {
        return null;
      }

      const streamName = extractStreamName(streamUrl);
      if (!streamName) {
        return null;
      }

      try {
        const tokenResult = await fetchStreamToken(streamName, lang);
        const decryptedSecret = decryptTxSecret(tokenResult.txSecret);
        const signedUrl = buildSignedUrl(streamUrl, decryptedSecret, tokenResult.txTime);

        return {
          streamName,
          signedUrl,
          isBackup: stream.isBackup === 1,
        };
      } catch (err) {
        console.error(`[STREAM DETAIL ERROR] streamName=${streamName}`, err);
        return null;
      }
    })
  );

  const successfulStreams = signedStreams.filter((s): s is { streamName: string; signedUrl: string; isBackup: boolean } => s !== null);

  if (successfulStreams.length === 0) {
    throw new Error("No streams available for this match");
  }

  return {
    matchId,
    streams: successfulStreams,
  };
}

export async function GET(request: NextRequest) {
  const matchId = request.nextUrl.searchParams.get("matchId");
  const lang = request.nextUrl.searchParams.get("lang") || "id";

  if (!matchId) {
    return sendError("Parameter 'matchId' is required", 400);
  }

  try {
    const data = await getLiveStreamUrl(matchId, lang);
    return sendSuccess(data);
  } catch (error) {
    console.error("[LIVE STREAM ERROR]", error);
    const isNoStreams = error instanceof Error && error.message.includes("No streams");
    const statusCode = isNoStreams ? 404 : 502;
    const clientMessage = isNoStreams ? "No streams available for this match" : "Failed to get live stream URL";
    return sendError(clientMessage, statusCode);
  }
}

export async function POST(request: NextRequest) {
  const lang = request.nextUrl.searchParams.get("lang") || "id";
  let body: { matchId?: string } | undefined;

  try {
    const text = await request.text();
    if (text) {
      body = JSON.parse(text) as { matchId?: string };
    }
  } catch {
    return sendError("Invalid JSON payload", 400);
  }

  const matchId = body?.matchId;
  if (!matchId || typeof matchId !== "string") {
    return sendError("Parameter 'matchId' is required", 400);
  }

  try {
    const data = await getLiveStreamUrl(matchId, lang);
    return sendSuccess(data);
  } catch (error) {
    console.error("[LIVE STREAM ERROR]", error);
    const isNoStreams = error instanceof Error && error.message.includes("No streams");
    const statusCode = isNoStreams ? 404 : 502;
    const clientMessage = isNoStreams ? "No streams available for this match" : "Failed to get live stream URL";
    return sendError(clientMessage, statusCode);
  }
}
