export type AccesoVideo = string | null | undefined

/**
 * Reglas por video (migración 00062). `auto` conserva el comportamiento
 * histórico: suscriptor ve todo; estudiante aprobado ve lo gratis y los grupos
 * gratis; anónimo solo lo marcado gratis.
 */
export function puedeVerVideo(input: {
  acceso: AccesoVideo
  isSubscribed: boolean
  esFree: boolean
  videoGratis: boolean
  grupoGratis: boolean
}): boolean {
  const acceso = input.acceso ?? "auto"
  if (acceso === "publico") return true
  if (acceso === "miembros") return input.isSubscribed
  if (acceso === "miembros_estudiantes") return input.isSubscribed || input.esFree
  return input.isSubscribed || input.videoGratis || (input.esFree && input.grupoGratis)
}
