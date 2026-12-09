-- Mis gastos (finanzas personales de Raúl) · proyecto Supabase propio, separado de rsa-labs.
-- Cada fila es de su dueño (RLS por user_id) y nada se ve sin AAL2 (contraseña + TOTP).

create function public.tocar_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- Categorías ----------------------------------------------------------------
create table public.categorias (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  nombre text not null check (char_length(nombre) between 1 and 40 and nombre = btrim(nombre)),
  icono text not null default '' check (char_length(icono) <= 8),
  orden integer not null default 0 check (orden between 0 and 10000),
  archivada boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, nombre),
  unique (id, user_id) -- para la FK compuesta de gastos
);

-- Gastos --------------------------------------------------------------------
create table public.gastos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  categoria_id uuid not null,
  importe_cent integer not null check (importe_cent between 1 and 100000000),
  fecha date not null default current_date check (fecha >= date '2000-01-01'),
  nota text check (nota is null or char_length(nota) between 1 and 200),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- La categoría tiene que ser del mismo dueño (no se puede enlazar con una ajena).
  foreign key (categoria_id, user_id) references public.categorias (id, user_id) on delete restrict
);
create index gastos_user_fecha on public.gastos (user_id, fecha);
create index gastos_categoria on public.gastos (categoria_id, user_id);

create trigger categorias_updated_at before update on public.categorias
  for each row execute function public.tocar_updated_at();
create trigger gastos_updated_at before update on public.gastos
  for each row execute function public.tocar_updated_at();

-- Permisos: anon nada; authenticated solo lo que usa la app (las categorías no se borran, se archivan).
revoke all on public.categorias, public.gastos from anon, authenticated;
grant select, insert, update on public.categorias to authenticated;
grant select, insert, update, delete on public.gastos to authenticated;
revoke execute on function public.tocar_updated_at() from public, anon, authenticated;

-- RLS -----------------------------------------------------------------------
alter table public.categorias enable row level security;
alter table public.gastos enable row level security;

create policy categorias_select on public.categorias for select to authenticated
  using ((select auth.uid()) = user_id);
create policy categorias_insert on public.categorias for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy categorias_update on public.categorias for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy categorias_aal2 on public.categorias as restrictive for all to authenticated
  using ((select auth.jwt() ->> 'aal') = 'aal2') with check ((select auth.jwt() ->> 'aal') = 'aal2');

create policy gastos_select on public.gastos for select to authenticated
  using ((select auth.uid()) = user_id);
create policy gastos_insert on public.gastos for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy gastos_update on public.gastos for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy gastos_delete on public.gastos for delete to authenticated
  using ((select auth.uid()) = user_id);
create policy gastos_aal2 on public.gastos as restrictive for all to authenticated
  using ((select auth.jwt() ->> 'aal') = 'aal2') with check ((select auth.jwt() ->> 'aal') = 'aal2');
