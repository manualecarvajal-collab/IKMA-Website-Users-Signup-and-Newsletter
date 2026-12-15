"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { useTranslations } from "next-intl"
import { approveMembership, rejectMembership } from "@/lib/supabase/admin-actions"
import Icon from "@/components/Icon"

const stateStyles: Record<string, string> = {
  pendiente: "bg-amber-100 text-amber-800",
  aprobada: "bg-green-100 text-green-800",
  rechazada: "bg-red-100 text-red-800",
  pagada: "bg-blue-100 text-blue-800",
}

export default function MemberStatusSelect({
  solicitudId,
  estado,
}: {
  solicitudId: string
  estado: string
}) {
  const router = useRouter()
  const t = useTranslations("Admin")
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const label = (e: string) => t(`memberStatuses.${e}`) || e

  // Once decided, the status can only toggle between the two options
  const options: { estado: string; label: string }[] =
    estado === "aprobada"
      ? [{ estado: "rechazada", label: label("rechazada") }]
      : estado === "rechazada"
        ? [{ estado: "aprobada", label: label("aprobada") }]
        : [
            { estado: "aprobada", label: label("aprobada") },
            { estado: "rechazada", label: label("rechazada") },
          ]

  const apply = async (target: string) => {
    setBusy(true)
    setOpen(false)
    setError(null)
    try {
      const result = target === "aprobada" ? await approveMembership(solicitudId) : await rejectMembership(solicitudId)
      if (result?.error) setError(result.error)
    } catch {
      setError("Could not update the application. Please try again.")
    } finally {
      setBusy(false)
      router.refresh()
    }
  }

  return (
    <div className="relative inline-block">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        disabled={busy}
        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold border border-transparent hover:border-black/10 transition ${
          stateStyles[estado] || "bg-surface-container-high text-on-surface-variant"
        }`}
      >
        {busy ? "..." : label(estado)}
        <Icon name={open ? "expand_less" : "expand_more"} size={14} />
      </button>

      {error && (
        <p className="absolute left-0 top-full mt-1 z-10 w-56 rounded-md bg-error-container px-2 py-1 text-[11px] text-error shadow">
          {error}
        </p>
      )}
      {open && (
        <div className="absolute right-0 top-full mt-1 z-20 w-36 bg-white rounded-lg border border-outline-variant/30 shadow-lg overflow-hidden">
          {options.map((opt) => (
            <button
              key={opt.estado}
              type="button"
              onClick={() => apply(opt.estado)}
              className="w-full text-left px-3 py-2 text-xs font-semibold hover:bg-surface-container-low transition"
            >
              {opt.label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}