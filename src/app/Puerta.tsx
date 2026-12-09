import { almacenSupabase } from '../datos/supabase'
import { Acceso, Cargando } from '../features/acceso/Acceso'
import { useCaducidad, useSesion } from '../lib/sesion'
import { App } from './App'

/** Puerta única: nada de la app se monta sin AAL2 (contraseña + TOTP). */
export function Puerta() {
  const { estado, salir } = useSesion()
  if (estado === 'cargando') return <Cargando />
  if (estado !== 'dentro') return <Acceso estado={estado} salir={salir} />
  return <Dentro salir={salir} />
}

function Dentro({ salir }: { salir: () => Promise<void> }) {
  // 14 días sin abrirla → vuelve a pedir contraseña y código. Se decide antes de montar la app.
  if (useCaducidad(14)) return <Cargando />
  return <App almacen={almacenSupabase} salir={salir} />
}
