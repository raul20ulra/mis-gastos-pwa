import { createClient } from '@supabase/supabase-js'

// Cliente único de la app. Solo valores públicos (URL + clave publishable) leídos de .env.local.
const url = import.meta.env.VITE_SUPABASE_URL
const clave = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

if (!url || !clave) throw new Error('Falta VITE_SUPABASE_URL o VITE_SUPABASE_PUBLISHABLE_KEY en .env.local')
// Freno: si alguien pone la clave secreta por error, la app no arranca.
if (clave.startsWith('sb_secret_') || esServiceRole(clave)) throw new Error('Clave no permitida en la app')

function esServiceRole(jwt: string): boolean {
  try {
    return JSON.parse(atob(jwt.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).role === 'service_role'
  } catch {
    return false
  }
}

export const supabase = createClient(url, clave, {
  auth: {
    // En el móvil la sesión se queda en el dispositivo (localStorage) y se renueva sola (refresh rotativo).
    // Tras 14 días sin abrir la app, useCaducidad() la cierra (DISENO §Sesión).
    storage: window.localStorage,
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: false,
    flowType: 'pkce',
  },
})
