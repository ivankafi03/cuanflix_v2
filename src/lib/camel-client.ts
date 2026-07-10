import crypto from "crypto";

export const STATUS_MAP: Record<number, string> = {
  1: "Scheduled",
  2: "Not Started",
  3: "First Half",
  4: "In Progress",
  5: "Half Time",
  6: "Second Half",
  7: "Extra Time",
  8: "Finished",
  9: "Postponed",
  10: "Cancelled",
};

const BASE_URL = "https://api.cameltv.live/camel-service/ee";

const SUPPORTED_LANGUAGES = ["en", "id", "ar", "hi", "bn", "es", "pt-BR", "pt-PT"];

export const BASE_HEADERS = {
  "accept": "application/json, text/plain, */*",
  "appversion": "20.0.0.0",
  "cache-control": "no-cache",
  "device": "WEB",
  "node": "camel",
  "origin": "https://www.camel1.tv",
  "pragma": "no-cache",
  "priority": "u=1, i",
  "referer": "https://www.camel1.tv/",
  "region": "XM",
  "sec-ch-ua-mobile": "?1",
  "sec-ch-ua-platform": '"Android"',
  "sec-fetch-dest": "empty",
  "sec-fetch-mode": "cors",
  "sec-fetch-site": "cross-site",
};

export function generateDeviceId(): string {
  return crypto.randomUUID();
}

export function generateUid(): string {
  const randomDigits = Math.floor(100000000 + Math.random() * 900000000);
  return `Anony${randomDigits}`;
}

export function generateUserAgentAndChUa() {
  const androidVersions = [11, 12, 13, 14, 15];
  const pixelModels = [6, 7, 8, 9];
  const chromeVersions = [120, 122, 126, 130, 135, 140, 145, 149];
  const androidVer = androidVersions[Math.floor(Math.random() * androidVersions.length)];
  const pixelModel = pixelModels[Math.floor(Math.random() * pixelModels.length)];
  const chromeVer = chromeVersions[Math.floor(Math.random() * chromeVersions.length)];
  const userAgent = `Mozilla/5.0 (Linux; Android ${androidVer}; Pixel ${pixelModel}) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${chromeVer}.0.0.0 Mobile Safari/537.36`;
  const secChUa = `"Google Chrome";v="${chromeVer}", "Chromium";v="${chromeVer}", "Not)A;Brand";v="24"`;

  return { userAgent, secChUa };
}

export async function fetchCamel(path: string, options: RequestInit & { lang?: string } = {}) {
  const url = path.startsWith("http") ? path : `${BASE_URL}${path}`;

  let acceptLanguage = "en";
  if (options.lang && SUPPORTED_LANGUAGES.includes(options.lang)) {
    acceptLanguage = options.lang;
  } else if (options.headers) {
    const headersRecord = options.headers as Record<string, string>;
    if (
      headersRecord["accept-language"] &&
      typeof headersRecord["accept-language"] === "string" &&
      SUPPORTED_LANGUAGES.includes(headersRecord["accept-language"])
    ) {
      acceptLanguage = headersRecord["accept-language"];
    }
  }

  const fetchOptions = { ...options };
  delete fetchOptions.lang;

  const { userAgent, secChUa } = generateUserAgentAndChUa();
  const dynamicHeaders = {
    "deviceid": generateDeviceId(),
    "uid": generateUid(),
    "user-agent": userAgent,
    "sec-ch-ua": secChUa,
  };

  const headers = {
    ...BASE_HEADERS,
    ...dynamicHeaders,
    "accept-language": acceptLanguage,
    ...fetchOptions.headers,
  };

  const response = await fetch(url, {
    ...fetchOptions,
    headers,
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`);
  }

  return response.json();
}
