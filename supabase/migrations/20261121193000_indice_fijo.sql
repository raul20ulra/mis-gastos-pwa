-- Rendimiento (linter 0001): índice para la FK compuesta gastos(fijo_id, user_id) → fijos. Sin cambios de permisos.
create index gastos_fijo on public.gastos (fijo_id, user_id);
