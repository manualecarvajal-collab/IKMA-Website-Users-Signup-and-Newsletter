import type { Metadata } from "next"
import { getTranslations } from "next-intl/server"
import WhoWeAreContent from "./WhoWeAreContent"
import { pageSeo } from "@/lib/seo"

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Metadata.whoWeAre")
  return pageSeo({
    title: t("title"),
    description: t("description"),
    path: "/who-we-are",
  })
}

export default function WhoWeArePage() {
  return <WhoWeAreContent />
}
