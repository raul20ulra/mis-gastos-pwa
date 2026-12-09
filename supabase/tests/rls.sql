-- Pruebas de RLS de Mis gastos (8 pruebas). Se ejecutan en una transacción que termina en ROLLBACK (no deja nada).
-- Usuarios y datos de prueba FICTICIOS. Cada bloque lanza excepción si algo no es lo esperado.
begin;

insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-0000000000a1', 'prueba-a@ejemplo.invalid'),
  ('00000000-0000-4000-8000-0000000000b2', 'prueba-b@ejemplo.invalid');

create temp table _ok (prueba text);
grant all on _ok to authenticated, anon;

-- Actuar como un usuario: rol authenticated + claims con sub y aal.
create or replace function pg_temp.como(uid uuid, aal text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated', 'aal', aal)::text, true);
$$;

-- B crea su categoría y un gasto
select pg_temp.como('00000000-0000-4000-8000-0000000000b2', 'aal2');
set local role authenticated;
insert into public.categorias (id, nombre) values ('00000000-0000-4000-8000-00000000cb01', 'Cosas de B');
insert into public.gastos (categoria_id, importe_cent, fecha) values ('00000000-0000-4000-8000-00000000cb01', 500, current_date);
insert into public.fijos (id, categoria_id, nombre, importe_cent, dia, ultimo_mes)
  values ('00000000-0000-4000-8000-00000000fb01', '00000000-0000-4000-8000-00000000cb01', 'Fijo de B', 1000, 5, date '2026-10-01');
reset role;

-- 1. A (AAL2) no ve nada de B
select pg_temp.como('00000000-0000-4000-8000-0000000000a1', 'aal2');
set local role authenticated;
do $$ begin
  if (select count(*) from public.gastos) <> 0 or (select count(*) from public.categorias) <> 0 then
    raise exception '1 FALLA: A ve filas de B';
  end if;
  insert into _ok values ('1 A no ve las filas de B');
end $$;

-- 2. A no puede modificar ni borrar lo de B (0 filas afectadas)
do $$ declare n int; begin
  update public.gastos set importe_cent = 1; get diagnostics n = row_count;
  if n <> 0 then raise exception '2 FALLA: A modificó gastos de B'; end if;
  delete from public.gastos; get diagnostics n = row_count;
  if n <> 0 then raise exception '2 FALLA: A borró gastos de B'; end if;
  insert into _ok values ('2 A no modifica ni borra lo de B');
end $$;

-- 3. A no puede apuntar un gasto con la categoría de B (FK compuesta)
do $$ begin
  begin
    insert into public.gastos (categoria_id, importe_cent) values ('00000000-0000-4000-8000-00000000cb01', 100);
    raise exception '3 FALLA: gasto con categoría ajena';
  exception when foreign_key_violation then
    insert into _ok values ('3 FK compuesta impide usar la categoría de B');
  end;
end $$;

-- 4. A no puede insertar a nombre de B
do $$ begin
  begin
    insert into public.categorias (user_id, nombre) values ('00000000-0000-4000-8000-0000000000b2', 'Intruso');
    raise exception '4 FALLA: insert con user_id ajeno';
  exception when insufficient_privilege then
    insert into _ok values ('4 no se inserta a nombre de otro');
  end;
end $$;

-- 5. Importe 0 → check
insert into public.categorias (id, nombre) values ('00000000-0000-4000-8000-00000000ca01', 'Súper');
do $$ begin
  begin
    insert into public.gastos (categoria_id, importe_cent) values ('00000000-0000-4000-8000-00000000ca01', 0);
    raise exception '5 FALLA: importe 0 aceptado';
  exception when check_violation then
    insert into _ok values ('5 importe 0 rechazado');
  end;
end $$;
insert into public.gastos (categoria_id, importe_cent) values ('00000000-0000-4000-8000-00000000ca01', 2350);
reset role;

-- 8. Fijos: A no ve los de B, no puede colgar un movimiento del fijo de B y un fijo no se apunta dos veces el mismo mes
select pg_temp.como('00000000-0000-4000-8000-0000000000a1', 'aal2');
set local role authenticated;
do $$ begin
  if (select count(*) from public.fijos) <> 0 then raise exception '8 FALLA: A ve fijos de B'; end if;
  begin
    insert into public.gastos (categoria_id, importe_cent, fijo_id, fijo_mes)
      values ('00000000-0000-4000-8000-00000000ca01', 100, '00000000-0000-4000-8000-00000000fb01', date '2026-11-01');
    raise exception '8 FALLA: movimiento con fijo ajeno';
  exception when foreign_key_violation then null;
  end;
  insert into public.fijos (id, categoria_id, nombre, importe_cent, dia, ultimo_mes)
    values ('00000000-0000-4000-8000-00000000fa01', '00000000-0000-4000-8000-00000000ca01', 'Alquiler', 50000, 5, date '2026-10-01');
  insert into public.gastos (categoria_id, importe_cent, fijo_id, fijo_mes)
    values ('00000000-0000-4000-8000-00000000ca01', 50000, '00000000-0000-4000-8000-00000000fa01', date '2026-11-01')
    on conflict (fijo_id, fijo_mes) do nothing;
  insert into public.gastos (categoria_id, importe_cent, fijo_id, fijo_mes)
    values ('00000000-0000-4000-8000-00000000ca01', 50000, '00000000-0000-4000-8000-00000000fa01', date '2026-11-01')
    on conflict (fijo_id, fijo_mes) do nothing;
  if (select count(*) from public.gastos where fijo_id = '00000000-0000-4000-8000-00000000fa01') <> 1 then
    raise exception '8 FALLA: fijo duplicado en el mismo mes';
  end if;
  -- borrar el fijo deja el movimiento (solo suelta fijo_id)
  delete from public.fijos where id = '00000000-0000-4000-8000-00000000fa01';
  if (select count(*) from public.gastos where importe_cent = 50000 and fijo_id is null) <> 1 then
    raise exception '8 FALLA: borrar el fijo afectó a su movimiento';
  end if;
  insert into _ok values ('8 fijos: aislados, sin duplicados y sin borrar movimientos');
end $$;
reset role;

-- 6. B con solo AAL1 (sin TOTP) no ve nada
select pg_temp.como('00000000-0000-4000-8000-0000000000b2', 'aal1');
set local role authenticated;
do $$ begin
  if (select count(*) from public.gastos) <> 0 then raise exception '6 FALLA: AAL1 ve gastos'; end if;
  insert into _ok values ('6 AAL1 no ve nada');
end $$;
reset role;

-- 7. anon no tiene permiso
set local role anon;
do $$ begin
  begin
    perform 1 from public.gastos;
    raise exception '7 FALLA: anon lee gastos';
  exception when insufficient_privilege then
    insert into _ok values ('7 anon sin permiso');
  end;
end $$;
reset role;

-- Final: se aborta a propósito con la lista de pruebas superadas, así nada queda guardado
-- (vale tanto en psql como en el editor SQL de Supabase, que no muestra el resultado de un select antes del rollback).
do $$ begin
  raise exception 'RESULTADO % de 8: %', (select count(*) from _ok), (select string_agg(prueba, ' | ' order by prueba) from _ok);
end $$;
rollback;
