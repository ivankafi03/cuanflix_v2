import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

export async function POST(req: NextRequest) {
  try {
    const { email, message } = await req.json()
    if (!email) {
      return NextResponse.json({ success: false, error: "Email wajib diisi!" })
    }

    const emailNormalized = email.toLowerCase().trim()
    
    // Check if the user exists
    const user = await prisma.user.findUnique({
      where: { email: emailNormalized }
    })

    if (!user) {
      return NextResponse.json({ success: false, error: "Akun dengan email ini tidak ditemukan!" })
    }

    if (!user.lockedAt) {
      return NextResponse.json({ success: false, error: "Akun Anda tidak dalam status terkunci!" })
    }

    // Check if there is already a PENDING unlock request for this email
    const existing = await prisma.unlockRequest.findFirst({
      where: { email: emailNormalized, status: "PENDING" }
    })

    if (existing) {
      return NextResponse.json({ success: false, error: "Permohonan Anda sudah terkirim sebelumnya dan sedang ditinjau Admin." })
    }

    // Create the unlock request ticket
    const ticket = await prisma.unlockRequest.create({
      data: {
        email: emailNormalized,
        message: message || "Halo Admin, akun saya terkunci karena salah memasukkan kata sandi. Mohon bantu buka kunci akun saya."
      }
    })

    return NextResponse.json({ success: true, ticket })
  } catch (error) {
    console.error("Failed to submit unlock request:", error)
    return NextResponse.json({ success: false, error: "Terjadi kesalahan internal." })
  }
}
