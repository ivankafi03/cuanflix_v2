import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { promises as fs } from "fs"
import path from "path"

function getMimeType(filePath: string): string {
  const ext = path.extname(filePath).toLowerCase()
  switch (ext) {
    case ".png": return "image/png"
    case ".jpg":
    case ".jpeg": return "image/jpeg"
    case ".svg": return "image/svg+xml"
    case ".ico": return "image/x-icon"
    case ".gif": return "image/gif"
    default: return "image/png"
  }
}

export async function GET(req: NextRequest) {
  try {
    const setting = await prisma.systemSetting.findUnique({
      where: { key: "SYSTEM_LOGO_URL" }
    })
    
    let logoUrl = setting?.value || "/logo-default.png"
    
    if (logoUrl.startsWith("/")) {
      const filePath = path.join(process.cwd(), "public", logoUrl)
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
        console.error("Local logo file not found, falling back:", err)
        logoUrl = "/logo-default.png"
      }
    }
    
    if (logoUrl.startsWith("http")) {
      return NextResponse.redirect(new URL(logoUrl, req.url))
    }
    
    const defaultPath = path.join(process.cwd(), "public", "logo-default.png")
    const fileBuffer = await fs.readFile(defaultPath)
    return new NextResponse(fileBuffer, {
      headers: {
        "Content-Type": "image/png",
        "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate"
      }
    })
    
  } catch (e) {
    console.error("Failed to serve logo:", e)
    try {
      const defaultPath = path.join(process.cwd(), "public", "logo-default.png")
      const fileBuffer = await fs.readFile(defaultPath)
      return new NextResponse(fileBuffer, {
        headers: {
          "Content-Type": "image/png",
          "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate"
        }
      })
    } catch (err) {
      return new NextResponse("Not Found", { status: 404 })
    }
  }
}
