import type { Metadata } from "next"
import { pageSeo } from "@/lib/seo"
import HeroArteSanar from "@/components/events/HeroArteSanar"

export const metadata: Metadata = pageSeo({
  title: "Events - IKMA",
  description: "IKMA events: conferences, teachings and community activities.",
  path: "/events",
})

/**
 * Eventos de IKMA.
 *
 * Hoy la página anuncia **El arte de sanar / The Art of Healing**, la
 * conferencia online que viene. El cartel del IV Congreso (2027) se retiró con
 * su sección de Coro, que presentaba la sede: `CoroSection`, `CoroMapa` y sus
 * textos siguen en el repositorio por si el congreso vuelve.
 */
export default function EventsPage() {
  return <HeroArteSanar />
}
