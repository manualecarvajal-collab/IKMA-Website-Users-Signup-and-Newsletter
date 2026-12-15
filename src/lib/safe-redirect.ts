/**
 * Devuelve `next` solo si es una ruta interna segura; si no, el fallback.
 * Rechaza URLs absolutas, `//host`, `/\host` y caracteres de control.
 */
export function safeInternalPath(value: string | null | undefined, fallback: string): string {
  if (!value) return fallback
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return fallback
  if (/[\u0000-\u001f]/.test(value)) return fallback
  return value
}
