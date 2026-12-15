import { createAdminClient } from "@/lib/supabase/server"

// El HTML del artículo vive en una tabla privada (como el embed de videos):
// `articulos` sigue siendo legible con la clave pública para metadatos, pero
// el cuerpo completo solo se entrega desde el servidor tras comprobar acceso.

type AdminClient = Awaited<ReturnType<typeof createAdminClient>>

function esTablaAusente(error: { code?: string } | null): boolean {
  return error?.code === "PGRST205" || error?.code === "42P01"
}

export type ContenidoArticulo = {
  contenido_html: string | null
  contenido_html_es: string | null
}

export async function getArticleContent(
  articleId: string,
  heredadoEn: string | null | undefined,
  heredadoEs: string | null | undefined
): Promise<ContenidoArticulo> {
  const admin = await createAdminClient()
  const { data, error } = await admin
    .from("articulos_contenido")
    .select("contenido_html, contenido_html_es")
    .eq("articulo_id", articleId)
    .maybeSingle()

  if (error) {
    if (!esTablaAusente(error)) {
      console.error("[article-content] no se pudo leer el contenido:", error.message)
    }
    return { contenido_html: heredadoEn ?? null, contenido_html_es: heredadoEs ?? null }
  }
  if (!data) {
    return { contenido_html: heredadoEn ?? null, contenido_html_es: heredadoEs ?? null }
  }
  return {
    contenido_html: data.contenido_html ?? heredadoEn ?? null,
    contenido_html_es: data.contenido_html_es ?? heredadoEs ?? null,
  }
}

export async function guardarArticleContent(
  admin: AdminClient,
  articleId: string,
  cambios: { contenido_html?: string | null; contenido_html_es?: string | null }
): Promise<void> {
  const definidos = Object.fromEntries(
    Object.entries(cambios).filter(([, value]) => value !== undefined)
  )
  if (Object.keys(definidos).length === 0) return

  const { error } = await admin
    .from("articulos_contenido")
    .upsert(
      { articulo_id: articleId, ...definidos, updated_at: new Date().toISOString() },
      { onConflict: "articulo_id" }
    )

  if (!error) return

  if (esTablaAusente(error)) {
    // Despliegue antes de migrar: conservar el comportamiento anterior.
    const { error: legacyError } = await admin.from("articulos").update(definidos).eq("id", articleId)
    if (legacyError) console.error("[article-content] fallback contenido:", legacyError.message)
    return
  }
  console.error("[article-content] no se pudo guardar el contenido:", error.message)
}
