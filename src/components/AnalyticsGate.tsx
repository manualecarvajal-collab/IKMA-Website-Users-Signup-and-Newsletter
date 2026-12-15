"use client"

import { useSyncExternalStore } from "react"
import { Analytics } from "@vercel/analytics/next"
import { SpeedInsights } from "@vercel/speed-insights/next"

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

function getServerSnapshot(): boolean {
  return false
}

export default function AnalyticsGate() {
  const accepted = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
  if (!accepted) return null
  return (
    <>
      <SpeedInsights />
      <Analytics />
    </>
  )
}
