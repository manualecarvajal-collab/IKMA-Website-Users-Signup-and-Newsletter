import type { Metadata } from "next"
import { getTranslations } from "next-intl/server"
import OurPurposeContent from "./OurPurposeContent"
import { pageSeo } from "@/lib/seo"

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Metadata.ourPurpose")
  return pageSeo({
    title: t("title"),
    description: t("description"),
    path: "/our-purpose",
  })
}

export default function OurPurposePage() {
  return <OurPurposeContent />
}
