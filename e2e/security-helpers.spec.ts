import { test, expect } from "@playwright/test"
import { safeInternalPath } from "../src/lib/safe-redirect"
import { puedeVerVideo } from "../src/lib/teachings-access"
import { crearTokenBaja, emailDeTokenBaja } from "../src/lib/unsubscribe"

process.env.SUPABASE_SERVICE_ROLE_KEY ||= "test-secret"

test.describe("redirects internos", () => {
  test("acepta rutas internas con query", () => {
    expect(safeInternalPath("/membresia?step=2&tipo=1", "/")).toBe("/membresia?step=2&tipo=1")
    expect(safeInternalPath("/", "/login")).toBe("/")
  })

  test("rechaza dominios externos y rutas ambiguas", () => {
    expect(safeInternalPath("https://evil.com", "/")).toBe("/")
    expect(safeInternalPath("//evil.com", "/")).toBe("/")
    expect(safeInternalPath("/\\evil.com", "/")).toBe("/")
    expect(safeInternalPath("@evil.com", "/")).toBe("/")
    expect(safeInternalPath("", "/login")).toBe("/login")
  })
})

test.describe("token de baja", () => {
  test("firma y verifica el correo", () => {
    const token = crearTokenBaja("Persona@Ejemplo.com")
    expect(emailDeTokenBaja(token)).toBe("persona@ejemplo.com")
  })

  test("rechaza tokens manipulados, caducados o vacíos", () => {
    const token = crearTokenBaja("persona@ejemplo.com")
    expect(emailDeTokenBaja(`${token}x`)).toBeNull()
    expect(emailDeTokenBaja(null)).toBeNull()
    const caducado = crearTokenBaja("persona@ejemplo.com", Date.now() - 400 * 24 * 60 * 60 * 1000)
    expect(emailDeTokenBaja(caducado)).toBeNull()
  })
})

test.describe("acceso a teachings por video", () => {
  const base = { isSubscribed: false, esFree: false, videoGratis: false, grupoGratis: false }

  test("auto conserva la regla histórica", () => {
    expect(puedeVerVideo({ ...base, acceso: "auto" })).toBe(false)
    expect(puedeVerVideo({ ...base, acceso: null, videoGratis: true })).toBe(true)
    expect(puedeVerVideo({ ...base, acceso: "auto", esFree: true, grupoGratis: true })).toBe(true)
    expect(puedeVerVideo({ ...base, acceso: "auto", isSubscribed: true })).toBe(true)
  })

  test("miembros, miembros_estudiantes y publico", () => {
    expect(puedeVerVideo({ ...base, acceso: "miembros" })).toBe(false)
    expect(puedeVerVideo({ ...base, acceso: "miembros", isSubscribed: true })).toBe(true)
    expect(puedeVerVideo({ ...base, acceso: "miembros_estudiantes", esFree: true })).toBe(true)
    expect(puedeVerVideo({ ...base, acceso: "miembros_estudiantes" })).toBe(false)
    expect(puedeVerVideo({ ...base, acceso: "publico" })).toBe(true)
  })
})
