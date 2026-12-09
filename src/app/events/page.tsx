import type { Metadata } from "next"
import { pageSeo } from "@/lib/seo"
import HeroArteSanar from "@/components/events/HeroArteSanar"
import CoroSection from "@/components/events/CoroSection"
import CoroMapa from "@/components/events/CoroMapa"

export const metadata: Metadata = pageSeo({
  title: "Events - IKMA",
  description: "IKMA events: conferences, teachings and community activities.",
  path: "/events",
})

/**
 * Eventos de IKMA.
 *
 * Arriba, lo que viene: **El arte de sanar / The Art of Healing**, la
 * conferencia online. Debajo sigue el **IV Congreso Internacional (2027)**, con
 * la sección de Coro —la sede— y el mapa para quien tenga que planear el viaje.
 *
 * El congreso ya no ocupa un hero propio: su póster abre la sección de Coro
 * (`PosterCongreso`, dentro de `CoroSection`), con el texto de la ciudad al lado.
 * `HeroCongreso` sigue en el repositorio por si hay que volver a él.
 */
export default function EventsPage() {
  return (
    <>
      <HeroArteSanar />
      <CoroSection />
      <CoroMapa />
    </>
  )
}
