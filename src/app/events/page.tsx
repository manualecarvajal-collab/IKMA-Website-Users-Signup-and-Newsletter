import type { Metadata } from "next"
import { pageSeo } from "@/lib/seo"
import HeroArteSanar from "@/components/events/HeroArteSanar"
import HeroCongreso from "@/components/events/HeroCongreso"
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
 * Son dos anuncios distintos en la misma página: el primero es azul y ocupa el
 * ancho completo; el segundo arranca en blanco con el cartel compuesto, así que
 * el cambio de sección se lee solo.
 */
export default function EventsPage() {
  return (
    <>
      <HeroArteSanar />
      <HeroCongreso />
      <CoroSection />
      <CoroMapa />
    </>
  )
}
