import { notFound } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { ArticleForm } from "@/components/ArticleForm"
import { updateArticle } from "@/lib/supabase/admin-actions"
import { getTranslations } from "next-intl/server"
import { getArticleContent } from "@/lib/supabase/article-content"

export default async function EditarArticuloPage({ params }: { params: Promise<{ id: string }> }) {
  const t = await getTranslations("Admin")
  const { id } = await params
  const supabase = await createClient()
  const { data: article } = await supabase.from("articulos").select("*").eq("id", id).single()
  if (!article) notFound()
  const contenido = await getArticleContent(
    article.id,
    article.contenido_html as string | null,
    article.contenido_html_es as string | null
  )
  const articleConContenido = { ...article, ...contenido }

  const updateWithId = updateArticle.bind(null, id)

  return (
    <div className="p-4 sm:p-6 md:p-8">
      <h1 className="font-headline-lg text-headline-lg text-primary mb-8">{t("articles")} — {t("edit")}</h1>
      <ArticleForm action={updateWithId} article={articleConContenido} />
    </div>
  )
}
