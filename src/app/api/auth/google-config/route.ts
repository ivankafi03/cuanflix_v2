import { NextResponse } from "next/server"

export async function GET() {
  const clientId = process.env.GOOGLE_CLIENT_ID
  const isMock = !clientId || clientId === "mock-google-client-id"
  return NextResponse.json({ isMock })
}
