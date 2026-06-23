import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { promises as fs } from "fs"
import path from "path"

function getMimeType(filePath: string): string {
  const ext = path.extname(filePath).toLowerCase()
  switch (ext) {
    case ".ico": return "image/x-icon"
    case ".png": return "image/png"
    default: return "image/x-icon"
  }
}

export async function GET(req: NextRequest) {
  try {
    const setting = await prisma.systemSetting.findUnique({
      where: { key: "SYSTEM_FAVICON_URL" }
    })
    
    let faviconUrl = setting?.value || "/favicon-default.ico"
    
    if (faviconUrl.startsWith("/")) {
      const filePath = path.join(process.cwd(), "public", faviconUrl)
      try {
        const fileBuffer = await fs.readFile(filePath)
        const mimeType = getMimeType(filePath)
        
        return new NextResponse(fileBuffer, {
          headers: {
            "Content-Type": mimeType,
            "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate"
          }
        })
      } catch (err) {
        console.error("Local favicon file not found, falling back:", err)
        faviconUrl = "/favicon-default.ico"
      }
    }
    
    if (faviconUrl.startsWith("http")) {
      return NextResponse.redirect(new URL(faviconUrl, req.url))
    }
    
    const defaultPath = path.join(process.cwd(), "public", "favicon-default.ico")
    const fileBuffer = await fs.readFile(defaultPath)
    return new NextResponse(fileBuffer, {
      headers: {
        "Content-Type": "image/x-icon",
        "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate"
      }
    })
    
  } catch (e) {
    console.error("Failed to serve favicon:", e)
    try {
      const defaultPath = path.join(process.cwd(), "public", "favicon-default.ico")
      const fileBuffer = await fs.readFile(defaultPath)
      return new NextResponse(fileBuffer, {
        headers: {
          "Content-Type": "image/x-icon",
          "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate"
        }
      })
    } catch (err) {
      return new NextResponse("Not Found", { status: 404 })
    }
  }
}
