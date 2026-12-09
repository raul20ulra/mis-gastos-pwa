# Mis gastos · PWA de finanzas personales

App instalable (PWA) para apuntar gastos, ingresos y fijos mensuales desde el móvil y ver el mes por categorías. La uso a diario con mis propios datos.

- **Stack:** React 19 + TypeScript + Vite + Tailwind CSS 4.
- **Backend:** Supabase (PostgreSQL + Auth). Migraciones en `supabase/migrations/`.
- **Seguridad:**
  - **RLS** en todas las tablas: cada fila solo la ve su dueño (`auth.uid() = user_id`).
  - Acceso con contraseña **+ segundo factor TOTP (AAL2)**: sin AAL2 no se monta la app.
  - La sesión caduca tras inactividad; CSP generada en el build; el build de producción rechaza claves secretas.
- **Tests:** 123 tests con Vitest + Testing Library (`npm test`).
- **Modo demo:** `npm run demo` → http://127.0.0.1:5181 con datos ficticios en memoria, sin conexión a ninguna base de datos.

```bash
npm ci
npm test
npm run demo
```

Para usarla con tu propio Supabase: copia `.env.example` a `.env.local` y pon la URL y la clave *publishable* de tu proyecto (nunca la `service_role`). `.env.verificacion` lleva una URL ficticia solo para comprobar el build.

© Raúl Sánchez.
