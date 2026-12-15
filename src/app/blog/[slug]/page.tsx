import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { esMembresiaGratisUsuario } from "@/lib/supabase/free-membership"
import { getArticleContent } from "@/lib/supabase/article-content"
import { getTranslations, getLocale } from "next-intl/server"
import ArticleContent from "@/components/ArticleContent"
import DownloadPopup from "@/components/DownloadPopup"
import Icon from "@/components/Icon"
import ShareButtons from "@/components/ShareButtons"
import JsonLd from "@/components/JsonLd"
import { formatDate } from "@/lib/date"
import { pageSeo } from "@/lib/seo"
import { articleSchema, breadcrumbSchema, jsonLdGraph } from "@/lib/structured-data"

export const dynamic = "force-dynamic"

const BASE = "https://lh3.googleusercontent.com/aida-public/"

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const article = await getArticle(slug)
  const t = await getTranslations("BlogDetail")
  const locale = await getLocale()

  // Un slug inexistente renderiza el not-found: no debe competir en el índice.
  if (!article) {
    return { title: "IKMA Blog", robots: { index: false, follow: true } }
  }

  const coverUrl = article.imagen_url
    ? article.imagen_url.startsWith("http") ? article.imagen_url : BASE + article.imagen_url
    : undefined
  const titulo = (locale === "es" ? (article.titulo_es || article.titulo) : article.titulo) as string
  const descripcion = ((locale === "es" ? (article.resumen_es || article.resumen) : article.resumen) ?? t("continueReading")) as string

  return pageSeo({
    title: `${titulo} - IKMA Blog`,
    description: descripcion,
    path: `/blog/${slug}`,
    image: coverUrl,
    type: "article",
  })
}

async function getArticle(slug: string) {
  const supabase = await createClient()
  const { data } = await supabase
    .from("articulos")
    .select("*")
    .eq("slug", slug)
    .eq("publicado", true)
    .single()
  return data
}

async function getRelatedArticles(currentSlug: string) {
  const supabase = await createClient()
  const { data } = await supabase
    .from("articulos")
    .select("*")
    .eq("publicado", true)
    .neq("slug", currentSlug)
    .order("fecha_publicacion", { ascending: false })
    .limit(6)
  return data ?? []
}

// Get localized field: prefer locale-specific, fall back to English
function l10n<T extends Record<string, unknown>>(article: T, fieldEn: string, fieldEs: string, locale: string): unknown {
  if (locale === "es") {
    return article[fieldEs] || article[fieldEn]
  }
  return article[fieldEn]
}

export default async function ArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const t = await getTranslations("BlogDetail")
  const locale = await getLocale()
  const article = await getArticle(slug)
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const { data: perfil } = user ? await supabase.from("perfiles").select("suscripcion_activa").eq("id", user.id).single() : { data: null }

  if (!article) notFound()

  const contenidoPrivado = await getArticleContent(
    article.id as string,
    article.contenido_html as string | null,
    article.contenido_html_es as string | null
  )
  const articulo = { ...article, ...contenidoPrivado }

  // Localized fields
  const articleTitle = l10n(articulo, "titulo", "titulo_es", locale) as string
  const articleSummary = l10n(articulo, "resumen", "resumen_es", locale) as string | null
  const articleContent = l10n(articulo, "contenido_html", "contenido_html_es", locale) as string | null

  const relatedArticles = await getRelatedArticles(slug)

  const { data: magazines } = await supabase
    .from("revistas")
    .select("id, titulo, descripcion, archivo_url, imagen_portada")
    .eq("publicado", true)
    .order("fecha_publicacion", { ascending: false })
    .limit(3)

  const latestMagazineId = magazines?.[0]?.id

  const authorAvatar = article.autor_avatar_url ||
    `https://api.dicebear.com/9.x/initials/svg?seed=${encodeURIComponent((article.autor_nombre as string) || "IKMA")}&backgroundColor=074469&textColor=ffffff`

  // Server-side paywall — subscribers get full access, free users get last 4 articles
  const isSubscribed = !!perfil?.suscripcion_activa

  let puedeVerCompleto = isSubscribed
  if (!isSubscribed) {
    const { data: latestArticles } = await supabase
      .from("articulos")
      .select("slug")
      .eq("publicado", true)
      .order("fecha_publicacion", { ascending: false })
      .limit(4)
    const latestSlugs = (latestArticles ?? []).map((a) => a.slug)
    puedeVerCompleto = latestSlugs.includes(slug)
  }

  const finPrimerParrafo = articleContent ? articleContent.indexOf("</p>") : -1
  const primerParrafo = articleContent
    ? finPrimerParrafo === -1
      ? articleContent
      : articleContent.slice(0, finPrimerParrafo + 4)
    : null
  const contenidoAEnviar = puedeVerCompleto ? articleContent : primerParrafo

  return (
    <article className="py-section-padding">
      <JsonLd
        data={jsonLdGraph(
          articleSchema({
            slug,
            title: articleTitle,
            description: articleSummary,
            imageUrl: article.imagen_url
              ? article.imagen_url.startsWith("http")
                ? article.imagen_url
                : BASE + article.imagen_url
              : null,
            datePublished: article.fecha_publicacion || article.created_at || null,
            dateModified: article.updated_at || article.fecha_publicacion || article.created_at || null,
            authorName: article.autor_nombre || null,
            locale,
            // Refleja el muro de pago real que aplica el servidor más arriba.
            isPaywalled: !puedeVerCompleto,
          }),
          breadcrumbSchema([
            { name: locale === "es" ? "Inicio" : "Home", path: "/" },
            { name: "Blog", path: "/blog" },
            { name: articleTitle, path: null },
          ]),
        )}
      />
      <div className="max-w-container-max mx-auto px-margin-mobile md:px-margin-desktop">
        <div className="grid grid-cols-1 md:grid-cols-[3fr_7fr] gap-gutter">
          {/* Left Column — Sidebar */}
          <div className="md:pr-6 order-2 md:order-1">
            <div className="sticky top-28 space-y-6">
              {/* Ad Space */}
              <Link href="/membresia" className="block w-full h-64 rounded-xl overflow-hidden bg-surface-container-high/30">
                <img src={locale === "es" ? "/ads/ad_3_español.png" : "/ads/ad_3_ingles.png"} alt="" loading="lazy" className="w-full h-full object-cover" />
              </Link>

              {magazines && magazines.length > 0 && (
                <div className="bg-surface-container-low rounded-xl p-5 shadow-sm border border-outline-variant/20">
                  <div className="flex items-center gap-2 mb-4">
                    <Icon name="menu_book" size={20} className="text-primary" />
                    <h3 className="font-headline-md text-headline-md text-primary text-sm">{t("latestMagazines")}</h3>
                  </div>
                  <div className="space-y-3 mb-4">
                    {magazines.map((m) => (
                      <div
                        key={m.id}
                        className="flex gap-3 bg-white rounded-lg overflow-hidden hover:shadow-md transition-shadow group p-2 cursor-default"
                      >
                        {m.imagen_portada ? (
                          <div className="w-16 h-20 shrink-0 rounded overflow-hidden bg-surface-variant">
                            <img src={m.imagen_portada} alt={m.titulo} loading="lazy" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                          </div>
                        ) : (
                          <div className="w-16 h-20 shrink-0 rounded bg-surface-container-high flex items-center justify-center">
                            <Icon name="description" size={24} className="text-on-surface-variant/30" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <h4 className="font-label-bold text-label-sm text-on-surface truncate notranslate">{m.titulo}</h4>
                          {m.descripcion && (
                            <p className="font-body-md text-body-md text-on-surface-variant text-xs mt-0.5 line-clamp-2">{m.descripcion}</p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                  <DownloadPopup
                    isAuthenticated={!!user}
                    isSubscribed={!!perfil?.suscripcion_activa}
                    isFreeMember={user ? await esMembresiaGratisUsuario(supabase, user.id) : false}
                    revistaId={latestMagazineId}
                  />
                </div>
              )}
            </div>
          </div>

          {/* Right Column — Article Content */}
          <div className="order-1 md:order-2">
            {article.imagen_url && (
              <div className="w-full aspect-video rounded-xl overflow-hidden bg-surface-variant mb-6">
                <img src={article.imagen_url} alt="" loading="lazy" className="w-full h-full object-cover" />
              </div>
            )}

            <div className="flex items-center gap-4 mb-6">
              <div className="w-10 h-10 rounded-full overflow-hidden bg-primary flex-shrink-0">
                <img src={authorAvatar} alt="" loading="lazy" className="w-full h-full object-cover" />
              </div>
              <div>
                <p className="font-label-bold text-label-bold text-on-surface notranslate">
                  {article.autor_nombre || t("editorial")}
                </p>
                <p className="font-body-md text-body-md text-on-surface-variant">
                  {formatDate(article.fecha_publicacion || article.created_at, locale)}
                </p>
              </div>
            </div>

            <h1 className="font-headline-xl text-[clamp(1.625rem,3.25vw,2.6rem)] text-primary mb-6">
              {articleTitle}
            </h1>

            <ShareButtons
              url={new URL(`/blog/${slug}`, process.env.NEXT_PUBLIC_SITE_URL ?? "https://ikmaglobal.com").toString()}
              title={articleTitle}
              className="mb-6"
            />

            <ArticleContent
              contenidoHtml={contenidoAEnviar}
              resumen={articleSummary}
              isAuthenticated={puedeVerCompleto}
            />
          </div>
        </div>

        {/* Recommended Articles */}
        {relatedArticles.length > 0 && (
          <section className="mt-16 md:mt-24">
            <h4 className="font-headline-md text-headline-md text-primary mb-2">{t("recommendedArticles")}</h4>
            <p className="font-body-md text-body-md text-on-surface-variant mb-8">{t("continueReading")}</p>
            <div className="overflow-x-auto scroll-smooth snap-x snap-mandatory pb-4 -mx-px">
              <div className="flex gap-gutter min-w-min">
                {relatedArticles.map((a) => {
                  const relTitle = l10n(a, "titulo", "titulo_es", locale) as string
                  const relSummary = l10n(a, "resumen", "resumen_es", locale) as string | null
                  return (
                    <Link
                      key={a.id}
                      href={`/blog/${a.slug}`}
                      className="flex flex-col group cursor-pointer bg-white rounded-lg overflow-hidden shadow-sm hover:shadow-[0_12px_24px_rgba(7,68,105,0.06)] hover:-translate-y-0.5 transition-all duration-300 snap-start w-[280px] sm:w-[300px] flex-shrink-0"
                    >
                      <div className="w-full aspect-[16/10] overflow-hidden bg-surface-container-high">
                        <img src={a.imagen_url} alt="" loading="lazy" className="w-full h-full object-cover" />
                      </div>
                      <div className="p-4">
                        <h3 className="font-bold text-on-surface mt-2 group-hover:text-primary transition-colors text-sm leading-tight">
                          {relTitle}
                        </h3>
                        <p className="font-body-md text-body-md text-on-surface-variant line-clamp-1 mt-1 text-sm">{relSummary}</p>
                      </div>
                    </Link>
                  )})
                }
              </div>
            </div>
          </section>
        )}
      </div>
    </article>
  )
}
