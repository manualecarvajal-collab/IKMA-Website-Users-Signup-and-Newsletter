"use client"
import { useEffect, useSyncExternalStore } from "react"
import { usePathname } from "next/navigation"

function subscribe(callback: () => void) {
  window.addEventListener("ikma-consent", callback)
  window.addEventListener("storage", callback)
  return () => {
    window.removeEventListener("ikma-consent", callback)
    window.removeEventListener("storage", callback)
  }
}

function getSnapshot(): boolean {
  try {
    const parsed = JSON.parse(localStorage.getItem("cookie-consent") || "null")
    return parsed?.version === "v2" && parsed?.status === "accepted"
  } catch {
    return false
  }
}

const getServerSnapshot = () => false

export default function VisitorTracker() {
  const pathname = usePathname()
  const accepted = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
  useEffect(() => {
    if (!accepted) return
    fetch("/api/track", { method: "POST", body: JSON.stringify({ path: pathname }), headers: { "Content-Type": "application/json" } }).catch(() => {})
  }, [pathname, accepted])
  return null
}
