import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import bcrypt from "bcryptjs"
import { writeFile, mkdir } from "fs/promises"
import path from "path"
import { z } from "zod"

const ALLOWED_AVATAR_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const ALLOWED_AVATAR_EXT: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
}
const MAX_AVATAR_SIZE = 2 * 1024 * 1024 // 2MB
const emailSchema = z.string().email()

export async function GET(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })

  try {
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: {
        id: true,
        name: true,
        email: true,
        avatar: true,
        balance: true,
        referralCode: true,
        vipUntil: true,
      }
    })

    if (!user) {
      return NextResponse.json({ message: 'Pengguna tidak ditemukan' }, { status: 404 })
    }

    const isVip = user.vipUntil ? new Date(user.vipUntil) > new Date() : false

    return NextResponse.json({
      ...user,
      isVip,
    })
  } catch (error) {
    console.error('Get profile error:', error)
    return NextResponse.json({ message: 'Terjadi kesalahan server' }, { status: 500 })
  }
}

export async function PATCH(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })

  try {
    const formData = await req.formData()
    const name = formData.get('name') as string | null
    const email = formData.get('email') as string | null
    const password = formData.get('password') as string | null
    const avatarFile = formData.get('avatarFile') as File | null

    if (!name || name.trim().length < 2) {
      return NextResponse.json({ message: 'Nama harus minimal 2 karakter' }, { status: 400 })
    }

    if (!email || !emailSchema.safeParse(email).success) {
      return NextResponse.json({ message: 'Email tidak valid' }, { status: 400 })
    }

    const emailNormalized = email.toLowerCase().trim()

    // Check if email already registered by another user
    const existing = await prisma.user.findUnique({ where: { email: emailNormalized } })
    if (existing && existing.id !== session.user.id) {
      return NextResponse.json({ message: 'Email sudah terdaftar oleh pengguna lain' }, { status: 400 })
    }

    const updateData: any = {
      name: name.trim(),
      email: emailNormalized,
    }

    // Handle profile picture upload from gallery
    if (avatarFile && avatarFile.size > 0) {
      try {
        // Validasi ukuran
        if (avatarFile.size > MAX_AVATAR_SIZE) {
          return NextResponse.json({ message: 'Foto profil maksimal 2MB' }, { status: 400 })
        }
        // Validasi MIME type
        if (!ALLOWED_AVATAR_TYPES.includes(avatarFile.type)) {
          return NextResponse.json({ message: 'Hanya JPG, PNG, WebP yang diizinkan untuk foto profil' }, { status: 400 })
        }
        const bytes = await avatarFile.arrayBuffer()
        const buffer = Buffer.from(bytes)
        const uploadsDir = path.join(process.cwd(), 'public', 'uploads', 'avatars')
        await mkdir(uploadsDir, { recursive: true })
        // Paksa ekstensi aman dari MIME type — jangan pakai nama file dari user
        const safeExt = ALLOWED_AVATAR_EXT[avatarFile.type] || '.jpg'
        const filename = `${Date.now()}-${session.user.id}${safeExt}`
        await writeFile(path.join(uploadsDir, filename), buffer)
        updateData.avatar = `/uploads/avatars/${filename}`
      } catch (err) {
        console.error("Avatar upload failed:", err)
        return NextResponse.json({ message: 'Gagal mengunggah foto profil' }, { status: 500 })
      }
    }

    if (password && password.trim().length > 0) {
      if (password.trim().length < 6) {
        return NextResponse.json({ message: 'Password baru minimal 6 karakter' }, { status: 400 })
      }
      updateData.password = await bcrypt.hash(password.trim(), 12)
    }

    const updatedUser = await prisma.user.update({
      where: { id: session.user.id },
      data: updateData,
    })

    return NextResponse.json({
      message: 'Profil berhasil diperbarui',
      user: {
        id: updatedUser.id,
        name: updatedUser.name,
        email: updatedUser.email,
        avatar: updatedUser.avatar,
      }
    })
  } catch (error) {
    console.error('Update profile error:', error)
    return NextResponse.json({ message: 'Terjadi kesalahan server' }, { status: 500 })
  }
}
