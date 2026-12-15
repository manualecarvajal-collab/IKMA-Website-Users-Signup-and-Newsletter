"use client"

import { useState, useEffect, useRef } from "react"
import Link from "next/link"
import { useLocale, useTranslations } from "next-intl"
import Icon from "@/components/Icon"
import { getStripe } from "@/lib/stripe/client"
import { submitMembership } from "@/lib/supabase/membresia-actions"
import { pricingMatrix, professionSubgroups, paymentOptions } from "./data"

type FormData = {
  memberType: number
  region: string
  country: string
  language: string
  gender: string
  address: string
  city: string
  postalCode: string
  firstName: string
  lastName: string
  professionSubgroup: string
  otherProfession: string
  username: string
  email: string
  phone: string
  website: string
  gradYear: string
  residencyYear: string
  rulesConsent: boolean
  newsletterConsent: boolean
  consentStatutory: boolean
  consentDataProcessing: boolean
  licenseFile: File | null
}

const initialForm: FormData = {
  memberType: 1,
  region: "",
  country: "",
  language: "en",
  gender: "",
  address: "",
  city: "",
  postalCode: "",
  firstName: "",
  lastName: "",
  professionSubgroup: "",
  otherProfession: "",
  username: "",
  email: "",

  phone: "",
  website: "",
  gradYear: "",
  residencyYear: "",
  rulesConsent: false,
  newsletterConsent: true,
  consentStatutory: false,
  consentDataProcessing: false,
  licenseFile: null,
}

export default function MembershipForm({
  initialEmail = "",
  initialFirstName = "",
  initialLastName = "",
  initialMemberType,
  initialRegion,
  initialGradYear,
  isAuthenticated = true,
  initialStep = 1,
}: {
  initialEmail?: string
  initialFirstName?: string
  initialLastName?: string
  initialMemberType?: number
  initialRegion?: string
  initialGradYear?: string
  isAuthenticated?: boolean
  initialStep?: number
}) {
  const t = useTranslations("Membership")
  const locale = useLocale()
  const memberTypeInfo: Record<number, { label: string; desc: string }> = {
    1: { label: t("type1Label"), desc: t("type1Desc") },
    2: { label: t("type2Label"), desc: t("type2Desc") },
    3: { label: t("type3Label"), desc: t("type3Desc") },
    4: { label: t("type4Label"), desc: t("type4Desc") },
  }
  const paymentOptionLabels: Record<number, { label: string; desc: string }> = {
    1: { label: t("paymentAnnual"), desc: t("paymentAnnualDesc") },
    2: { label: t("payment2"), desc: t("payment2Desc") },
    3: { label: t("payment3"), desc: t("payment3Desc") },
  }
  const [step, setStep] = useState(initialStep)
  const [form, setForm] = useState<FormData>({
    ...initialForm,
    language: locale === "es" ? "es" : "en",
    memberType: initialMemberType ?? 1,
    region: initialRegion ?? "",
    gradYear: initialGradYear ?? "",
    email: initialEmail,
    firstName: initialFirstName,
    lastName: initialLastName,
  })
  const [paymentOption, setPaymentOption] = useState<number>(1)
  const [fileChosen, setFileChosen] = useState(false)
  const [formP2Error, setFormP2Error] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [checkoutStarted, setCheckoutStarted] = useState(false)
  const [countries, setCountries] = useState<string[] | null>(null)
  const checkoutMounted = useRef(false)
  const checkoutRef = useRef<{ destroy: () => void } | null>(null)
  const mountedOptionRef = useRef(0)
  const mountedPriceRef = useRef(0)
  const startingRef = useRef(false)

  useEffect(() => { window.scrollTo(0, 0) }, [step])

  // ponytail: countries list (~200 entries) only needed on step 2; load lazily
  useEffect(() => {
    if (step === 2 && !countries) {
      import("./data").then((m) => setCountries(m.countries))
    }
  }, [step, countries])

  const price = pricingMatrix[form.region]?.[form.memberType] ?? 0
  const installmentAmount = paymentOption > 1 && price > 0 ? Math.round((price / paymentOption) * 100) / 100 : price

  const currentYear = new Date().getFullYear()

  const gradYears = Array.from({ length: currentYear - 1960 + 1 }, (_, i) => currentYear - i)
  const residencyYears = Array.from({ length: 11 }, (_, i) => currentYear + i)

  const set = (field: keyof FormData, value: unknown) =>
    setForm((prev) => ({ ...prev, [field]: value }))

  // Step 1 gate: the graduation year (professionals/residents) and the rules
  // consent are mandatory before leaving step 1 — including for users who still
  // need to create an account (after signup they land directly on step 2).
  const validarPaso1 = (): boolean => {
    if ((form.memberType === 1 || form.memberType === 2) && !form.gradYear) {
      setFormP2Error(t("errGradYear"))
      return false
    }
    if (!form.rulesConsent) {
      setFormP2Error(t("errRules"))
      return false
    }
    return true
  }

  const goToStep = (target: number) => {
    // Block leaving step 1 before the required fields are filled — even when the
    // user still has to create their account (they land on step 2 afterwards).
    if (target === 2 && !validarPaso1()) return
    if (target > 1 && !isAuthenticated) {
      const params = new URLSearchParams({ tipo: String(form.memberType), region: form.region })
      if (form.gradYear) params.set("gradYear", form.gradYear)
      window.location.href = `/registro?${params.toString()}`
      return
    }
    if (target === 3) {
      // Graduation year is mandatory for professionals/residents no matter how
      // the user reached the form (direct links can skip step 1 entirely).
      if ((form.memberType === 1 || form.memberType === 2) && !form.gradYear) {
        setFormP2Error(t("errGradYear"))
        return
      }
      if (form.memberType === 1 && !form.licenseFile) {
        setFormP2Error(t("errLicense"))
        return
      }
      if (!form.username) {
        setFormP2Error(t("errUsername"))
        return
      }
      if (!form.firstName.trim() || !form.lastName.trim()) {
        setFormP2Error(t("errName"))
        return
      }
      if (form.professionSubgroup === "Other..." && !form.otherProfession.trim()) {
        setFormP2Error(t("errProfession"))
        return
      }
      if (form.memberType === 2 && !form.residencyYear) {
        setFormP2Error(t("errResidency"))
        return
      }
      if (!form.consentStatutory) {
        setFormP2Error(t("errConsentStatutory"))
        return
      }
    }
    setFormP2Error(null)
    if (target !== 3) setCheckoutStarted(false)
    setStep(target)
  }

  const submitFormData = async (metodoPago?: "card") => {
    if (form.consentStatutory) {
      set("consentStatutory", form.consentStatutory)
    }

    let archivoLicenciaUrl: string | null = null
    if (form.licenseFile) {
      const { signedUrl, path } = await fetch("/api/upload-license", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: form.licenseFile.name, type: form.licenseFile.type }),
      }).then((r) => r.json())

      if (!signedUrl) throw new Error(t("uploadUrlFailed"))

      const uploadRes = await fetch(signedUrl, {
        method: "PUT",
        body: form.licenseFile,
        headers: { "Content-Type": form.licenseFile.type },
      })
      if (!uploadRes.ok) throw new Error(t("uploadFailed"))

      archivoLicenciaUrl = path
    }

    const result = await submitMembership({
      tipoMiembro: form.memberType,
      region: form.region,
      pais: form.country,
      language: form.language,
      genero: form.gender || null,
      direccion: form.address || null,
      ciudad: form.city || null,
      codigoPostal: form.postalCode || null,
      subgrupoProfesional: form.professionSubgroup || null,
      otraProfesion: form.otherProfession || null,
      username: form.username || null,
      nombreCompleto: `${form.firstName} ${form.lastName}`.trim(),
      telefono: form.phone || null,
      sitioWeb: form.website || null,
      anioGrado: form.gradYear ? parseInt(form.gradYear) : null,
      anioResidencia: form.residencyYear ? parseInt(form.residencyYear) : null,
      archivoLicenciaUrl,
      consentStatutory: form.consentStatutory,
      metodoPago,
    })

    if (result?.error) {
      throw new Error(result.error)
    }

    // Application submitted — the DB "incompleta" record now drives the banner.
    document.cookie = "membresia_proceso=; path=/; max-age=0"
    return result
  }

  // Track the last step reached so the site-wide reminder banner can show the
  // abandoned steps. Cleared once the application is submitted (the DB record
  // takes over then); format: step|tipo|region
  useEffect(() => {
    document.cookie = `membresia_proceso=${step}|${form.memberType || ""}|${form.region || ""}; path=/; max-age=${60 * 60 * 24 * 30}`
  }, [step, form.memberType, form.region])

  const startCardCheckout = async (option: number, priceForSession: number) => {
    setSubmitting(true)
    setSubmitError(null)
    try {
      const result = await submitFormData("card")
      const { clientSecret, error } = await fetch("/api/stripe/membership-checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tipoMiembro: form.memberType,
          region: form.region,
          solicitudId: result.id,
          paymentOption: option,
        }),
      }).then((r) => r.json())

      if (!clientSecret) {
        // A member who already has a live subscription must manage it in /perfil
        // instead of opening a second one.
        throw new Error(error === "already_subscribed" ? t("alreadySubscribed") : error || t("checkoutFailed"))
      }

      checkoutRef.current?.destroy()
      const stripe = await getStripe()
      if (!stripe) throw new Error(t("stripeFailed"))
      const checkout = await stripe.createEmbeddedCheckoutPage({ clientSecret })
      checkoutRef.current = checkout
      checkout.mount("#membership-checkout")
      checkoutMounted.current = true
      mountedOptionRef.current = option
      mountedPriceRef.current = priceForSession
      setCheckoutStarted(true)
    } catch (e) {
      setSubmitError(e instanceof Error ? e.message : t("genericError"))
    } finally {
      setSubmitting(false)
    }
  }

  // Auto-mount the embedded Stripe checkout on entering step 3, like /donate/checkout.
  // Recreates the session if the payment option or price (region change) changed.
  useEffect(() => {
    if (step !== 3) {
      checkoutRef.current?.destroy()
      checkoutRef.current = null
      checkoutMounted.current = false
      return
    }
    if (price <= 0) return
    if (checkoutMounted.current && mountedOptionRef.current === paymentOption && mountedPriceRef.current === price) return
    if (startingRef.current) return

    startingRef.current = true
    ;(async () => {
      try {
        await startCardCheckout(paymentOption, price)
      } catch {
        // errors surfaced via submitError
      } finally {
        startingRef.current = false
      }
    })()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, paymentOption, price])

  const handlePay = async () => {
    if (price > 0) {
      await startCardCheckout(paymentOption, price)
      return
    }
    setSubmitting(true)
    setSubmitError(null)

    try {
      await submitFormData()
      setStep(4)
    } catch (e) {
      setSubmitError(e instanceof Error ? e.message : t("genericError"))
      setSubmitting(false)
    }
  }

  const handleFreeSubmit = async () => {
    // Student membership uses its own application form (manual review)
    window.location.href = "/membresia/estudiante"
  }

  const regionLabel = form.region === "A"
    ? t("regionAOpt")
    : form.region === "B"
    ? t("regionBOpt")
    : ""

  const professionLabel = memberTypeInfo[form.memberType]?.label ?? ""

  const renderStepper = () => (
    <div className="mb-8 bg-white p-5 rounded-2xl border border-outline-variant/30 shadow-sm">
      <div className="grid grid-cols-4 gap-2 text-center text-xs md:text-sm font-semibold">
        {[t("stepperMembership"), t("stepperRegistration"), t("stepperPayment"), t("stepperConfirmation")].map((label, i) => {
          const active = step >= i + 1
          return (
            <div
              key={label}
              className={`flex flex-col items-center gap-2 pb-3 border-b-2 ${
                active ? "text-primary border-primary" : "text-on-surface-variant/50 border-outline-variant/30"
              }`}
            >
              <span
                className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm ${
                  active ? "bg-primary-container text-surface" : "bg-surface-container-high text-on-surface-variant/50"
                }`}
              >
                {i + 1}
              </span>
              <span className="hidden sm:inline">{label}</span>
              <span className="sm:hidden text-[10px] leading-tight">{label}</span>
            </div>
          )
        })}
      </div>
    </div>
  )

  const renderStep1 = () => (
    <section className="bg-white rounded-3xl border border-outline-variant/30 shadow-md overflow-hidden">
      <div className="p-6 md:p-10 border-b border-outline-variant/30 bg-gradient-to-r from-primary-container/20 to-primary-container/20">
        <span className="bg-primary-container text-surface text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider">{t("step1Badge")}</span>
        <h2 className="text-2xl md:text-3xl font-extrabold text-on-surface mt-2">{t("step1Title")}</h2>
        <p className="text-on-surface-variant mt-2 text-sm md:text-base leading-relaxed whitespace-pre-line">
          {t("step1Desc")}
          <a
            href={t("step1LinkUrl")}
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-primary underline underline-offset-2 hover:text-primary/80"
          >
            {t("step1ClickHere")}
          </a>
          .
        </p>
      </div>

      <div className="p-6 md:p-10 space-y-8">
        <div>
          <h3 className="text-lg font-bold text-on-surface mb-4 flex items-center gap-2">
            <Icon name="star" size={20} className="text-primary" />
            {t("annualFees")}
          </h3>
          <p className="text-xs text-on-surface-variant mb-4">
            {t("feesDesc")}
          </p>

          <div className="grid md:grid-cols-2 gap-6">
            <div className="bg-surface-container-low p-5 rounded-2xl border border-outline-variant/30">
              <h4 className="font-bold text-on-surface text-sm uppercase tracking-wide flex items-center gap-2 text-secondary">
                <Icon name="location_on" size={16} /> {t("regionA")}
              </h4>
              <p className="text-xs text-on-surface-variant mt-1 mb-3">{t("regionADesc")}</p>
              <ul className="space-y-2 text-sm text-on-surface">
                <li className="flex justify-between border-b border-outline-variant/30 pb-1.5">
                  <span>{t("licHealthProf")}</span>
                  <span className="font-bold">$60 USD</span>
                </li>
                <li className="flex justify-between border-b border-outline-variant/30 pb-1.5">
                  <span>{t("resident")}</span>
                  <span className="font-bold">$50 USD</span>
                </li>
                <li className="flex justify-between border-b border-outline-variant/30 pb-1.5">
                  <span>{t("student")}</span>
                  <span className="font-bold text-amber-600 uppercase">{t("free")}</span>
                </li>
                <li className="flex justify-between">
                  <span>{t("nonMedical")}</span>
                  <span className="font-bold">$50 USD</span>
                </li>
              </ul>
            </div>

            <div className="bg-surface-container-low p-5 rounded-2xl border border-outline-variant/30">
              <h4 className="font-bold text-on-surface text-sm uppercase tracking-wide flex items-center gap-2 text-primary">
                <Icon name="public" size={16} /> {t("regionB")}
              </h4>
              <p className="text-xs text-on-surface-variant mt-1 mb-3">{t("regionBDesc")}</p>
              <ul className="space-y-2 text-sm text-on-surface">
                <li className="flex justify-between border-b border-outline-variant/30 pb-1.5">
                  <span>{t("licHealthProf")}</span>
                  <span className="font-bold">$150 USD</span>
                </li>
                <li className="flex justify-between border-b border-outline-variant/30 pb-1.5">
                  <span>{t("resident")}</span>
                  <span className="font-bold">$100 USD</span>
                </li>
                <li className="flex justify-between border-b border-outline-variant/30 pb-1.5">
                  <span>{t("student")}</span>
                  <span className="font-bold text-amber-600 uppercase">{t("free")}</span>
                </li>
                <li className="flex justify-between">
                  <span>{t("nonMedical")}</span>
                  <span className="font-bold">$100 USD</span>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <hr className="border-outline-variant/30" />

        <div>
          <h3 className="text-lg font-bold text-on-surface mb-4">{t("profProfile")}</h3>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
            {([3, 1, 2, 4] as const).map((type) => {
              const info = memberTypeInfo[type]
              const icons = { 1: "stethoscope", 2: "school", 3: "menu_book", 4: "work_history" } as const
              const active = form.memberType === type
              const isFree = type === 3
              return (
                <label
                  key={type}
                  className={`relative flex flex-col p-4 md:p-5 bg-white border-2 rounded-2xl cursor-pointer transition shadow-sm ${
                    isFree
                      ? active
                        ? "border-amber-400 bg-amber-50 shadow-md ring-2 ring-amber-200"
                        : "border-amber-300 bg-amber-50/50 hover:border-amber-400"
                      : active
                      ? "border-primary bg-primary-container/10"
                      : "border-outline-variant/30 hover:border-primary/50"
                  }`}
                >
                  {isFree && (
                    <span className="absolute -top-2.5 left-4 bg-amber-400 text-white text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">
                      {t("free")}
                    </span>
                  )}
                  <input
                    type="radio"
                    name="memberType"
                    value={type}
                    checked={active}
                    onChange={() => set("memberType", type)}
                    className="absolute right-4 top-4 text-primary h-4 w-4"
                  />
                  <div className="flex items-center gap-2 mb-2 mt-1">
                    <div className={`p-1.5 rounded-lg ${active ? "bg-primary-container text-surface-bright" : "bg-surface-container-high text-on-surface-variant"}`}>
                      <Icon name={icons[type]} size={18} />
                    </div>
                    <span className="font-bold text-on-surface text-xs md:text-sm leading-tight">{info.label}</span>
                  </div>
                  <span className="text-[11px] md:text-xs text-on-surface-variant leading-snug">{info.desc}</span>
                  {isFree && (
                    <span className="mt-2 text-[11px] md:text-xs font-bold text-amber-600">{t("noPaymentRequired")}</span>
                  )}
                </label>
              )
            })}
          </div>
        </div>

        {form.memberType !== 3 && form.memberType !== 4 && (
          <div className="bg-surface-container-low p-6 rounded-2xl border border-outline-variant/30">
            <label htmlFor="member-grad-year" className="block text-sm font-semibold text-on-surface mb-2">
              {form.memberType === 2 ? t("gradYearResident") : t("gradYear")}
            </label>
            <div className="relative max-w-xs">
              <select
                id="member-grad-year"
                value={form.gradYear}
                onChange={(e) => set("gradYear", e.target.value)}
                required
                className="w-full bg-white border border-outline-variant/50 rounded-xl px-4 py-2.5 text-sm outline-none appearance-none"
              >
                <option value="">{t("selectOption")}</option>
                {gradYears.map((yr) => (
                  <option key={yr} value={yr}>{yr}</option>
                ))}
              </select>
              <div className="absolute right-3 top-3 pointer-events-none text-on-surface-variant">
                <Icon name="expand_more" size={14} />
              </div>
            </div>
          </div>
        )}

        {form.memberType === 3 && (
          <div className="bg-amber-50 p-5 rounded-2xl border border-amber-200 flex gap-4">
            <input
              type="checkbox"
              id="newsletter-consent"
              checked={form.newsletterConsent}
              onChange={(e) => set("newsletterConsent", e.target.checked)}
              className="mt-1 h-5 w-5 text-amber-600 border-outline-variant/50 rounded cursor-pointer shrink-0"
            />
            <div className="text-xs md:text-sm text-on-surface-variant space-y-2">
              <label htmlFor="newsletter-consent" className="font-semibold text-on-surface cursor-pointer">
                {t("newsletterTitle")}
              </label>
              <p className="text-on-surface-variant/70 text-xs leading-relaxed">
                {t("newsletterConsent")}
              </p>
            </div>
          </div>
        )}

        <div className="bg-primary-container/20 p-5 rounded-2xl border border-primary-container flex gap-4">
          <input
            type="checkbox"
            id="rules-consent"
            checked={form.rulesConsent}
            onChange={(e) => set("rulesConsent", e.target.checked)}
            className="mt-1 h-5 w-5 text-primary border-outline-variant/50 rounded cursor-pointer shrink-0"
          />
          <div className="text-xs md:text-sm text-on-surface-variant space-y-2">
            <label htmlFor="rules-consent" className="font-semibold text-on-surface cursor-pointer">
              {t("acceptRules")}
            </label>
            <p className="text-on-surface-variant/70 text-xs leading-relaxed">
              {t("acceptRulesDesc")}
            </p>
            <a
              href="/terms-of-service"
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary underline hover:text-primary/80 text-xs"
            >
              {t("termsOfUseLink")}
            </a>
          </div>
        </div>

        {formP2Error && (
          <div className="p-4 bg-error-container text-error rounded-xl text-sm font-semibold">
            {formP2Error}
          </div>
        )}

        <p className="text-on-surface-variant/60 text-xs leading-relaxed">
          {t("step1Disclaimer")}
        </p>
        <div className="flex justify-end pt-4">
          {form.memberType === 3 ? (
            <button
              onClick={handleFreeSubmit}
              className="bg-primary text-on-primary font-label-bold px-8 py-3.5 rounded-xl shadow-lg transition flex items-center gap-2 group text-sm md:text-base"
            >
              {t("continueAsStudent")}{" "}
              <Icon name="arrow_forward" size={16} className="group-hover:translate-x-1 transition" />
            </button>
          ) : (
            <button
              onClick={() => goToStep(2)}
              className="bg-primary text-on-primary font-label-bold px-8 py-3.5 rounded-xl shadow-lg transition flex items-center gap-2 group text-sm md:text-base"
            >
              {t("continueToForm")}{" "}
              <Icon name="arrow_forward" size={16} className="group-hover:translate-x-1 transition" />
            </button>
          )}
        </div>
      </div>
    </section>
  )

  const renderStep2 = () => (
    <section>
      <form
        onSubmit={(e) => { e.preventDefault(); goToStep(3) }}
        className="bg-white rounded-3xl border border-outline-variant/30 shadow-md overflow-hidden"
      >
        <div className="p-6 md:p-10 border-b border-outline-variant/30 bg-gradient-to-r from-primary-container/20 to-primary-container/20">
          <span className="bg-primary-container text-surface text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider">{t("step2Badge")}</span>
          <h2 className="text-2xl md:text-3xl font-extrabold text-on-surface mt-2">{t("step2Title")}</h2>
          <p className="text-on-surface-variant mt-2 text-sm">{t("step2Desc")}</p>
        </div>

        <div className="p-6 md:p-10 space-y-8">
          <div className="grid md:grid-cols-2 gap-6">
            <div>
              <label htmlFor="member-region" className="block text-sm font-semibold text-on-surface mb-2">{t("regionLabel")}</label>
              <div className="relative">
                <select
                  id="member-region"
                  value={form.region}
                  onChange={(e) => { set("region", e.target.value); set("country", "") }}
                  required
                  className="w-full bg-white border border-outline-variant/50 rounded-xl px-4 py-2.5 text-sm outline-none appearance-none"
                >
                  <option value="" disabled>{t("selectRegion")}</option>
                  <option value="A">{t("regionAOpt")}</option>
                  <option value="B">{t("regionBOpt")}</option>
                </select>
                <div className="absolute right-3 top-3 pointer-events-none text-on-surface-variant">
                  <Icon name="expand_more" size={14} />
                </div>
              </div>
            </div>
            <div>
              <label htmlFor="member-country" className="block text-sm font-semibold text-on-surface mb-2">{t("countryLabel")}</label>
              <div className="relative">
                <select
                  id="member-country"
                  value={form.country}
                  onChange={(e) => set("country", e.target.value)}
                  required
                  className="w-full bg-white border border-outline-variant/50 rounded-xl px-4 py-2.5 text-sm outline-none appearance-none"
                >
                  <option value="" disabled>
                    {countries ? t("selectCountry") : t("loading")}
                  </option>
                  {(countries ?? []).map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
                <div className="absolute right-3 top-3 pointer-events-none text-on-surface-variant">
                  <Icon name="expand_more" size={14} />
                </div>
              </div>
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            <div>
              <label htmlFor="member-language" className="block text-sm font-semibold text-on-surface mb-2">{t("languageLabel")}</label>
              <div className="relative">
                <select
                  id="member-language"
                  value={form.language}
                  onChange={(e) => set("language", e.target.value)}
                  className="w-full bg-white border border-outline-variant/50 rounded-xl px-4 py-2.5 text-sm outline-none appearance-none"
                >
                  <option value="en">{t("english")}</option>
                  <option value="es">{t("spanish")}</option>
                </select>
                <div className="absolute right-3 top-3 pointer-events-none text-on-surface-variant">
                  <Icon name="expand_more" size={14} />
                </div>
              </div>
            </div>
            <div>
              <label htmlFor="member-gender" className="block text-sm font-semibold text-on-surface mb-2">{t("genderLabel")}</label>
              <div className="relative">
                <select
                  id="member-gender"
                  value={form.gender}
                  onChange={(e) => set("gender", e.target.value)}
                  required
                  className="w-full bg-white border border-outline-variant/50 rounded-xl px-4 py-2.5 text-sm outline-none appearance-none"
                >
                  <option value="" disabled>{t("selectOption")}</option>
                  <option value="M">{t("male")}</option>
                  <option value="F">{t("female")}</option>
                  <option value="O">{t("preferNot")}</option>
                </select>
                <div className="absolute right-3 top-3 pointer-events-none text-on-surface-variant">
                  <Icon name="expand_more" size={14} />
                </div>
              </div>
            </div>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            <div className="md:col-span-1">
              <label htmlFor="member-address" className="block text-sm font-semibold text-on-surface mb-2">{t("addressLabel")}</label>
              <input
                id="member-address"
                type="text"
                placeholder={t("placeholderAddress")}
                value={form.address}
                onChange={(e) => set("address", e.target.value)}
                required
                className="w-full bg-white border border-outline-variant/50 rounded-xl px-4 py-2.5 text-sm outline-none"
              />
            </div>
            <div>
              <label htmlFor="member-city" className="block text-sm font-semibold text-on-surface mb-2">{t("cityLabel")}</label>
              <input
                id="member-city"
                type="text"
                placeholder={t("placeholderCity")}
                value={form.city}
                onChange={(e) => set("city", e.target.value)}
                required
                className="w-full bg-white border border-outline-variant/50 rounded-xl px-4 py-2.5 text-sm outline-none"
              />
            </div>
            <div>
              <label htmlFor="member-postal" className="block text-sm font-semibold text-on-surface mb-2">{t("postalLabel")}</label>
              <input
                id="member-postal"
                type="text"
                placeholder={t("placeholderPostal")}
                value={form.postalCode}
                onChange={(e) => set("postalCode", e.target.value)}
                required
                className="w-full bg-white border border-outline-variant/50 rounded-xl px-4 py-2.5 text-sm outline-none"
              />
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            <div>
              <label htmlFor="member-first-name" className="block text-sm font-semibold text-on-surface mb-2">{t("firstNameLabel")} *</label>
              <input
                id="member-first-name"
                type="text"
                placeholder={t("placeholderFirstName")}
                value={form.firstName}
                onChange={(e) => set("firstName", e.target.value)}
                required
                minLength={2}
                className="w-full bg-white border border-outline-variant/50 rounded-xl px-4 py-2.5 text-sm outline-none notranslate"
              />
            </div>
            <div>
              <label htmlFor="member-last-name" className="block text-sm font-semibold text-on-surface mb-2">{t("lastNameLabel")} *</label>
              <input
                id="member-last-name"
                type="text"
                placeholder={t("placeholderLastName")}
                value={form.lastName}
                onChange={(e) => set("lastName", e.target.value)}
                required
                minLength={2}
                className="w-full bg-white border border-outline-variant/50 rounded-xl px-4 py-2.5 text-sm outline-none notranslate"
              />
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-6 bg-surface-container-low p-6 rounded-2xl border border-outline-variant/30">
            <div>
              <label htmlFor="member-prof-group" className="block text-sm font-semibold text-on-surface mb-2">{t("profGroupLabel")}</label>
              <input
                id="member-prof-group"
                type="text"
                value={professionLabel}
                readOnly
                className="w-full bg-surface-container-high border border-outline-variant/30 text-on-surface-variant rounded-xl px-4 py-2.5 text-sm outline-none cursor-not-allowed font-medium"
              />
            </div>
            <div>
              <label htmlFor="member-specialty" className="block text-sm font-semibold text-on-surface mb-2">{t("specialtyLabel")}</label>
              <input
                id="member-specialty"
                type="text"
                value={form.professionSubgroup}
                onChange={(e) => set("professionSubgroup", e.target.value)}
                required
                placeholder={professionSubgroups[form.memberType]?.[0] ? "e.g. " + professionSubgroups[form.memberType].filter(s => s !== "Other...").join(", ") : ""}
                className="w-full bg-white border border-outline-variant/50 rounded-xl px-4 py-2.5 text-sm outline-none"
              />
            </div>
            {form.professionSubgroup === "Other..." && (
              <div className="md:col-span-2">
                <label htmlFor="member-other-profession" className="block text-sm font-semibold text-on-surface mb-2">{t("otherProfLabel")}</label>
                <input
                  id="member-other-profession"
                  type="text"
                  placeholder={t("placeholderOtherProf")}
                  value={form.otherProfession}
                  onChange={(e) => set("otherProfession", e.target.value)}
                  required
                  className="w-full bg-white border border-outline-variant/50 rounded-xl px-4 py-2.5 text-sm outline-none"
                />
              </div>
            )}
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            <div className="md:col-span-1">
              <label htmlFor="member-username" className="block text-sm font-semibold text-on-surface mb-2">{t("usernameLabel")}</label>
              <input
                id="member-username"
                type="text"
                placeholder={t("placeholderUsername")}
                value={form.username}
                onChange={(e) => set("username", e.target.value)}
                required
                className="w-full bg-white border border-outline-variant/50 rounded-xl px-4 py-2.5 text-sm outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-on-surface mb-2">{t("emailLabel")}</label>
              <div className="w-full bg-surface-container-high border border-outline-variant/50 rounded-xl px-4 py-2.5 text-sm text-on-surface-variant cursor-not-allowed">
                {form.email}
              </div>
            </div>
            <div>
              <label htmlFor="member-phone" className="block text-sm font-semibold text-on-surface mb-2">{t("phoneLabel")}</label>
              <input
                id="member-phone"
                type="tel"
                placeholder={t("placeholderPhone")}
                value={form.phone}
                onChange={(e) => set("phone", e.target.value)}
                className="w-full bg-white border border-outline-variant/50 rounded-xl px-4 py-2.5 text-sm outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="member-website" className="block text-sm font-semibold text-on-surface mb-2">{t("websiteLabel")}</label>
            <input
              id="member-website"
              type="url"
              placeholder="https://linkedin.com/in/user"
              value={form.website}
              onChange={(e) => set("website", e.target.value)}
              className="w-full bg-white border border-outline-variant/50 rounded-xl px-4 py-2.5 text-sm outline-none"
            />
          </div>

          {form.memberType === 1 && (
            <div className="bg-secondary-container/20 p-6 rounded-2xl border border-secondary-container space-y-4">
              <div className="flex items-center gap-2 text-secondary font-bold">
                <Icon name="verified" size={20} />
                <h4>{t("verificationTitle")}</h4>
              </div>
              <p className="text-xs text-on-surface-variant leading-relaxed">
                {t("verificationDesc")}
              </p>
              {fileChosen && form.licenseFile ? (
                <div className="flex items-center justify-between gap-3 bg-white border border-secondary/40 rounded-xl px-4 py-3">
                  <div className="flex items-center gap-2 min-w-0">
                    <Icon name="description" size={20} className="text-secondary shrink-0" />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-on-surface truncate">{form.licenseFile.name}</p>
                      <p className="text-[11px] text-on-surface-variant">{(form.licenseFile.size / 1024).toFixed(0)} KB</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => { set("licenseFile", null); setFileChosen(false) }}
                    className="flex items-center gap-1 text-xs font-semibold text-error hover:text-primary px-2 py-1.5 rounded-lg hover:bg-error-container/40 transition"
                  >
                    <Icon name="delete" size={14} />
                    {t("uploadRemove")}
                  </button>
                </div>
              ) : (
                <div className="flex items-center justify-center w-full">
                  <label className="flex flex-col items-center justify-center w-full h-36 border-2 border-secondary-container border-dashed rounded-xl cursor-pointer bg-white hover:bg-surface-container-low transition">
                    <div className="flex flex-col items-center justify-center pt-5 pb-6">
                      <Icon name="cloud_upload" size={28} className="text-secondary mb-2" />
                      <p className="text-sm text-on-surface font-semibold">{t("uploadCredential")}</p>
                      <p className="text-xs text-on-surface-variant mt-1">{t("uploadHint")}</p>
                    </div>
                    <input
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png"
                      className="hidden"
                      onChange={(e) => {
                        if (e.target.files?.length) {
                          set("licenseFile", e.target.files[0])
                          setFileChosen(true)
                        }
                      }}
                    />
                  </label>
                </div>
              )}
              {fileChosen && form.licenseFile && (
                <label className="flex items-center justify-center gap-1.5 text-xs text-primary font-semibold cursor-pointer hover:text-primary/80 transition w-fit">
                  {t("uploadReplace")}
                  <input
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png"
                    className="hidden"
                    onChange={(e) => {
                      if (e.target.files?.length) {
                        set("licenseFile", e.target.files[0])
                        setFileChosen(true)
                      }
                    }}
                  />
                </label>
              )}
            </div>
          )}

          {(form.memberType === 1 || form.memberType === 2) && (
            <div className="bg-secondary-container/20 p-6 rounded-2xl border border-secondary-container">
              <label htmlFor="member-grad-year-2" className="block text-sm font-semibold text-on-surface mb-2">
                {form.memberType === 2 ? t("gradYearResident") : t("gradYear")}
              </label>
              <div className="relative max-w-xs">
                <select
                  id="member-grad-year-2"
                  value={form.gradYear}
                  onChange={(e) => set("gradYear", e.target.value)}
                  required
                  className="w-full bg-white border border-outline-variant/50 rounded-xl px-4 py-2.5 text-sm outline-none appearance-none"
                >
                  <option value="">{t("selectOption")}</option>
                  {gradYears.map((yr) => (
                    <option key={yr} value={yr}>{yr}</option>
                  ))}
                </select>
                <div className="absolute right-3 top-3 pointer-events-none text-on-surface-variant">
                  <Icon name="expand_more" size={14} />
                </div>
              </div>
            </div>
          )}

          {form.memberType === 2 && (
            <div className="bg-secondary-container/20 p-6 rounded-2xl border border-secondary-container">
              <label htmlFor="member-residency-year" className="block text-sm font-semibold text-on-surface mb-2">
                {t("residencyYear")}
              </label>
              <div className="relative max-w-xs">
                <select
                  id="member-residency-year"
                  value={form.residencyYear}
                  onChange={(e) => set("residencyYear", e.target.value)}
                  required
                  className="w-full bg-white border border-outline-variant/50 rounded-xl px-4 py-2.5 text-sm outline-none appearance-none"
                >
                  <option value="">{t("selectOption")}</option>
                  {residencyYears.map((yr) => (
                    <option key={yr} value={yr}>{yr}</option>
                  ))}
                </select>
                <div className="absolute right-3 top-3 pointer-events-none text-on-surface-variant">
                  <Icon name="expand_more" size={14} />
                </div>
              </div>
            </div>
          )}

          <div className="space-y-4">
            <div className="flex items-start gap-3">
              <input
                type="checkbox"
                id="consent-statutory"
                checked={form.consentStatutory}
                onChange={(e) => set("consentStatutory", e.target.checked)}
                required
                className="mt-1 h-4 w-4 text-primary border-outline-variant/50 rounded shrink-0"
              />
              <label htmlFor="consent-statutory" className="text-xs text-on-surface-variant cursor-pointer">
                {t("consentStatutory")}{" "}
                <span className="font-bold text-on-surface">
                  {t("consentStatutoryHint")}
                </span>
              </label>
            </div>
            <div className="flex items-start gap-3">
              <input
                type="checkbox"
                id="consent-data"
                checked={form.consentDataProcessing}
                onChange={(e) => set("consentDataProcessing", e.target.checked)}
                required
                className="mt-1 h-4 w-4 text-primary border-outline-variant/50 rounded shrink-0"
              />
              <label htmlFor="consent-data" className="text-xs text-on-surface-variant cursor-pointer">
                {t("consentData")} *
              </label>
            </div>
          </div>

          {formP2Error && (
            <div className="p-4 bg-error-container text-error rounded-xl text-sm font-semibold flex items-center gap-2">
              <Icon name="info" size={16} />
              <span>{formP2Error}</span>
            </div>
          )}

          <div className="flex flex-col sm:flex-row justify-between gap-4 pt-4">
            <button
              type="button"
              onClick={() => goToStep(1)}
              className="w-full sm:w-auto bg-surface-container-high text-on-surface font-label-bold px-8 py-3.5 rounded-xl transition flex items-center justify-center gap-2 text-sm md:text-base"
            >
              <Icon name="arrow_back" size={16} /> {t("backToMembership")}
            </button>
            <button
              type="submit"
              className="w-full sm:w-auto bg-primary text-on-primary font-label-bold px-8 py-3.5 rounded-xl shadow-lg transition flex items-center justify-center gap-2 text-sm md:text-base"
            >
              {t("nextStep")} <Icon name="arrow_forward" size={16} />
            </button>
          </div>
        </div>
      </form>
    </section>
  )

  const renderStep3 = () => (
    <section>
      <div className="bg-white rounded-3xl border border-outline-variant/30 shadow-md overflow-hidden">
        <div className="p-6 md:p-10 border-b border-outline-variant/30 bg-gradient-to-r from-primary-container/20 to-primary-container/20">
          <span className="bg-primary-container text-surface text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider">{t("step3Badge")}</span>
          <h2 className="text-2xl md:text-3xl font-extrabold text-on-surface mt-2">{t("step3Title")}</h2>
          <p className="text-on-surface-variant mt-2 text-sm">
            {t("step3Desc")}
          </p>
        </div>

        <div className="p-6 md:p-10 grid lg:grid-cols-12 gap-8">
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-surface-container-low p-6 rounded-2xl border border-outline-variant/30 space-y-4">
              <h3 className="text-sm font-extrabold text-on-surface uppercase tracking-wider">{t("summaryTitle")}</h3>
              <div className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-on-surface-variant">{t("applicant")}</span>
                  <span className="font-bold text-on-surface notranslate">{form.firstName} {form.lastName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-on-surface-variant">{t("taxRegion")}</span>
                  <span className="font-bold text-on-surface">{regionLabel}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-on-surface-variant">{t("category")}</span>
                  <span className="font-bold text-on-surface">{professionLabel}</span>
                </div>
                <hr className="border-outline-variant/30" />
                <div className="flex justify-between items-center text-lg">
                  <span className="font-bold text-on-surface">{t("annualTotal")}</span>
                  <span className="font-extrabold text-primary text-2xl">${price} USD</span>
                </div>
                {paymentOption > 1 && (
                  <div className="text-xs text-on-surface-variant bg-surface-container-high p-2 rounded-lg text-center">
                    {paymentOption === 2 ? t("payment2") : t("payment3")} · <strong>${installmentAmount} USD</strong> · {paymentOption === 2 ? t("payment2Desc") : t("payment3Desc")}
                  </div>
                )}
              </div>
            </div>
            {price > 0 && (
              <div className="space-y-2">
                <h4 className="text-xs font-bold text-on-surface uppercase tracking-wider">{t("paymentSchedule")}</h4>
                <div className="grid gap-2">
                  {paymentOptions.map((opt) => {
                    const amount = opt.value > 1 ? Math.round((price / opt.value) * 100) / 100 : price
                    const etiqueta = paymentOptionLabels[opt.value]
                    return (
                      <label
                        key={opt.value}
                        className={`flex items-center gap-3 p-3 rounded-xl border-2 cursor-pointer transition ${
                          paymentOption === opt.value
                            ? "border-primary bg-primary-container/20"
                            : "border-outline-variant/30 hover:border-primary/50"
                        }`}
                      >
                        <input
                          type="radio"
                          name="paymentOption"
                          value={opt.value}
                          checked={paymentOption === opt.value}
                          onChange={() => setPaymentOption(opt.value)}
                          className="text-primary h-4 w-4"
                        />
                        <div className="flex-1 text-sm">
                          <span className="font-bold text-on-surface">{etiqueta.label}</span>
                          <span className="text-on-surface-variant ml-1">
                            {opt.value === 1 ? `$${price} USD` : `$${amount} USD ${etiqueta.desc.toLowerCase()}`}
                          </span>
                        </div>
                      </label>
                    )
                  })}
                </div>
              </div>
            )}
          </div>

          <div className="lg:col-span-7 space-y-6">
            <h3 className="text-base font-bold text-on-surface">{t("paymentMethod")}</h3>

            <div>
              <div className="text-center space-y-3 flex flex-col items-center justify-center py-4">
                {price > 0 ? (
                  <>
                    <img src="/mastercard_logo.jpg" alt="Mastercard" className="h-8 w-auto object-contain" />
                    <h3 className="text-base md:text-lg font-bold text-on-surface leading-relaxed">
                      {t("payComplete")}
                    </h3>
                    <p className="text-xs text-on-surface-variant leading-relaxed">
                      {t("payCardNote")}
                    </p>
                  </>
                ) : (
                  <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-sm text-amber-800 leading-relaxed">
                    {t("payFeeError")}
                  </div>
                )}
                <div className="w-full" id="membership-checkout" />
              </div>
            </div>

            {submitError && (
              <div className="bg-error-container/20 text-error text-sm p-3 rounded-xl border border-error/30">
                {submitError}
              </div>
            )}

            <div className="flex flex-col sm:flex-row justify-between gap-4 pt-4 border-t border-outline-variant/30">
              <button
                type="button"
                onClick={() => goToStep(2)}
                disabled={submitting}
                className="w-full sm:w-auto bg-surface-container-high text-on-surface font-label-bold px-8 py-3.5 rounded-xl transition flex items-center justify-center gap-2 text-sm md:text-base disabled:opacity-50"
              >
                <Icon name="arrow_back" size={16} /> {t("backToDetails")}
              </button>
              {!checkoutStarted && price > 0 && (
                <button
                  type="button"
                  onClick={handlePay}
                  disabled={submitting}
                  className="w-full sm:w-auto bg-primary text-on-primary font-label-bold px-8 py-3.5 rounded-xl shadow-lg transition flex items-center justify-center gap-2 text-sm md:text-base disabled:opacity-50"
                >
                  {submitting ? (
                    <>{t("payProcessing")}</>
                  ) : (
                    <><Icon name="verified" size={16} /> {t("payLoad")}</>
                  )}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  )

  const renderStep4 = () => (
    <section>
      <div className="bg-white rounded-3xl border border-outline-variant/30 shadow-md p-8 md:p-12 text-center max-w-2xl mx-auto space-y-6">
        <div className="mx-auto w-20 h-20 bg-primary-container rounded-full flex items-center justify-center text-surface border border-primary/30 shadow-sm">
          <Icon name="verified" size={40} />
        </div>
        <div className="space-y-2">
          <span className="bg-primary-container text-surface text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider">
            {t("step4Badge")}
          </span>
          <h2 className="text-2xl md:text-3xl font-extrabold text-on-surface mt-2">
            {t("step4Title")}
          </h2>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            {t("step4Desc")}{" "}
            <span className="font-semibold text-on-surface">
              {t("orgName")}
            </span>
            .
          </p>
        </div>
        <div className="bg-surface-container-low p-6 rounded-2xl border border-outline-variant/30 text-left text-sm text-on-surface-variant space-y-3">
          <div className="flex items-start gap-3">
            <Icon name="verified" size={20} className="text-primary mt-0.5 shrink-0" />
            <p>{t("step4Received")}</p>
          </div>
          <div className="flex items-start gap-3">
            <Icon name="info" size={20} className="text-primary mt-0.5 shrink-0" />
            <p>
              {t("step4Approval")}{" "}
              <strong className="text-on-surface">{t("step4Hours")}</strong>.
            </p>
          </div>
          <div className="flex items-start gap-3">
            <Icon name="mail" size={20} className="text-primary mt-0.5 shrink-0" />
            <p>
              {t("step4Email")}
            </p>
          </div>
        </div>
        <div className="pt-4">
          <Link
            href="/"
            className="inline-flex bg-primary text-on-primary font-label-bold px-8 py-3.5 rounded-xl shadow-lg transition items-center gap-2 text-sm md:text-base"
          >
            <Icon name="home" size={16} /> {t("backHome")}
          </Link>
        </div>
      </div>
    </section>
  )

  return (
    <main className="flex-grow max-w-5xl w-full mx-auto px-margin-mobile md:px-margin-desktop py-8">
      {/* Encabezado de la página. Antes no existía ningún h1: los pasos del
          formulario usan h2 y cambian de texto según el paso, así que no sirven
          como encabezado del documento. */}
      <h1 className="font-headline-lg text-headline-lg text-primary mb-6">{t("pageTitle")}</h1>
      {renderStepper()}
      {step === 1 && renderStep1()}
      {step === 2 && renderStep2()}
      {step === 3 && renderStep3()}
      {step === 4 && renderStep4()}
    </main>
  )
}
