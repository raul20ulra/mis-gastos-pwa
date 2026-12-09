-- Rendimiento (linter 0003 auth_rls_initplan): auth.jwt() dentro de un select para evaluarlo una vez por consulta.
-- Misma regla que antes (solo AAL2); no cambia permisos.
alter policy categorias_aal2 on public.categorias
  using (((select auth.jwt()) ->> 'aal') = 'aal2') with check (((select auth.jwt()) ->> 'aal') = 'aal2');
alter policy gastos_aal2 on public.gastos
  using (((select auth.jwt()) ->> 'aal') = 'aal2') with check (((select auth.jwt()) ->> 'aal') = 'aal2');
