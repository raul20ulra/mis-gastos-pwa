-- Ingresos y fijos mensuales (aprobado por Raúl el 2026-11-21).
-- 1) Las categorías pasan a tener tipo (gasto | ingreso); las que ya existen quedan como gasto.
alter table public.categorias
  add column tipo text not null default 'gasto' check (tipo in ('gasto', 'ingreso'));

-- 2) Fijos: se apuntan solos cada mes el día `dia`. `ultimo_mes` = último mes ya apuntado (día 1).
create table public.fijos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  categoria_id uuid not null,
  nombre text not null check (char_length(nombre) between 1 and 60 and nombre = btrim(nombre)),
  importe_cent integer not null check (importe_cent between 1 and 100000000),
  dia smallint not null check (dia between 1 and 31),
  activo boolean not null default true,
  ultimo_mes date not null check (extract(day from ultimo_mes) = 1),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id),
  foreign key (categoria_id, user_id) references public.categorias (id, user_id) on delete restrict
);
create index fijos_user on public.fijos (user_id);
create index fijos_categoria on public.fijos (categoria_id, user_id);
create trigger fijos_updated_at before update on public.fijos
  for each row execute function public.tocar_updated_at();

-- 3) Los movimientos apuntados por un fijo: nunca dos del mismo fijo en el mismo mes.
--    Borrar el fijo deja sus movimientos (solo se suelta fijo_id).
alter table public.gastos
  add column fijo_id uuid,
  add column fijo_mes date check (fijo_mes is null or extract(day from fijo_mes) = 1),
  add constraint gastos_fijo_mes_con_fijo check (fijo_id is null or fijo_mes is not null),
  add constraint gastos_fijo_unico unique (fijo_id, fijo_mes),
  add constraint gastos_fijo_fk foreign key (fijo_id, user_id) references public.fijos (id, user_id) on delete set null (fijo_id);

-- 4) Permisos y RLS de fijos (mismo patrón: dueño + AAL2; anon nada).
revoke all on public.fijos from anon, authenticated;
grant select, insert, update, delete on public.fijos to authenticated;
alter table public.fijos enable row level security;

create policy fijos_select on public.fijos for select to authenticated
  using ((select auth.uid()) = user_id);
create policy fijos_insert on public.fijos for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy fijos_update on public.fijos for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy fijos_delete on public.fijos for delete to authenticated
  using ((select auth.uid()) = user_id);
create policy fijos_aal2 on public.fijos as restrictive for all to authenticated
  using (((select auth.jwt()) ->> 'aal') = 'aal2') with check (((select auth.jwt()) ->> 'aal') = 'aal2');
