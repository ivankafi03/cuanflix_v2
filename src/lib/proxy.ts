import crypto from "crypto";

const PROXY_SECRET = process.env.PROXY_SECRET || "cuanflix-secret-key-12345";

export function generateSignedProxyUrl(targetUrl: string): string {
  const expiry = Date.now() + 6 * 60 * 60 * 1000; // 6 jam expiry
  const hmac = crypto.createHmac("sha256", PROXY_SECRET);
  hmac.update(`${targetUrl}:${expiry}`);
  const token = hmac.digest("hex");
  
  // Return relative/absolute URL path to the proxy endpoint
  return `/api/live/proxy?url=${encodeURIComponent(targetUrl)}&expiry=${expiry}&token=${token}`;
}

export function verifyProxyToken(targetUrl: string, expiryStr: string | null, token: string | null): boolean {
  if (!expiryStr || !token) return false;
  const expiry = parseInt(expiryStr, 10);
  if (isNaN(expiry) || expiry < Date.now()) return false;
  
  const hmac = crypto.createHmac("sha256", PROXY_SECRET);
  hmac.update(`${targetUrl}:${expiry}`);
  const expectedToken = hmac.digest("hex");
  
  try {
    return crypto.timingSafeEqual(Buffer.from(token), Buffer.from(expectedToken));
  } catch {
    return false;
  }
}
