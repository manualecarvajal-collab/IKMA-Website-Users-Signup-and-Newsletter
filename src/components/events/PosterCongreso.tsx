/**
 * Póster del IV Congreso Internacional (2027).
 *
 * Es solo la imagen, sin tarjeta: el marco lo pone la columna que lo aloja en
 * `CoroSection`, para que esa columna pueda estirarse a la altura del texto.
 * Va dentro del bloque de Coro, en la columna izquierda, para que el congreso no ocupe un hero entero y la página
 * no arranque con dos pantallas completas seguidas.
 *
 * TODO EL TEXTO VA EN LA IMAGEN, de ahí que no use `getTranslations`: el póster
 * dice «SAVE THE DATE! / Coro, Venezuela / October 2027» en inglés también en la
 * versión española. Si hay que traducirlo, hay que componerlo como el viejo
 * `HeroCongreso`.
 */
export default function PosterCongreso() {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/images/events/congreso-2027-poster.webp"
      alt="4th International Congress 2027 — Coro, Venezuela, October 2027"
      width={1000}
      height={1250}
      loading="lazy"
      className="h-auto w-full"
    />
  )
}
