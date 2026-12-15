import { notFound } from "next/navigation"
import { VideoForm } from "@/components/VideoForm"
import { updateVideo } from "@/lib/supabase/admin-actions"
import { getVideosByGrupo } from "@/lib/supabase/teachings-actions"

export default async function EditarVideoPage(props: { params: Promise<{ grupoId: string; videoId: string }> }) {
  const { grupoId, videoId } = await props.params
  const videos = await getVideosByGrupo(grupoId)
  const video = videos.find((v) => v.id === videoId)
  if (!video) notFound()

  const updateWithId = updateVideo.bind(null, videoId)

  return (
    <div className="p-4 sm:p-6 md:p-8">
      <h1 className="font-headline-lg text-headline-lg text-primary mb-8">Edit Video</h1>
      <VideoForm action={updateWithId} video={video} grupoId={grupoId} />
    </div>
  )
}
