-- 00063: El cuerpo de los artículos deja de ser legible por la API pública
--
-- `articulos` tiene RLS de lectura pública para las filas publicadas, y RLS es
-- por fila: no puede ocultar `contenido_html`. Cualquier visitante con la clave
-- anónima podía leer el artículo completo saltándose el muro de pago.
--
-- El contenido se traslada a `articulos_contenido`, sin ninguna política para
-- anon/authenticated: el blog lo lee en el servidor con service role después
-- de comprobar el acceso, y el panel admin escribe por el mismo camino.
--
-- ORDEN DE DESPLIEGUE: desplegar primero el código nuevo (lee de la tabla y
-- cae a las columnas antiguas si aún no existe) y aplicar esta migración
-- después. Al vaciar las columnas antiguas, el código anterior dejaría de
-- mostrar el contenido.

create table if not exists public.articulos_contenido (
  articulo_id uuid primary key references public.articulos(id) on delete cascade,
  contenido_html text,
  contenido_html_es text,
  updated_at timestamptz not null default now()
);

alter table public.articulos_contenido enable row level security;

insert into public.articulos_contenido (articulo_id, contenido_html, contenido_html_es)
select id, nullif(contenido_html, ''), nullif(contenido_html_es, '')
from public.articulos
where coalesce(contenido_html, '') <> '' or coalesce(contenido_html_es, '') <> ''
on conflict (articulo_id) do nothing;

-- Vaciar la columna pública para cerrar la fuga en cuanto se aplique.
update public.articulos
set contenido_html = '',
    contenido_html_es = ''
where coalesce(contenido_html, '') <> '' or coalesce(contenido_html_es, '') <> '';
