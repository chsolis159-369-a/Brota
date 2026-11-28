-- Preguntas extra del Agente por ver anuncios con recompensa (D-38): cada anuncio suma preguntas solo
-- para ese día, con un tope de anuncios por día. El servidor es el que cuenta: el teléfono no puede
-- sumarse preguntas solo.
alter table public.agente_uso add column if not exists extra integer not null default 0 check (extra >= 0);
alter table public.agente_uso add column if not exists anuncios integer not null default 0 check (anuncios >= 0);

-- El límite de preguntas del día pasa a ser p_limite + las extra ganadas con anuncios.
create or replace function public.agente_consumir(p_usuario uuid, p_limite integer, p_foto boolean, p_limite_fotos integer)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_dia date := (now() at time zone 'America/Argentina/Buenos_Aires')::date;
  v_uso public.agente_uso%rowtype;
begin
  insert into public.agente_uso (usuario, dia, preguntas, fotos)
  values (p_usuario, v_dia, 0, 0)
  on conflict (usuario, dia) do nothing;

  select * into v_uso from public.agente_uso where usuario = p_usuario and dia = v_dia for update;
  if v_uso.preguntas >= p_limite + v_uso.extra then
    return 'limite';
  end if;
  if p_foto and v_uso.fotos >= p_limite_fotos then
    return 'limite_fotos';
  end if;

  update public.agente_uso
    set preguntas = preguntas + 1,
        fotos = fotos + (case when p_foto then 1 else 0 end)
    where usuario = p_usuario and dia = v_dia;
  return 'ok';
end;
$$;

-- Suma las preguntas de un anuncio visto, si no pasó el tope de anuncios del día (hora de Argentina).
-- Devuelve los anuncios que lleva hoy, o -1 si ya llegó al tope.
create or replace function public.agente_sumar_anuncio(p_usuario uuid, p_extra integer, p_max_anuncios integer)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_dia date := (now() at time zone 'America/Argentina/Buenos_Aires')::date;
  v_uso public.agente_uso%rowtype;
begin
  insert into public.agente_uso (usuario, dia, preguntas, fotos)
  values (p_usuario, v_dia, 0, 0)
  on conflict (usuario, dia) do nothing;

  select * into v_uso from public.agente_uso where usuario = p_usuario and dia = v_dia for update;
  if v_uso.anuncios >= p_max_anuncios then
    return -1;
  end if;

  update public.agente_uso
    set extra = extra + p_extra,
        anuncios = anuncios + 1
    where usuario = p_usuario and dia = v_dia;
  return v_uso.anuncios + 1;
end;
$$;

revoke all on function public.agente_consumir(uuid, integer, boolean, integer) from public, anon, authenticated;
grant execute on function public.agente_consumir(uuid, integer, boolean, integer) to service_role;
revoke all on function public.agente_sumar_anuncio(uuid, integer, integer) from public, anon, authenticated;
grant execute on function public.agente_sumar_anuncio(uuid, integer, integer) to service_role;
