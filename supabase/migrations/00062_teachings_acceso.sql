-- 00062: acceso por video en Teachings
--
-- Hasta ahora el acceso se decidía en dos niveles: suscriptor de pago (ve todo)
-- o miembro gratuito/estudiante (solo grupos marcados `gratis`). La conferencia
-- 2026 necesita reglas por video: algunas sesiones son solo para miembros y
-- otras también para estudiantes.
--
-- `auto` conserva el comportamiento anterior, así que ningún video existente
-- cambia de acceso al aplicar esta migración.

alter table public.videos
  add column if not exists acceso text not null default 'auto';

alter table public.videos
  drop constraint if exists videos_acceso_check;

alter table public.videos
  add constraint videos_acceso_check
  check (acceso in ('auto', 'miembros', 'miembros_estudiantes', 'publico'));

comment on column public.videos.acceso is
  'auto = regla histórica (suscriptor, video gratis o grupo gratis); miembros = solo suscriptores de pago; miembros_estudiantes = suscriptores y estudiantes aprobados; publico = cualquiera.';
