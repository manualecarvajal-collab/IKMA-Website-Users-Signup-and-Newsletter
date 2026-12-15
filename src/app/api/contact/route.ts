import { NextResponse } from "next/server"
import { createAdminClient } from "@/lib/supabase/server"
import { sendResendEmail } from "@/lib/resend"

function escapeHtml(s: unknown): string {
  return String(s ?? "").replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!)
  )
}

export async function POST(req: Request) {
  try {
    const body = await req.json()
    const { firstName, lastName, email, inquiryType, message } = body

    if (!firstName || !email || !message) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    // Validate email
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email))) {
      return NextResponse.json({ error: "Invalid email address" }, { status: 400 })
    }

    if (String(firstName).length > 100 || String(lastName ?? "").length > 100) {
      return NextResponse.json({ error: "Name is too long" }, { status: 400 })
    }
    // Limit message length
    if (String(message).length > 5000) {
      return NextResponse.json({ error: "Message too long (max 5000 characters)" }, { status: 400 })
    }

    // Escape all user input to prevent HTML injection
    const safeFirstName = escapeHtml(firstName).replace(/[\r\n]/g, " ")
    const safeLastName = escapeHtml(lastName).replace(/[\r\n]/g, " ")
    const safeEmail = escapeHtml(email).replace(/[\r\n]/g, "")
    const safeInquiryType = escapeHtml(inquiryType).replace(/[\r\n]/g, " ").slice(0, 100)
    const safeMessage = escapeHtml(message).replace(/\n/g, "<br>")

    const admin = await createAdminClient()
    const { data: configRows } = await admin.from("app_config").select("*")

    const config: Record<string, string> = {}
    if (configRows) {
      for (const row of configRows) {
        config[row.key] = row.value
      }
    }

    const fromName = config.email_from_name || "IKMA"
    const fromEmail = config.email_from_email || "onboarding@resend.dev"

    const res = await sendResendEmail({
      to: "ikma@emmint.com",
      subject: `Website Contact: ${safeInquiryType} from ${safeFirstName} ${safeLastName}`,
      html: `
        <h2>New Contact Form Submission</h2>
        <table style="border-collapse:collapse;width:100%">
          <tr><td style="padding:8px;font-weight:700">Name</td><td style="padding:8px">${safeFirstName} ${safeLastName}</td></tr>
          <tr><td style="padding:8px;font-weight:700">Email</td><td style="padding:8px">${safeEmail}</td></tr>
          <tr><td style="padding:8px;font-weight:700">Inquiry Type</td><td style="padding:8px">${safeInquiryType}</td></tr>
          <tr><td style="padding:8px;font-weight:700">Message</td><td style="padding:8px">${safeMessage}</td></tr>
        </table>
      `,
      fromName: fromName,
      fromEmail: fromEmail,
    })

    if (!res.ok) {
      const err = await res.text()
      console.error("Resend error:", err)
      return NextResponse.json({ error: "Failed to send email" }, { status: 500 })
    }

    return NextResponse.json({ success: true })
  } catch (e) {
    console.error("Contact form error:", e)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
