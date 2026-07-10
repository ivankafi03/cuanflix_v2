import { auth } from "@/lib/auth"
import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"

const ipCache = new Map<string, number[]>()
const RATE_LIMIT_WINDOW = 60000 // 1 minute
const MAX_REQUESTS = 300 // max 300 requests per minute

// Paths to exclude from rate limiting (auth endpoints must never be throttled)
const RATE_LIMIT_SKIP_PREFIXES = [
  "/api/auth/",
  "/_next/",
  "/favicon",
]

export async function proxy(req: NextRequest) {
  const { nextUrl } = req
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0] || req.headers.get("x-real-ip") || "127.0.0.1"

  // 1. Rate Limiting Check
  // Skip rate limiting for auth and static asset paths
  const shouldSkipRateLimit = RATE_LIMIT_SKIP_PREFIXES.some(prefix => nextUrl.pathname.startsWith(prefix))

  if (!shouldSkipRateLimit) {
    const now = Date.now()
    const timestamps = ipCache.get(ip) || []
    const activeTimestamps = timestamps.filter(ts => now - ts < RATE_LIMIT_WINDOW)
    
    if (activeTimestamps.length >= MAX_REQUESTS) {
      return new NextResponse(
        JSON.stringify({ message: "Terlalu banyak permintaan. Silakan coba sesaat lagi." }),
        { status: 429, headers: { "Content-Type": "application/json" } }
      )
    }

    activeTimestamps.push(Date.now())
    ipCache.set(ip, activeTimestamps)

    // Simple cache garbage collection
    if (Math.random() < 0.05) {
      for (const [key, tsList] of ipCache.entries()) {
        const filtered = tsList.filter(ts => Date.now() - ts < RATE_LIMIT_WINDOW)
        if (filtered.length === 0) {
          ipCache.delete(key)
        } else {
          ipCache.set(key, filtered)
        }
      }
    }
  }
  


  // 2. Auth & Route Protection
  const session = await auth()
  const isLoggedIn = !!session
  const isBanned = (session?.user as any)?.isBanned === true

  const isBannedPage = nextUrl.pathname === "/banned"
  const isAuthPage = nextUrl.pathname.startsWith("/login") || nextUrl.pathname.startsWith("/register")
  const isDashboard = nextUrl.pathname.startsWith("/dashboard")
  const isAdmin = nextUrl.pathname.startsWith("/admin")

  // If user is banned, redirect to /banned (except if already on /banned or accessing api)
  if (isLoggedIn && isBanned) {
    if (!isBannedPage && !nextUrl.pathname.startsWith("/api")) {
      return NextResponse.redirect(new URL("/banned", nextUrl))
    }
    return NextResponse.next()
  }

  // If user is NOT banned, redirect away from /banned to dashboard
  if (isLoggedIn && !isBanned && isBannedPage) {
    return NextResponse.redirect(new URL("/dashboard", nextUrl))
  }

  // Redirect to dashboard if logged in and on auth page
  if (isLoggedIn && isAuthPage) {
    return NextResponse.redirect(new URL("/dashboard", nextUrl))
  }

  // Redirect to login if not logged in and on protected page
  if (!isLoggedIn && (isDashboard || isAdmin || isBannedPage)) {
    return NextResponse.redirect(new URL("/login", nextUrl))
  }

  // Admin-only pages
  if (isAdmin && session?.user?.role !== "ADMIN") {
    return NextResponse.redirect(new URL("/dashboard", nextUrl))
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/admin/:path*",
    "/api/:path*",
    "/banned",
    "/login",
    "/register",
  ],
}
