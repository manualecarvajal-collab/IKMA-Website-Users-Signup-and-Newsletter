import { NextResponse } from "next/server"
import { createAdminClient } from "@/lib/supabase/server"

export async function POST(request: Request) {
  const body = await request.json().catch(() => null)
  const path = body?.path
  if (!path || typeof path !== "string" || path.length > 512 || !path.startsWith("/")) {
    return NextResponse.json({ error: "path required" }, { status: 400 })
  }
  if (path.startsWith("/admin") || path.startsWith("/api")) return NextResponse.json({ ok: true })
  const admin = await createAdminClient()
  await admin.from("visitas").insert({ path })
  return NextResponse.json({ ok: true })
}
