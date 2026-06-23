import nodemailer from "nodemailer"

export async function sendEmail({ to, subject, text, html }: { to: string; subject: string; text?: string; html: string }) {
  const host = process.env.SMTP_HOST
  const port = process.env.SMTP_PORT
  const secure = process.env.SMTP_SECURE === "true"
  const user = process.env.SMTP_USER
  const pass = process.env.SMTP_PASS // Simpan plaintext di .env (sudah di-gitignore)

  if (!host || !user || !pass) {
    console.log("SMTP credentials not configured. Skipping real email dispatch.")
    return false
  }

  try {
    const transporter = nodemailer.createTransport({
      host,
      port: parseInt(port || "465"),
      secure,
      auth: { user, pass }
    })

    await transporter.sendMail({
      from: `"${process.env.NEXT_PUBLIC_APP_NAME || 'CuanFlix'}" <${user}>`,
      to,
      subject,
      text,
      html
    })
    return true
  } catch (error) {
    console.error("Failed to send email:", error)
    return false
  }
}
