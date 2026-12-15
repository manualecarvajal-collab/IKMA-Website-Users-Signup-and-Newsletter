"use client"

import NewsletterForm from "@/components/NewsletterForm"
import type { Audience, Recipient } from "@/lib/newsletter-audiences"

export default function EditNewsletterForm({
  id,
  titulo,
  contenido_html,
  imagen_url,
  audiencias,
  scheduled_at,
  subscribers,
}: {
  id: string
  titulo: string
  contenido_html: string
  imagen_url: string
  audiencias: Audience[]
  scheduled_at: string | null
  subscribers: Recipient[]
}) {
  return (
    <NewsletterForm
      id={id}
      recipients={subscribers}
      heading="Edit & Re-send"
      headingDescription="Modify and send this newsletter again to your subscribers."
      initialTitulo={titulo}
      initialContenido={contenido_html}
      initialImagen={imagen_url}
      initialAudiencias={audiencias}
      initialScheduledAt={scheduled_at}
    />
  )
}
