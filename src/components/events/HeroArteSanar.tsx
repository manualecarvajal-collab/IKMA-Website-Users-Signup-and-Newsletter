import { getTranslations } from "next-intl/server"

/**
 * Hero de `/events`: el cartel de «El arte de sanar / The Art of Healing».
 *
 * Se compone con las piezas del cartel de IKMA, no es una imagen: el degradado
 * azul, los círculos, los signos «+» y el texto son del sitio, así que la
 * versión inglesa sale sola, y el aviso de «próximamente» se cambia sin tocar
 * ningún archivo gráfico.
 *
 * ESCRITORIO: escenario 16:9 de 800 px de alto, igual que el del congreso: el
 * ancho se topa en 1422 px (800 x 16/9) y por debajo de eso todo baja en
 * proporción. Las letras van en `cqw` (tanto por ciento del ancho del escenario)
 * para que la composición no se deforme a ningún ancho.
 *
 * LAS MANOS: el recorte del cartel (corazón en las manos) va centrado en la
 * mitad derecha del escenario. Sus bordes —arriba, abajo y a los lados— vienen
 * fundidos a transparente en el canal alfa del propio WebP, no con una máscara
 * CSS: la máscara no se pintaba en Chrome sobre este `<img>` y el borde recto
 * de la foto quedaba a la vista. Horneado en el archivo, se ve igual en
 * cualquier navegador.
 * `shortcut: el recorte se amplió a 1320 px con Lanczos desde los 660 px del
 * cartel (la generación de una versión nueva falló por credenciales). Se ve
 * aceptable a 1x, blando en pantallas 2x; si IKMA pasa el arte original,
 * reemplazar `sanar-manos.webp` y volver a poner width/height.
 *
 * MÓVIL: un escenario 16:9 a 393 px dejaría letra de 6 px, así que ahí no se
 * reproduce el cartel: se apila en columna, con los mismos colores y piezas.
 */
export default async function HeroArteSanar() {
  const t = await getTranslations("Events.sanar")

  return (
    <section className="relative overflow-hidden bg-white text-white">
      {/* Fondo: los cuatro stops del degradado de Figma, en el orden en que se
          pintan de izquierda a derecha. Su panel los lista al revés porque el
          degradado está dibujado de derecha a izquierda, así que el blanco del
          0 % cae aquí en el 100 %. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 hidden lg:block lg:bg-[linear-gradient(90deg,#022363_0%,#094cba_24%,#9accee_70%,#ffffff_100%)]"
      />

      {/* Malla de nodos, en multiply sobre el degradado. Va antes del texto y
          del corazón en el DOM, así que no los tiñe. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 hidden bg-[url('/images/events/sanar-malla.webp')] bg-cover bg-center opacity-60 mix-blend-multiply lg:block"
      />

      {/* ====================================================== escritorio */}
      <div className="relative mx-auto hidden h-[400px] w-full max-w-[1422px] [container-type:inline-size] lg:block">
        {/* Los aros grandes se probaron y no caben: el azul solo llega al 50 %
            del escenario y un aro de ese tamaño quedaba cortado en seco por el
            borde de la foto. Se quitaron; las formas quedan en los «+» de la
            esquina. */}

        <div className="absolute inset-y-0 left-[7%] flex w-[38%] flex-col justify-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/logo-white.png"
            alt="IKMA — International Kingdom Medical Association"
            width={640}
            height={271}
            className="w-[8cqw]"
          />

          <p className="mt-[1.6cqw] text-[1.05cqw] font-light uppercase leading-none tracking-[0.22em] text-white/85">
            {t("eyebrow")}
          </p>

          <h1 className="mt-[0.9cqw] text-[4.2cqw] font-extrabold uppercase leading-[0.96] tracking-[-0.02em]">
            <span className="block">{t("title1")}</span>
            <span className="block">{t("title2")}</span>
          </h1>

          <p className="mt-[1.8cqw] w-fit rounded-full bg-white px-[1.8cqw] py-[0.8cqw] text-[1cqw] font-semibold leading-none text-[#0b56c4]">
            {t("soon")}
          </p>
        </div>

        {/* Los «+» viven dentro del escenario; la foto va fuera, colgada de la
            sección (ver más abajo). */}
      </div>

      {/* El corazón en las manos. Esta versión conserva su fondo (la doctora
          desenfocada), así que el borde izquierdo viene fundido a transparente
          en el alfa del archivo: la foto se disuelve en la malla en lugar de
          cortarse. Sin drop-shadow: con fondo propio, la sombra dibujaría el
          rectángulo de la imagen. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/images/events/sanar-corazon-banner-v4.webp"
        alt=""
        width={1376}
        height={768}
        className="pointer-events-none absolute right-0 top-0 hidden h-[115%] w-auto max-w-none lg:block"
      />

      {/* ============================================ móvil y tablet (pila)
          El mismo degradado, girado a vertical. */}
      <div className="relative flex flex-col items-center bg-[linear-gradient(180deg,#022363_0%,#094cba_46%,#9accee_84%,#ffffff_100%)] px-margin-mobile pb-10 pt-12 text-center lg:hidden">
        <Plus className="absolute right-[6%] top-[5%] w-9 text-white/25" />
        <Plus className="absolute right-[18%] top-[2%] w-4 text-white/60" />

        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/logo-white.png"
          alt="IKMA — International Kingdom Medical Association"
          width={640}
          height={271}
          className="h-auto w-[clamp(120px,32vw,170px)]"
        />

        <p className="mt-7 text-[clamp(0.62rem,2.2vw,0.8rem)] font-light uppercase leading-none tracking-[0.2em] text-white/85">
          {t("eyebrow")}
        </p>

        <h1 className="mt-3 text-[clamp(2.5rem,11vw,4.25rem)] font-extrabold uppercase leading-[0.95] tracking-[-0.02em]">
          <span className="block">{t("title1")}</span>
          <span className="block">{t("title2")}</span>
        </h1>

        <p className="mt-7 w-fit rounded-full bg-white px-6 py-3 text-[clamp(0.85rem,3.4vw,1rem)] font-semibold leading-none text-[#0b56c4]">
          {t("soon")}
        </p>
      </div>

      {/* La misma imagen en móvil: va debajo del texto y su borde superior viene
          fundido a transparente en el alfa del archivo, así que se disuelve en
          el degradado que baja del bloque de texto en lugar de empezar en seco. */}
      <div className="relative w-full lg:hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/events/sanar-corazon-movil-v2.webp"
          alt=""
          width={900}
          height={785}
          className="w-full"
        />
      </div>
    </section>
  )
}

/** Signo «+» de las esquinas del cartel: dos barras con las puntas redondeadas. */
function Plus({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" className={className}>
      <rect x="41" y="0" width="18" height="100" rx="9" fill="currentColor" />
      <rect x="0" y="41" width="100" height="18" rx="9" fill="currentColor" />
    </svg>
  )
}
