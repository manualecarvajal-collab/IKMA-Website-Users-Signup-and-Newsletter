"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { useTranslations } from "next-intl"

const LETTERS = ["E", "T", "H", "I", "C", "S"]
const KEYS = ["excellence", "transparency", "honor", "innovation", "compassion", "stewardship"]
const AUTOPLAY_SECONDS = 6.5

export default function EthicsPrinciples() {
  const t = useTranslations("OurPurpose.ethics")
  const [current, setCurrent] = useState(0)
  const [autoplay, setAutoplay] = useState(true)
  const [paused, setPaused] = useState(false)
  const [ready, setReady] = useState(false)
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([])
  const rowRef = useRef<HTMLDivElement>(null)
  const indicatorRef = useRef<HTMLSpanElement>(null)

  const placeIndicator = useCallback(() => {
    const tab = tabRefs.current[current]
    const indicator = indicatorRef.current
    if (!tab || !indicator) return
    indicator.style.left = `${tab.offsetLeft}px`
    indicator.style.width = `${tab.offsetWidth}px`
  }, [current])

  useEffect(() => {
    placeIndicator()
  }, [placeIndicator])

  useEffect(() => {
    const id = requestAnimationFrame(() => setReady(true))
    return () => cancelAnimationFrame(id)
  }, [])

  useEffect(() => {
    if (!rowRef.current) return
    const observer = new ResizeObserver(placeIndicator)
    observer.observe(rowRef.current)
    if (document.fonts?.ready) document.fonts.ready.then(placeIndicator)
    return () => observer.disconnect()
  }, [placeIndicator])

  function select(index: number, user: boolean) {
    setCurrent((index + LETTERS.length) % LETTERS.length)
    if (user) setAutoplay(false)
  }

  function onKeyDown(e: React.KeyboardEvent) {
    const step: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }
    let next: number | null = null
    if (e.key in step) next = (current + step[e.key] + LETTERS.length) % LETTERS.length
    else if (e.key === "Home") next = 0
    else if (e.key === "End") next = LETTERS.length - 1
    if (next === null) return
    e.preventDefault()
    select(next, true)
    tabRefs.current[next]?.focus()
  }

  const word = t(`${KEYS[current]}.word`)
  const desc = t(`${KEYS[current]}.desc`)

  return (
    <div
      className="mx-auto mt-14 max-w-[760px]"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) setPaused(false)
      }}
    >
      <style>{`
        @keyframes ethicsGrow { from { transform: scaleX(0); } to { transform: scaleX(1); } }
        @keyframes ethicsPanelIn { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: none; } }
        .ethics-indicator { transition: left .4s cubic-bezier(.2,.8,.2,1), width .4s cubic-bezier(.2,.8,.2,1); }
        @media (prefers-reduced-motion: reduce) {
          .ethics-indicator { transition: none; }
          .ethics-panel, .ethics-autoplay { animation: none !important; }
        }
      `}</style>

      <div
        ref={rowRef}
        role="tablist"
        aria-label={t("label")}
        onKeyDown={onKeyDown}
        className="relative mb-5 flex justify-center gap-[clamp(16px,4.5vw,52px)] pb-3"
      >
        {LETTERS.map((letter, i) => {
          const active = i === current
          return (
            <button
              key={letter}
              ref={(el) => { tabRefs.current[i] = el }}
              id={`ethics-tab-${i}`}
              type="button"
              role="tab"
              aria-selected={active}
              aria-controls="ethics-panel"
              aria-label={t(`${KEYS[i]}.word`)}
              tabIndex={active ? 0 : -1}
              onClick={() => select(i, true)}
              className="flex cursor-pointer flex-col items-center border-0 bg-transparent px-0.5 text-[clamp(46px,8vw,92px)] leading-none font-extrabold text-primary transition-colors hover:text-[#1e5c86] focus-visible:rounded-sm focus-visible:outline-3 focus-visible:outline-offset-[6px] focus-visible:outline-[#1e5c86]"
            >
              <span aria-hidden="true">{letter}</span>
            </button>
          )
        })}
        <span
          ref={indicatorRef}
          aria-hidden="true"
          style={{ transition: ready ? undefined : "none" }}
          className="ethics-indicator pointer-events-none absolute bottom-0 left-0 h-[clamp(4px,0.6vw,6px)] w-0 rounded-[3px] bg-primary"
        />
      </div>

      <div className="relative mx-auto grid min-h-[190px] max-w-[600px] place-items-center overflow-hidden rounded-[22px] bg-white px-10 pt-[34px] pb-8 shadow-[0_4px_20px_rgba(26,77,109,0.08)] max-sm:min-h-[176px] max-sm:rounded-[18px] max-sm:px-[18px] max-sm:pt-[26px] max-sm:pb-6">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 right-[26px] -translate-y-1/2 text-[clamp(150px,22vw,210px)] leading-[.9] font-extrabold text-[#d3dde3] select-none max-sm:right-0.5 max-sm:text-[140px]"
        >
          {LETTERS[current]}
        </span>

        <article
          key={current}
          id="ethics-panel"
          role="tabpanel"
          aria-labelledby={`ethics-tab-${current}`}
          style={{ animation: "ethicsPanelIn .4s ease both" }}
          className="ethics-panel relative z-[1] max-w-[420px] text-center"
        >
          <h3 className="mb-2.5 text-[clamp(22px,2.4vw,30px)] leading-[1.2] font-bold text-primary">{word}</h3>
          <p className="mx-auto max-w-[420px] text-[clamp(14.5px,1.4vw,16px)] leading-[1.55] text-[#1e5c86] max-sm:max-w-[270px]">
            {desc}
          </p>
        </article>

        <div aria-hidden="true" className="absolute inset-x-0 bottom-0 z-[2] h-[5px] bg-primary/10">
          <span
            key={current}
            onAnimationEnd={(e) => {
              if (e.animationName === "ethicsGrow" && autoplay) select(current + 1, false)
            }}
            style={autoplay ? { animation: `ethicsGrow ${AUTOPLAY_SECONDS}s linear forwards`, animationPlayState: paused ? "paused" : "running" } : undefined}
            className={`block h-full w-full origin-left bg-primary ${autoplay ? "ethics-autoplay" : ""}`}
          />
        </div>
      </div>
    </div>
  )
}
