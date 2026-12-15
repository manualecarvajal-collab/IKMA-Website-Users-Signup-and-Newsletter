-- 00064: los PDF de revistas solo se sirven con URL firmada del servidor
--
-- La política SELECT directa permitía que un suscriptor listara/descargara
-- cualquier objeto del bucket `revistas-pdf`, incluidas revistas aún no
-- publicadas. La app ya genera URLs firmadas con service role en
-- /api/download-magazine y en los correos, que no dependen de estas políticas.

drop policy if exists "Subscribers can view PDFs" on storage.objects;
drop policy if exists "Admins can view PDFs" on storage.objects;
