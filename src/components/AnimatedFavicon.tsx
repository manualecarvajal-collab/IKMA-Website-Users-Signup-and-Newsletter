"use client"

import { useEffect } from "react"

const LETTERS = ["i", "k", "m", "a"] as const
const PER_LETTER = 1050
const IN_T = 160
const OUT_T = 140
const CYCLE = PER_LETTER * LETTERS.length
const TICK_MS = 50

function easeOutCubic(t: number): number {
  return 1 - (1 - t) ** 3
}

export default function AnimatedFavicon() {
  useEffect(() => {
    const link = document.querySelector<HTMLLinkElement>('link[rel~="icon"]')
    if (!link) return

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    if (reducedMotion) {
      link.type = "image/png"
      link.href = "/favicon-frames/k.png"
      return
    }

    const images = LETTERS.map((name) => {
      const img = new Image()
      img.src = `/favicon-frames/letter-${name}.png`
      return img
    })

    const canvas = document.createElement("canvas")
    canvas.width = 64
    canvas.height = 64
    const ctx = canvas.getContext("2d")
    if (!ctx) return

    let start = performance.now()
    let lastKey = ""
    let timer = 0

    const draw = () => {
      const elapsed = (performance.now() - start) % CYCLE
      const idx = Math.floor(elapsed / PER_LETTER)
      const local = elapsed - idx * PER_LETTER

      let op = 1
      let scale = 1
      if (idx === 0) {
        if (local > PER_LETTER - OUT_T) {
          const p = (local - (PER_LETTER - OUT_T)) / OUT_T
          op = 1 - easeOutCubic(p)
          scale = 1 - 0.04 * easeOutCubic(p)
        }
      } else if (local < IN_T) {
        const p = local / IN_T
        op = easeOutCubic(p)
        scale = 0.9 + 0.1 * easeOutCubic(p)
      } else if (local > PER_LETTER - OUT_T) {
        const p = (local - (PER_LETTER - OUT_T)) / OUT_T
        op = 1 - easeOutCubic(p)
        scale = 1 - 0.04 * easeOutCubic(p)
      }

      const img = images[idx]
      if (op > 0.001 && (!img.complete || img.naturalWidth === 0)) {
        lastKey = ""
        return
      }

      const key = `${idx}:${op.toFixed(3)}:${scale.toFixed(3)}`
      if (key === lastKey) return
      lastKey = key

      ctx.clearRect(0, 0, 64, 64)
      ctx.fillStyle = "#ffffff"
      ctx.beginPath()
      ctx.arc(32, 32, 31.5, 0, Math.PI * 2)
      ctx.fill()

      if (op > 0.001) {
        ctx.save()
        ctx.globalAlpha = op
        ctx.translate(32, 32)
        ctx.scale(scale, scale)
        ctx.drawImage(img, -32, -32, 64, 64)
        ctx.restore()
      }

      link.type = "image/png"
      link.href = canvas.toDataURL("image/png")
    }

    const tick = () => {
      if (!document.hidden) draw()
    }
    const onVisibility = () => {
      if (!document.hidden) {
        start = performance.now()
        lastKey = ""
      }
    }

    draw()
    timer = window.setInterval(tick, TICK_MS)
    document.addEventListener("visibilitychange", onVisibility)

    return () => {
      window.clearInterval(timer)
      document.removeEventListener("visibilitychange", onVisibility)
    }
  }, [])

  return null
}
