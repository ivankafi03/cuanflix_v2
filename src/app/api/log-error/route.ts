import { NextRequest, NextResponse } from "next/server"

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    console.log("\n====== CLIENT-SIDE ERROR LOGGED ======")
    console.log(JSON.stringify(body, null, 2))
    console.log("======================================\n")
    return NextResponse.json({ success: true })
  } catch {
    return NextResponse.json({ success: false })
  }
}
