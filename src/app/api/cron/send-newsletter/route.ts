import { NextResponse } from "next/server"
import { createAdminClient } from "@/lib/supabase/server"
import { buildNewsletterHtml } from "@/lib/email-template"
import { filterByAudiences, type Audience } from "@/lib/newsletter-audiences"
import { getAllRecipientsForAdmin } from "@/lib/supabase/email-actions"
import { sendResendEmail } from "@/lib/resend"
import { urlBaja } from "@/lib/unsubscribe"

const esperar = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

async function enviarConReintento(input: Parameters<typeof sendResendEmail>[0]) {
  let resp = await sendResendEmail(input)
  if (!resp.ok && (resp.status === 429 || resp.status >= 500)) {
    const retryAfter = Number(resp.headers.get("retry-after") ?? "2") * 1000 || 3000
    await esperar(retryAfter)
    resp = await sendResendEmail(input)
  }
  return resp
}

export async function GET(req: Request) {
  const cronSecret = process.env.CRON_SECRET
  if (!cronSecret || req.headers.get("authorization") !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const admin = await createAdminClient()

  // Find newsletters due for sending
  const { data: due, error: fetchError } = await admin
    .from("newsletters")
    .select("*")
    .eq("status", "scheduled")
    .lte("scheduled_at", new Date().toISOString())
    .limit(5) // max 5 per cron run to avoid timeouts

  if (fetchError || !due?.length) {
    return NextResponse.json({ processed: 0 })
  }

  // Load email config once
  const { data: configRows } = await admin.from("app_config").select("key, value")
  const config: Record<string, string> = {}
  for (const row of configRows ?? []) config[row.key] = row.value

  if (!process.env.RESEND_API_KEY) {
    return NextResponse.json({ error: "Resend API key not configured" }, { status: 503 })
  }

  let processed = 0

  for (const newsletter of due) {
    try {
      // Atomically claim the row: only the run that flips it from 'scheduled' to
      // 'sending' is allowed to send. A plain update whose error we ignore would,
      // on failure, leave the row 'scheduled' and the next cron run would email
      // every recipient a second time. A losing race simply yields no row.
      const { data: claimed, error: claimError } = await admin
        .from("newsletters")
        .update({ status: "sending" })
        .eq("id", newsletter.id)
        .eq("status", "scheduled")
        .select("id")

      if (claimError) {
        console.error(`[cron-send-newsletter] could not claim ${newsletter.id}:`, claimError)
        continue
      }
      if (!claimed?.length) continue

      // Build recipient list (same logic as sendNewsletter)
      const allRecipients = await getAllRecipientsForAdmin(admin)

      const audiencias = (newsletter.audiencias as Audience[]) ?? ["registrados"]
      const recipients = filterByAudiences(allRecipients, audiencias)

      // Nobody matched: say so instead of recording a clean send to zero people.
      if (!recipients.length) {
        console.error(`[cron-send-newsletter] no recipients for ${newsletter.id} (audiencias: ${audiencias.join(",")})`)
        await admin.from("newsletters").update({ status: "failed" }).eq("id", newsletter.id)
        continue
      }

      let sent = 0
      const sentEmails: string[] = []
      const failedEmails: { email: string; status: number; body: string }[] = []

      for (let i = 0; i < recipients.length; i++) {
        const { email, nombre, language } = recipients[i]
        const resp = await enviarConReintento({
          to: email,
          subject: `Newsletter: ${newsletter.titulo}`,
          html: buildNewsletterHtml({
            nombre,
            titulo: newsletter.titulo,
            contenido_html: newsletter.contenido_html,
            imagen_url: newsletter.imagen_url,
            from_name: config.email_from_name || "IKMA",
            email,
            unsubscribe_url: urlBaja(email),
            lang: language === "es" ? "es" : "en",
          }),
          fromName: config.email_from_name,
          fromEmail: config.email_from_email,
        })
        if (resp.ok) {
          sent++
          sentEmails.push(email)
        } else {
          const body = await resp.text().catch(() => "")
          failedEmails.push({ email, status: resp.status, body })
          console.error(`[cron-send-newsletter] FAILED ${resp.status} → ${email}: ${body}`)
        }
        if (i < recipients.length - 1) await esperar(600)
      }

      // Update newsletter with results
      const { error: finalizeError } = await admin.from("newsletters").update({
        status: "sent",
        destinatarios: sent,
        destinatarios_emails: sentEmails,
        ...(failedEmails.length ? { failed_emails: failedEmails } : {}),
      }).eq("id", newsletter.id)

      // The emails are already out. Deliberately leave the row in 'sending'
      // rather than 'failed': a stuck 'sending' row is never picked up by this
      // cron, so nobody gets a duplicate, and the admin panel shows it as
      // unfinished instead of silently claiming success.
      if (finalizeError) {
        console.error(`[cron-send-newsletter] could not finalize ${newsletter.id} (${sent} emails already sent):`, finalizeError)
        processed++
        continue
      }

      await admin.from("actividad_admin").insert({
        tipo: "newsletter_enviado_cron",
        descripcion: `Newsletter "${newsletter.titulo}" sent to ${sent} of ${recipients.length} recipients (scheduled)`,
        ref_tabla: "newsletters",
        ref_id: newsletter.id,
      })

      processed++
    } catch (err) {
      console.error(`[cron-send-newsletter] error on ${newsletter.id}:`, err)
      // Mark as failed so it doesn't retry forever
      const { error: failError } = await admin.from("newsletters").update({ status: "failed" }).eq("id", newsletter.id)
      if (failError) console.error(`[cron-send-newsletter] could not mark ${newsletter.id} as failed:`, failError)
    }
  }

  return NextResponse.json({ processed })
}

export const dynamic = "force-dynamic"
