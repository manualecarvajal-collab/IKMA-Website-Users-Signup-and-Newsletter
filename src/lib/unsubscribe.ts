import { createHmac, timingSafeEqual } from "node:crypto"

const DIAS_VALIDEZ = 365

function secreto(): string {
  return (
    process.env.UNSUBSCRIBE_SECRET ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.CRON_SECRET ||
    ""
  )
}

function firmar(payload: string): string {
  return createHmac("sha256", secreto()).update(payload).digest("base64url")
}

function normalizar(email: string): string {
  return email.trim().toLowerCase()
}

export function crearTokenBaja(email: string, ahora = Date.now()): string {
  const payload = `${normalizar(email)}|${ahora + DIAS_VALIDEZ * 24 * 60 * 60 * 1000}`
  return `${Buffer.from(payload, "utf8").toString("base64url")}.${firmar(payload)}`
}

export function emailDeTokenBaja(token: string | null): string | null {
  if (!token) return null
  const secretoActual = secreto()
  if (!secretoActual) return null

  const [cuerpo, firmaRecibida] = token.split(".")
  if (!cuerpo || !firmaRecibida) return null

  let payload: string
  try {
    payload = Buffer.from(cuerpo, "base64url").toString("utf8")
  } catch {
    return null
  }

  const a = Buffer.from(firmaRecibida)
  const b = Buffer.from(firmar(payload))
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null

  const [email, hasta] = payload.split("|")
  if (!email || !hasta) return null
  if (Date.now() > Number(hasta)) return null
  return normalizar(email)
}

export function urlBaja(email: string): string {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"
  return `${siteUrl}/api/unsubscribe?token=${encodeURIComponent(crearTokenBaja(email))}`
}
