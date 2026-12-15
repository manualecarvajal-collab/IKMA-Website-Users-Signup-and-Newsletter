"use client"

import { useState } from "react"
import Link from "next/link"
import { useTranslations } from "next-intl"

interface ArticleContentProps {
  contenidoHtml: string | null
  resumen: string | null
  isAuthenticated: boolean
}

export default function ArticleContent({ contenidoHtml, resumen, isAuthenticated }: ArticleContentProps) {
  const t = useTranslations("ArticleContent")
  const [showFull, setShowFull] = useState(false)

  const content = contenidoHtml || `<p>${resumen || ""}</p>`
  const paragraphEnd = content.indexOf("</p>")
  const firstParagraphEnd = paragraphEnd === -1 ? content.length : paragraphEnd + 4
  const firstParagraph = content.slice(0, firstParagraphEnd)
  const restContent = content.slice(firstParagraphEnd)

  if (showFull || isAuthenticated) {
    return (
      <div
        className="prose prose-lg max-w-none whitespace-pre-wrap"
        dangerouslySetInnerHTML={{ __html: content }}
      />
    )
  }

  return (
    <div className="relative">
      <div
        className="prose prose-lg max-w-none whitespace-pre-wrap"
        dangerouslySetInnerHTML={{ __html: firstParagraph }}
      />
      <div className="relative mt-4">
        {restContent && (
          <>
            <div className="absolute inset-0 bg-gradient-to-b from-transparent via-surface/60 to-surface z-10 pointer-events-none" />
            <div className="blur-sm select-none opacity-50 max-h-40 overflow-hidden">
              <div
                className="prose prose-lg max-w-none whitespace-pre-wrap"
                dangerouslySetInnerHTML={{ __html: restContent }}
              />
            </div>
          </>
        )}
        <div className={`relative z-20 flex flex-col items-center gap-4 pb-12 ${restContent ? "-mt-8 pt-8" : "pt-4"}`}>
          <p className="font-body-md text-body-md text-on-surface-variant text-center max-w-sm">
            {t("registerToRead")}
          </p>
          <Link
            href="/membresia"
            className="bg-primary text-on-primary font-label-bold text-label-bold px-6 py-3 rounded-lg hover:bg-primary/90 transition-all inline-block"
          >
            {t("signUpFree")}
          </Link>
        </div>
      </div>
    </div>
  )
}
