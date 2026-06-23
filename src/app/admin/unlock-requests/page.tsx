import { redirect } from "next/navigation"

export default function AdminUnlockRequestsPage() {
  redirect("/dashboard/chat-admin?tab=unlocks")
}
