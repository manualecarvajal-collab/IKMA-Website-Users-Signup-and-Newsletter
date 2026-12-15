"use client"

import { useState, useActionState } from "react"
import { ImageUpload } from "./ImageUpload"
import { slugify } from "@/lib/slugify"

interface Video {
  id?: string
  titulo: string
  slug: string
  descripcion: string | null
  embed_url: string | null
  imagen_preview: string | null
  publicado: boolean
  gratis: boolean
  grupo_id: string
  acceso?: string | null
}

export function VideoForm({
  action,
  video,
  grupoId,
}: {
  action: (formData: FormData) => Promise<{ error: string } | undefined>
  video?: Video | null
  grupoId: string
}) {
  const [state, formAction, pending] = useActionState(
    async (_: unknown, formData: FormData) => {
      return action(formData)
    },
    undefined
  )

  const [title, setTitle] = useState(video?.titulo ?? "")

  return (
    <form action={formAction} className="max-w-3xl space-y-6">
      {state?.error && (
        <div className="bg-error-container text-on-error-container font-body-md text-body-md px-4 py-3 rounded-lg">{state.error}</div>
      )}

      <input type="hidden" name="grupo_id" value={grupoId} />

      <div>
        <label htmlFor="video-title" className="block font-label-bold text-label-sm text-on-surface-variant mb-1.5">Title *</label>
        <input id="video-title" name="titulo" value={title} onChange={(e) => setTitle(e.target.value)} required
          className="w-full bg-surface-container-low border border-outline-variant/50 rounded-lg px-4 py-3 font-body-md text-body-md text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/30" />
        <input type="hidden" name="slug" value={slugify(title)} />
        <p className="font-body-md text-body-md text-on-surface-variant text-sm mt-1">Slug: {slugify(title) || "..."}</p>
      </div>

      <div>
        <label htmlFor="video-embed-url" className="block font-label-bold text-label-sm text-on-surface-variant mb-1.5">Embed Code *</label>
        <input id="video-embed-url" name="embed_url" defaultValue={video?.embed_url ?? ""} required
          placeholder="Paste embed code (e.g. &lt;iframe src=&quot;...&quot;&gt;&lt;/iframe&gt;)"
          className="w-full bg-surface-container-low border border-outline-variant/50 rounded-lg px-4 py-3 font-body-md text-body-md text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/30" />
      </div>

      <div>
        <label htmlFor="video-description" className="block font-label-bold text-label-sm text-on-surface-variant mb-1.5">Description (max 100 characters)</label>
        <textarea id="video-description" name="descripcion" defaultValue={video?.descripcion ?? ""} rows={3} maxLength={100}
          className="w-full bg-surface-container-low border border-outline-variant/50 rounded-lg px-4 py-3 font-body-md text-body-md text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/30" />
      </div>

      <ImageUpload name="imagen_preview" defaultValue={video?.imagen_preview} label="Preview Image (thumbnail)" />

      <div>
        <label htmlFor="video-access" className="block font-label-bold text-label-sm text-on-surface-variant mb-1.5">Access</label>
        <select id="video-access" name="acceso" defaultValue={video?.acceso ?? "auto"}
          className="w-full bg-surface-container-low border border-outline-variant/50 rounded-lg px-4 py-3 font-body-md text-body-md text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/30">
          <option value="auto">Auto (group rule: subscribers, free videos, free groups)</option>
          <option value="miembros">Members only</option>
          <option value="miembros_estudiantes">Members and students</option>
          <option value="publico">Public (anyone)</option>
        </select>
        <p className="font-body-md text-body-md text-on-surface-variant text-sm mt-1">
          Students are approved free memberships (type 3). Members are paid subscribers.
        </p>
      </div>

      <div className="flex items-center gap-3">
        <input id="video-publicado" name="publicado" type="checkbox" defaultChecked={video?.publicado ?? false} className="w-4 h-4 rounded border-outline-variant/50 text-primary focus:ring-primary/30" />
        <label htmlFor="video-publicado" className="font-body-md text-body-md text-on-surface">Published</label>
      </div>

      <div className="flex items-center gap-3">
        <input id="video-gratis" name="gratis" type="checkbox" defaultChecked={video?.gratis ?? false} className="w-4 h-4 rounded border-outline-variant/50 text-primary focus:ring-primary/30" />
        <label htmlFor="video-gratis" className="font-body-md text-body-md text-on-surface">Free video (no subscription required)</label>
      </div>

      <div className="flex flex-col sm:flex-row gap-4">
        <button type="submit" disabled={pending}
          className="w-full sm:w-auto bg-primary text-on-primary font-label-bold text-label-bold px-6 py-3 rounded-lg hover:bg-primary-container hover:text-on-primary-container transition-colors disabled:opacity-50 text-center">
          {pending ? "Saving..." : video ? "Update Video" : "Create Video"}
        </button>
        <a href={`/admin/teachings/${grupoId}`} className="w-full sm:w-auto bg-surface-container-high text-on-surface-variant font-label-bold text-label-bold px-6 py-3 rounded-lg hover:bg-outline-variant/30 transition-colors text-center">Cancel</a>
      </div>
    </form>
  )
}
