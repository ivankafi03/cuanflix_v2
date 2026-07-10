import crypto from "crypto"

const SECRET = process.env.NEXTAUTH_SECRET || "cuanflix_v2_fallback_secret_key"

export function encryptToken(payload: any): string {
  const key = crypto.scryptSync(SECRET, 'cuanflix_salt', 32)
  const iv = Buffer.alloc(16, 0) // Static IV is fine here since payload contains random timestamp data
  const cipher = crypto.createCipheriv("aes-256-cbc", key, iv)
  let encrypted = cipher.update(JSON.stringify(payload), "utf8", "hex")
  encrypted += cipher.final("hex")
  return encrypted
}

export function decryptToken(token: string): any | null {
  try {
    const key = crypto.scryptSync(SECRET, 'cuanflix_salt', 32)
    const iv = Buffer.alloc(16, 0)
    const decipher = crypto.createDecipheriv("aes-256-cbc", key, iv)
    let decrypted = decipher.update(token, "hex", "utf8")
    decrypted += decipher.final("utf8")
    return JSON.parse(decrypted)
  } catch (err) {
    return null
  }
}
