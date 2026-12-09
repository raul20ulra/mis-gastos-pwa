export type Tipo = 'gasto' | 'ingreso'
export type Categoria = { id: string; nombre: string; icono: string; orden: number; archivada: boolean; tipo: Tipo }
/** Un movimiento (gasto o ingreso: lo dice su categoría). `fijo_id` si lo apuntó un fijo mensual. */
export type Gasto = { id: string; categoria_id: string; importe_cent: number; fecha: string; nota: string | null; fijo_id: string | null }
export type NuevoGasto = { categoria_id: string; importe_cent: number; fecha: string; nota: string | null }
export type NuevaCategoria = { id?: string; nombre: string; icono: string; tipo: Tipo }
/** Gasto o ingreso que se repite cada mes el día `dia`. `ultimo_mes` (AAAA-MM-01) = último mes ya apuntado. */
export type Fijo = {
  id: string
  categoria_id: string
  nombre: string
  importe_cent: number
  dia: number
  activo: boolean
  ultimo_mes: string
}
export type NuevoFijo = Omit<Fijo, 'id'> & { id?: string }

/** Lo que la interfaz necesita de los datos. Hay dos: Supabase (real) y memoria (modo demo). */
export interface Almacen {
  listarCategorias(): Promise<Categoria[]>
  /** Crea las categorías iniciales que falten de un tipo sin ninguna. Devuelve la lista. */
  sembrarCategorias(): Promise<Categoria[]>
  guardarCategoria(c: NuevaCategoria): Promise<Categoria>
  reordenar(ids: string[]): Promise<void>
  archivarCategoria(id: string, archivada: boolean): Promise<void>
  /** `hasta` exclusivo. */
  gastosEntre(desde: string, hasta: string): Promise<Gasto[]>
  todosLosGastos(): Promise<Gasto[]>
  crearGasto(g: NuevoGasto): Promise<Gasto>
  actualizarGasto(id: string, g: NuevoGasto): Promise<Gasto>
  borrarGasto(id: string): Promise<void>
  listarFijos(): Promise<Fijo[]>
  guardarFijo(f: NuevoFijo): Promise<Fijo>
  borrarFijo(id: string): Promise<void>
  /** Apunta el movimiento de un fijo para un mes; si ya existe (otro dispositivo), no hace nada. */
  apuntarFijo(f: Fijo, fecha: string, fijo_mes: string): Promise<void>
  marcarFijo(id: string, ultimo_mes: string): Promise<void>
}

export const CATEGORIAS_INICIALES: { nombre: string; icono: string; tipo: Tipo }[] = [
  { nombre: 'Supermercado', icono: '🛒', tipo: 'gasto' },
  { nombre: 'Restaurantes y bares', icono: '🍽️', tipo: 'gasto' },
  { nombre: 'Transporte', icono: '🚌', tipo: 'gasto' },
  { nombre: 'Casa y facturas', icono: '🏠', tipo: 'gasto' },
  { nombre: 'Suscripciones', icono: '📺', tipo: 'gasto' },
  { nombre: 'Ocio', icono: '🎉', tipo: 'gasto' },
  { nombre: 'Salud', icono: '💊', tipo: 'gasto' },
  { nombre: 'Ropa', icono: '👕', tipo: 'gasto' },
  { nombre: 'Otros', icono: '📦', tipo: 'gasto' },
  { nombre: 'Sueldo', icono: '💼', tipo: 'ingreso' },
  { nombre: 'RSA Design', icono: '🎨', tipo: 'ingreso' },
  { nombre: 'Otros ingresos', icono: '💰', tipo: 'ingreso' },
]

/** Categorías iniciales que faltan: las de cada tipo del que aún no hay ninguna. */
export function inicialesQueFaltan(actuales: Categoria[]) {
  const tipos = new Set(actuales.map((c) => c.tipo))
  return CATEGORIAS_INICIALES.map((c, i) => ({ ...c, orden: i })).filter((c) => !tipos.has(c.tipo))
}
