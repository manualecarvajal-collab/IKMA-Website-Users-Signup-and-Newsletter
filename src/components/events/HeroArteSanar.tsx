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

      {/* ====================================================== escritorio */}
      <div className="relative mx-auto hidden aspect-[16/9] w-full max-w-[1422px] [container-type:inline-size] lg:block">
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
            className="w-[10.5cqw]"
          />

          <p className="mt-[3.4cqw] text-[1.3cqw] font-light uppercase leading-none tracking-[0.22em] text-white/85">
            {t("eyebrow")}
          </p>

          <h1 className="mt-[1.4cqw] text-[5.2cqw] font-extrabold uppercase leading-[0.96] tracking-[-0.02em]">
            <span className="block">{t("title1")}</span>
            <span className="block">{t("title2")}</span>
          </h1>

          <p className="mt-[3.2cqw] w-fit rounded-full bg-white px-[2.2cqw] py-[0.95cqw] text-[1.2cqw] font-semibold leading-none text-[#0b56c4]">
            {t("soon")}
          </p>
        </div>

        {/* Los «+» viven dentro del escenario; la foto va fuera, colgada de la
            sección (ver más abajo). */}
      </div>

      {/* La doctora: PNG sin fondo, espejado en el archivo para que el corazón
          mire al texto. Ocupa de arriba a abajo la franja derecha y se sale por
          el borde: el corte del torso cae fuera del escenario. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/images/events/sanar-doctora-v4.webp"
        alt=""
        width={1600}
        height={1138}
        className="pointer-events-none absolute inset-y-0 left-1/2 right-0 hidden w-auto object-cover object-left lg:block"
      />

      {/* Los «+» de la esquina, por encima de la foto y en azul: caen sobre el
          blanco, así que en blanco no se verían. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10 mx-auto hidden max-w-[1422px] [container-type:inline-size] lg:block"
      >
        <Plus className="absolute right-[3.2%] top-[4.6%] w-[5.6%] text-[#0b56c4]/35" />
        <Plus className="absolute right-[10.6%] top-[3.2%] w-[2.8%] text-[#0b56c4]/50" />
        <Plus className="absolute right-[2.4%] top-[13.4%] w-[2.2%] text-[#0b56c4]/60" />
      </div>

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

      {/* La doctora en móvil: recorte propio del mismo PNG, cerrado al corazón
          y las manos (el que se ve en escritorio es otro archivo y otro
          encuadre). */}
      <div className="relative w-full lg:hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/events/sanar-corazon-movil.webp"
          alt=""
          width={800}
          height={999}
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
