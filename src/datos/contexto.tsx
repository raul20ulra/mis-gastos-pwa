import { createContext, useContext } from 'react'
import type { Almacen } from './tipos'

export const AlmacenContexto = createContext<Almacen | null>(null)

export function useAlmacen(): Almacen {
  const a = useContext(AlmacenContexto)
  if (!a) throw new Error('Falta AlmacenContexto')
  return a
}
