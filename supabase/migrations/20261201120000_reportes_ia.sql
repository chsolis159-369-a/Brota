-- Reportes de respuestas del guía con IA (D-46). Google Play pide que las apps con contenido generado por IA
-- permitan reportarlo sin salir de la app. Escribe solo el servidor (Edge Function `agente`, rol de servicio);
-- nadie lee ni escribe con la clave pública. Se borran con la cuenta (borrar-cuenta o en cascada).
create table if not exists public.reportes_ia (
  id bigint generated always as identity primary key,
  usuario uuid not null references auth.users (id) on delete cascade,
  texto text not null check (char_length(texto) between 1 and 2000),
  motivo text not null check (motivo in ('ofensiva', 'peligrosa', 'incorrecta', 'otra')),
  comentario text check (comentario is null or char_length(comentario) <= 500),
  idioma text not null check (char_length(idioma) between 2 and 10),
  creado timestamptz not null default now()
);

create index if not exists reportes_ia_usuario_creado on public.reportes_ia (usuario, creado);

alter table public.reportes_ia enable row level security;
-- Sin políticas: con RLS activo y sin políticas, anon y authenticated no ven ni escriben nada.
revoke all on table public.reportes_ia from anon, authenticated;
