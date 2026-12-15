import type { Metadata } from "next"
import { getTranslations } from "next-intl/server"
import ContactSection from "@/components/ContactSection"
import { pageSeo } from "@/lib/seo"

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Metadata.contact")
  return pageSeo({
    title: t("title"),
    description: t("description"),
    path: "/contact-us",
  })
}

export default function ContactUsPage() {
  return <ContactSection />
}
