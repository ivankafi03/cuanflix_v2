import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import path from "path"
import { writeFile, mkdir, unlink } from "fs/promises"

export async function GET(req: NextRequest) {
  const session = await auth()
  if (!session || session.user.role !== 'ADMIN') {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 })
  }

  try {
    const settings = await prisma.systemSetting.findMany({
      where: {
        key: {
          in: ["SYSTEM_LOGO_URL", "SYSTEM_FAVICON_URL"]
        }
      }
    })

    const logo = settings.find(s => s.key === "SYSTEM_LOGO_URL")?.value || "/logo-default.png"
    const favicon = settings.find(s => s.key === "SYSTEM_FAVICON_URL")?.value || "/favicon-default.ico"

    return NextResponse.json({ logo, favicon }, { status: 200 })
  } catch (error) {
    console.error("Failed to fetch settings:", error)
    return NextResponse.json({ message: "Internal Server Error" }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session || session.user.role !== 'ADMIN') {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 })
  }

  try {
    const formData = await req.formData()
    const logoFile = formData.get("logo") as File | null
    const faviconFile = formData.get("favicon") as File | null

    if (!logoFile && !faviconFile) {
      return NextResponse.json({ message: "Tidak ada file yang diunggah" }, { status: 400 })
    }

    const uploadsDir = path.join(process.cwd(), "public", "uploads", "system")
    await mkdir(uploadsDir, { recursive: true })

    const updatedSettings: Record<string, string> = {}

    // Validation for Logo
    if (logoFile) {
      const sizeInMB = logoFile.size / (1024 * 1024)
      const sizeInKB = logoFile.size / 1024
      
      // Min 5 KB, Max 2 MB
      if (sizeInKB < 5) {
        return NextResponse.json({ message: "Ukuran file logo terlalu kecil (minimal 5 KB)" }, { status: 400 })
      }
      if (sizeInMB > 2) {
        return NextResponse.json({ message: "Ukuran file logo terlalu besar (maksimal 2 MB)" }, { status: 400 })
      }

      // Check format
      const allowedTypes = ["image/png", "image/svg+xml", "image/jpeg", "image/jpg"]
      const isSvg = logoFile.name.endsWith(".svg")
      if (!allowedTypes.includes(logoFile.type) && !isSvg) {
        return NextResponse.json({ message: "Format logo tidak didukung (gunakan PNG, SVG, atau JPG/JPEG)" }, { status: 400 })
      }

      const buffer = Buffer.from(await logoFile.arrayBuffer())
      const fileExt = path.extname(logoFile.name) || ".png"
      const filename = `logo-${Date.now()}${fileExt}`
      const filepath = path.join(uploadsDir, filename)
      
      await writeFile(filepath, buffer)
      const logoUrl = `/uploads/system/${filename}`

      // Remove old logo if it exists and is dynamic
      const oldSetting = await prisma.systemSetting.findUnique({
        where: { key: "SYSTEM_LOGO_URL" }
      })
      if (oldSetting?.value && oldSetting.value.startsWith("/uploads/system/")) {
        try {
          const oldFilepath = path.join(process.cwd(), "public", oldSetting.value)
          await unlink(oldFilepath)
        } catch (err) {
          console.error("Failed to delete old logo file:", err)
        }
      }

      // Save to db
      await prisma.systemSetting.upsert({
        where: { key: "SYSTEM_LOGO_URL" },
        update: { value: logoUrl },
        create: { key: "SYSTEM_LOGO_URL", value: logoUrl, label: "System Logo URL" }
      })

      updatedSettings.logo = logoUrl
    }

    // Validation for Favicon
    if (faviconFile) {
      const sizeInMB = faviconFile.size / (1024 * 1024)
      const sizeInKB = faviconFile.size / 1024

      // Min 1 KB, Max 1 MB
      if (sizeInKB < 1) {
        return NextResponse.json({ message: "Ukuran file favicon terlalu kecil (minimal 1 KB)" }, { status: 400 })
      }
      if (sizeInMB > 1) {
        return NextResponse.json({ message: "Ukuran file favicon terlalu besar (maksimal 1 MB)" }, { status: 400 })
      }

      // Check format
      const allowedTypes = ["image/x-icon", "image/png", "image/vnd.microsoft.icon"]
      const isIcoOrPng = faviconFile.name.endsWith(".ico") || faviconFile.name.endsWith(".png")
      if (!allowedTypes.includes(faviconFile.type) && !isIcoOrPng) {
        return NextResponse.json({ message: "Format favicon tidak didukung (gunakan ICO atau PNG)" }, { status: 400 })
      }

      const buffer = Buffer.from(await faviconFile.arrayBuffer())
      const fileExt = path.extname(faviconFile.name) || ".ico"
      const filename = `favicon-${Date.now()}${fileExt}`
      const filepath = path.join(uploadsDir, filename)

      await writeFile(filepath, buffer)
      const faviconUrl = `/uploads/system/${filename}`

      // Remove old favicon if it exists and is dynamic
      const oldSetting = await prisma.systemSetting.findUnique({
        where: { key: "SYSTEM_FAVICON_URL" }
      })
      if (oldSetting?.value && oldSetting.value.startsWith("/uploads/system/")) {
        try {
          const oldFilepath = path.join(process.cwd(), "public", oldSetting.value)
          await unlink(oldFilepath)
        } catch (err) {
          console.error("Failed to delete old favicon file:", err)
        }
      }

      // Save to db
      await prisma.systemSetting.upsert({
        where: { key: "SYSTEM_FAVICON_URL" },
        update: { value: faviconUrl },
        create: { key: "SYSTEM_FAVICON_URL", value: faviconUrl, label: "System Favicon URL" }
      })

      updatedSettings.favicon = faviconUrl
    }

    return NextResponse.json({ 
      message: "Pengaturan berhasil diperbarui", 
      settings: updatedSettings 
    }, { status: 200 })

  } catch (error) {
    console.error("Upload settings error:", error)
    return NextResponse.json({ message: "Gagal memperbarui pengaturan" }, { status: 500 })
  }
}
