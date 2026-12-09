import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { AlmacenContexto } from '../datos/contexto'
import { aplicarFijos } from '../datos/fijos'
import type { Almacen, Categoria } from '../datos/tipos'
import { Ajustes } from '../features/ajustes/Ajustes'
import { Apuntar } from '../features/apuntar/Apuntar'
import { Mes } from '../features/mes/Mes'
import { foco, MensajeError } from './ui'

type Pestana = 'apuntar' | 'mes' | 'ajustes'

// Iconos de la barra (trazo de 1,8 px, estilo SF Symbols).
const ICONOS: Record<Pestana, ReactNode> = {
  apuntar: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 8v8M8 12h8" />
    </>
  ),
  mes: (
    <>
      <path d="M12 3a9 9 0 1 0 9 9h-9z" />
      <path d="M15 3.5A9 9 0 0 1 20.5 9H15z" />
    </>
  ),
  ajustes: (
    <>
      <path d="M4 7h10M18 7h2M4 17h4M12 17h8" />
      <circle cx="16" cy="7" r="2" />
      <circle cx="10" cy="17" r="2" />
    </>
  ),
}
const PESTANAS: [Pestana, string][] = [
  ['apuntar', 'Apuntar'],
  ['mes', 'Mes'],
  ['ajustes', 'Ajustes'],
]

type Props = { almacen: Almacen; salir?: () => Promise<void>; demo?: boolean }

/** Carcasa de la app: carga las categorías (crea las iniciales la primera vez) y la barra inferior. */
export function App({ almacen, salir, demo }: Props) {
  const [pestana, setPestana] = useState<Pestana>('apuntar')
  const [categorias, setCategorias] = useState<Categoria[] | null>(null)
  const [error, setError] = useState('')
  const [aviso, setAviso] = useState('')
  const [recarga, setRecarga] = useState(0)

  // Carga las categorías y apunta los fijos que tocaban (también al volver de Ajustes tras añadir uno).
  const cargar = useCallback(() => {
    almacen
      .sembrarCategorias()
      .then((c) => {
        setError('')
        setCategorias(c)
        return aplicarFijos(almacen)
      })
      .then((n) => {
        if (n > 0) {
          setAviso(`🔁 Apuntado${n === 1 ? '' : 's'} ${n} fijo${n === 1 ? '' : 's'} mensual${n === 1 ? '' : 'es'}`)
          setRecarga((r) => r + 1)
        }
      })
      .catch((e) => setError(e instanceof Error ? e.message : 'No se pudieron cargar las categorías'))
  }, [almacen])
  useEffect(cargar, [cargar])

  useEffect(() => {
    if (!aviso) return
    const t = setTimeout(() => setAviso(''), 5000)
    return () => clearTimeout(t)
  }, [aviso])

  return (
    <AlmacenContexto.Provider value={almacen}>
      <div className="min-h-dvh bg-fondo text-tinta">
        {demo && (
          <p className="sticky top-0 z-40 bg-estado-aviso px-4 py-1.5 text-center text-sm font-semibold text-rsa-negro">
            Demostración · datos ficticios, no se guarda nada
          </p>
        )}
        <main className="mx-auto w-full max-w-md px-4 pt-[max(1.25rem,env(safe-area-inset-top))] pb-28">
          <MensajeError texto={error} />
          {aviso && (
            <p role="status" className="mb-3 rounded-[14px] bg-superficie px-4 py-2.5 text-sm text-tinta-2 shadow-tarjeta">
              {aviso}
            </p>
          )}
          {!categorias && !error && <p className="text-tinta-2">Cargando…</p>}
          {categorias && pestana === 'apuntar' && <Apuntar categorias={categorias} />}
          {categorias && pestana === 'mes' && <Mes key={recarga} categorias={categorias} />}
          {categorias && pestana === 'ajustes' && <Ajustes categorias={categorias} alCambiar={cargar} salir={salir} />}
        </main>
        <nav
          aria-label="Secciones"
          className="cristal fixed inset-x-0 bottom-0 z-10 border-t border-linea/70 pb-[env(safe-area-inset-bottom)]"
        >
          <ul className="mx-auto grid max-w-md grid-cols-3">
            {PESTANAS.map(([id, nombre]) => (
              <li key={id}>
                <button
                  type="button"
                  aria-current={pestana === id ? 'page' : undefined}
                  onClick={() => setPestana(id)}
                  className={`flex min-h-14 w-full flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${foco} ${
                    pestana === id ? 'text-acento' : 'text-tinta-2 hover:text-tinta'
                  }`}
                >
                  <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
                    {ICONOS[id]}
                  </svg>
                  {nombre}
                </button>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </AlmacenContexto.Provider>
  )
}
