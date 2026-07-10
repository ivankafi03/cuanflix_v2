"use server";

import crypto from "crypto";
import { fetchCamel } from "@/lib/camel-client";
import { formatSuccessAction, formatErrorAction } from "@/lib/api-response";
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

export async function getLiveStream(matchId: string, lang: string = "en") {
  if (!matchId) return formatErrorAction("Parameter 'matchId' is required");

  try {
    const rawStreams = await fetchStreamsByMatchId(matchId, lang);
    if (rawStreams.length === 0) {
      return formatErrorAction("No streams available for this match");
    }

    const streams = rawStreams.filter((s) => Number(s.isCustom) !== 1);
    if (streams.length === 0) {
      return formatErrorAction("No streams available for this match");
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
      return formatErrorAction("No streams available for this match");
    }

    return formatSuccessAction({
      matchId,
      streams: successfulStreams,
    });
  } catch (error: any) {
    console.error("[LIVE STREAM ACTION ERROR]", error);
    return formatErrorAction("Failed to get live stream URL");
  }
}
