import { z } from "zod"

export const loginSchema = z.object({
  email: z.string().email("Email tidak valid"),
  password: z.string().min(6, "Password minimal 6 karakter"),
})

export const registerSchema = z.object({
  name: z.string().min(2, "Nama minimal 2 karakter").max(50),
  email: z.string().email("Email tidak valid"),
  password: z.string().min(8, "Password minimal 8 karakter"),
  confirmPassword: z.string(),
  referralCode: z.string().optional(),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Password tidak cocok",
  path: ["confirmPassword"],
})

export const topupSchema = z.object({
  amount: z.number().min(10000, "Minimal top up $10"),
  method: z.enum(["QRIS", "BANK_TRANSFER", "GOPAY", "OVO", "DANA", "SHOPEEPAY"]),
  accountName: z.string().optional(),
  accountNumber: z.string().optional(),
  bankName: z.string().optional(),
  proofUrl: z.string().optional(),
})

export const withdrawSchema = z.object({
  amount: z.number().min(1, "Minimal withdraw $0.001"),
  method: z.enum(["QRIS", "BANK_TRANSFER", "GOPAY", "OVO", "DANA", "SHOPEEPAY"]),
  recipientName: z.string().min(2, "Nama penerima wajib diisi"),
  accountNumber: z.string().min(5, "Nomor rekening wajib diisi"),
  bankName: z.string().optional(),
})

export const createTaskSchema = z.object({
  title: z.string().min(5, "Judul minimal 5 karakter").max(100),
  category: z.string().min(2, "Kategori wajib diisi"),
  targetUrl: z.string().url("URL tidak valid"),
  instructions: z.string().min(20, "Instruksi minimal 20 karakter"),
  totalSlots: z.number().min(1).max(10000),
  pricePerWorker: z.number().min(100, "Bayaran minimal $0.10"),
  deadline: z.string(),
  imageUrl: z.string().optional().or(z.literal("")),
})

export type LoginInput = z.infer<typeof loginSchema>
export type RegisterInput = z.infer<typeof registerSchema>
export type TopupInput = z.infer<typeof topupSchema>
export type WithdrawInput = z.infer<typeof withdrawSchema>
export type CreateTaskInput = z.infer<typeof createTaskSchema>

export const createListingSchema = z.object({
  title: z.string().min(5, "Judul minimal 5 karakter").max(100),
  description: z.string().min(10, "Deskripsi minimal 10 karakter"),
  price: z.number().min(1000, "Harga minimal $1"),
  category: z.enum(["AKUN_SOSMED", "JASA_DESAIN", "FILE_DIGITAL", "TEMPLATE", "LAINNYA"]),
  imageUrl: z.string().url("URL gambar tidak valid").optional().or(z.literal("")),
  stock: z.number().min(1, "Stok minimal 1").default(1),
})

export type CreateListingInput = z.infer<typeof createListingSchema>

export const createJobSchema = z.object({
  title: z.string().min(5, "Judul minimal 5 karakter").max(100),
  company: z.string().min(2, "Nama perusahaan wajib diisi"),
  logoUrl: z.string().url("URL logo tidak valid").optional().or(z.literal("")),
  location: z.string().min(2, "Lokasi wajib diisi"),
  type: z.enum(["FULL_TIME", "PART_TIME", "FREELANCE", "INTERN"]),
  salaryMin: z.number().min(0, "Minimal gaji harus positif").optional().nullable(),
  salaryMax: z.number().min(0, "Maksimal gaji harus positif").optional().nullable(),
  description: z.string().min(20, "Deskripsi minimal 20 karakter"),
  requirements: z.string().min(10, "Persyaratan minimal 10 karakter"),
  contactInfo: z.string().min(5, "Kontak pendaftaran wajib diisi"),
})

export type CreateJobInput = z.infer<typeof createJobSchema>


