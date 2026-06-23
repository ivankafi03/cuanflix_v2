import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import path from "path"
import { writeFile, mkdir } from "fs/promises"

const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
const ALLOWED_EXTENSIONS: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
}
const MAX_FILE_SIZE = 2 * 1024 * 1024 // 2MB

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 })
  }

  try {
    const formData = await req.formData()
    const file = formData.get("file") as File | null
    if (!file) {
      return NextResponse.json({ message: "File wajib diunggah" }, { status: 400 })
    }

    // Validasi ukuran file
    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json({ message: "Ukuran file maksimal 2MB" }, { status: 400 })
    }

    // Validasi tipe MIME (dari header browser, bukan ekstensi nama file)
    if (!ALLOWED_MIME_TYPES.includes(file.type)) {
      return NextResponse.json({ message: "Hanya file gambar (JPG, PNG, WebP, GIF) yang diizinkan" }, { status: 400 })
    }

    const buffer = Buffer.from(await file.arrayBuffer())

    // Paksa ekstensi dari MIME type — jangan pakai nama file dari user
    const safeExt = ALLOWED_EXTENSIONS[file.type] || '.jpg'
    const filename = `${Date.now()}-${session.user.id}${safeExt}`

    const uploadsDir = path.join(process.cwd(), "public", "uploads", "proofs")

    await mkdir(uploadsDir, { recursive: true })
    await writeFile(path.join(uploadsDir, filename), buffer)

    const url = `/uploads/proofs/${filename}`
    return NextResponse.json({ url }, { status: 200 })
  } catch (error) {
    console.error("Upload error:", error)
    return NextResponse.json({ message: "Gagal mengunggah file" }, { status: 500 })
  }
}
