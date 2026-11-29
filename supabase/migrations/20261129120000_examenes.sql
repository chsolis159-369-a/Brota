-- Exámenes en el servidor (H4). El sorteo, la hora de inicio, el vencimiento, el conteo de intentos, la
-- corrección y los puntos se resuelven en la Edge Function `examenes`, con la clave de servicio.

-- Estado de cada examen por usuario. Se puede leer el propio; nadie lo escribe directo.
create table if not exists public.examenes_estado (
  usuario uuid not null references auth.users (id) on delete cascade,
  examen_id text not null,
  mejor numeric not null default 0 check (mejor between 0 and 1),
  aprobado boolean not null default false,
  -- Fecha de la primera aprobación.
  fecha date,
  -- Puntos ganados al aprobar por primera vez.
  puntos integer not null default 0 check (puntos >= 0),
  -- Día (hora de Argentina) de los intentos contados y cuántos lleva ese día.
  dia date,
  intentos integer not null default 0 check (intentos >= 0),
  -- Textos de las preguntas del último intento, para priorizar las no vistas.
  vistas jsonb not null default '[]'::jsonb,
  -- Últimos 10 resultados: [{ f, pct, ok }].
  hist jsonb not null default '[]'::jsonb,
  primary key (usuario, examen_id)
);
alter table public.examenes_estado enable row level security;
create policy "examenes_estado: ver el propio"
  on public.examenes_estado for select
  using (auth.uid() = usuario);

-- Intentos. Las preguntas guardan la respuesta correcta: sin políticas, nadie los lee ni los escribe
-- directo, solo la función con la clave de servicio. Un solo intento abierto por usuario.
create table if not exists public.examenes_intentos (
  id uuid primary key default gen_random_uuid(),
  usuario uuid not null references auth.users (id) on delete cascade,
  examen_id text not null,
  inicio timestamptz not null default now(),
  vence timestamptz not null,
  fin timestamptz,
  preguntas jsonb not null,
  respuestas jsonb not null default '[]'::jsonb,
  porcentaje numeric check (porcentaje between 0 and 1),
  aprobado boolean,
  abandonado boolean not null default false,
  por_tiempo boolean not null default false
);
alter table public.examenes_intentos enable row level security;
create unique index if not exists examenes_un_intento_abierto on public.examenes_intentos (usuario) where fin is null;
create index if not exists examenes_intentos_por_usuario on public.examenes_intentos (usuario, examen_id, inicio desc);

-- Constancia del Examen final (solo con el final aprobado).
create table if not exists public.constancias (
  usuario uuid primary key references auth.users (id) on delete cascade,
  porcentaje numeric not null check (porcentaje between 0 and 1),
  fecha date not null,
  nombre text check (nombre is null or length(nombre) <= 80)
);
alter table public.constancias enable row level security;
create policy "constancias: ver la propia"
  on public.constancias for select
  using (auth.uid() = usuario);

-- Cuenta un intento del día (hora de Argentina) si no pasó el máximo. Devuelve los intentos del día
-- después de contar, o -1 si ya estaba en el máximo. La fila se bloquea para que dos pedidos simultáneos
-- no se pasen.
create or replace function public.examen_contar_intento(p_usuario uuid, p_examen text, p_max integer)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_dia date := (now() at time zone 'America/Argentina/Buenos_Aires')::date;
  v_estado public.examenes_estado%rowtype;
begin
  insert into public.examenes_estado (usuario, examen_id, dia, intentos)
  values (p_usuario, p_examen, v_dia, 0)
  on conflict (usuario, examen_id) do nothing;

  select * into v_estado from public.examenes_estado where usuario = p_usuario and examen_id = p_examen for update;
  if v_estado.dia is distinct from v_dia then
    v_estado.intentos := 0;
  end if;
  if v_estado.intentos >= p_max then
    return -1;
  end if;
  update public.examenes_estado
    set dia = v_dia, intentos = v_estado.intentos + 1
    where usuario = p_usuario and examen_id = p_examen;
  return v_estado.intentos + 1;
end;
$$;

revoke all on function public.examen_contar_intento(uuid, text, integer) from public, anon, authenticated;
grant execute on function public.examen_contar_intento(uuid, text, integer) to service_role;
