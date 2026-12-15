import type { Metadata } from "next"
import { getTranslations } from "next-intl/server"
import { pageSeo } from "@/lib/seo"
import DonateForm from "./DonateForm"

/**
 * Página de servidor: antes era `"use client"` y por eso no podía exportar
 * metadata, de modo que heredaba el título y la descripción de la home y
 * competía con ella como contenido duplicado.
 */
export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Metadata.donate")
  return pageSeo({
    title: t("title"),
    description: t("description"),
    path: "/donate",
  })
}

export default async function DonatePage() {
  const t = await getTranslations("Donate")
  return (
    <section className="py-section-padding bg-surface">
      <div className="max-w-2xl mx-auto px-margin-mobile md:px-margin-desktop">
        <div className="text-center mb-8">
          <h1 className="font-headline-lg text-headline-md text-primary mb-2">
            {t("pageTitle")}
          </h1>
        </div>
        <DonateForm />
      </div>
    </section>
  )
}
