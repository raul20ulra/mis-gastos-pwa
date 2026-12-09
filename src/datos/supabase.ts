import { supabase } from '../lib/supabase'
import { inicialesQueFaltan, type Almacen, type Categoria, type Fijo, type Gasto, type NuevoGasto } from './tipos'
import { validarCategoria, validarFijo, validarGasto } from './validar'

// Almacén real. user_id lo pone la base (default auth.uid()) y la RLS impide tocar filas ajenas.
// Cualquier error se convierte en un mensaje genérico en español (nunca se muestra el de Postgres).
const CAT = 'id, nombre, icono, orden, archivada, tipo'
const GAS = 'id, categoria_id, importe_cent, fecha, nota, fijo_id'
const FIJ = 'id, categoria_id, nombre, importe_cent, dia, activo, ultimo_mes'

async function ejecutar<T>(consulta: PromiseLike<{ data: unknown; error: unknown }>, mensaje: string): Promise<T> {
  let r: { data: unknown; error: unknown }
  try {
    r = await consulta
  } catch {
    throw new Error(mensaje)
  }
  if (r.error) throw new Error(mensaje)
  return r.data as T
}

function gastoValido(g: NuevoGasto): NuevoGasto {
  const v = validarGasto(g)
  if (!v.ok) throw new Error('No se pudo guardar el gasto')
  return v.datos
}

export const almacenSupabase: Almacen = {
  listarCategorias: () =>
    ejecutar<Categoria[]>(
      supabase.from('categorias').select(CAT).order('orden').order('nombre'),
      'No se pudieron cargar las categorías',
    ),

  async sembrarCategorias() {
    const actuales = await almacenSupabase.listarCategorias()
    const faltan = inicialesQueFaltan(actuales)
    if (!faltan.length) return actuales
    await ejecutar(
      supabase.from('categorias').upsert(faltan, { onConflict: 'user_id,nombre', ignoreDuplicates: true }),
      'No se pudieron crear las categorías',
    )
    return almacenSupabase.listarCategorias()
  },

  guardarCategoria(c) {
    const v = validarCategoria(c)
    if (!v.ok) return Promise.reject(new Error('No se pudo guardar la categoría'))
    const q = c.id
      ? supabase.from('categorias').update(v.datos).eq('id', c.id).select(CAT).single()
      : supabase.from('categorias').insert({ ...v.datos, orden: 1000 }).select(CAT).single()
    return ejecutar<Categoria>(q, 'No se pudo guardar la categoría (¿nombre repetido?)')
  },

  async reordenar(ids) {
    await Promise.all(
      ids.map((id, orden) => ejecutar(supabase.from('categorias').update({ orden }).eq('id', id), 'No se pudo cambiar el orden')),
    )
  },

  async archivarCategoria(id, archivada) {
    await ejecutar(supabase.from('categorias').update({ archivada }).eq('id', id), 'No se pudo archivar la categoría')
  },

  gastosEntre: (desde, hasta) =>
    ejecutar<Gasto[]>(
      supabase.from('gastos').select(GAS).gte('fecha', desde).lt('fecha', hasta).order('fecha', { ascending: false }),
      'No se pudieron cargar los gastos',
    ),

  todosLosGastos: () =>
    ejecutar<Gasto[]>(supabase.from('gastos').select(GAS).order('fecha'), 'No se pudieron cargar los gastos'),

  async crearGasto(g) {
    const datos = gastoValido(g)
    return ejecutar<Gasto>(supabase.from('gastos').insert(datos).select(GAS).single(), 'No se pudo guardar el gasto')
  },

  async actualizarGasto(id, g) {
    const { categoria_id, importe_cent, fecha, nota } = gastoValido(g)
    return ejecutar<Gasto>(
      supabase.from('gastos').update({ categoria_id, importe_cent, fecha, nota }).eq('id', id).select(GAS).single(),
      'No se pudo guardar el gasto',
    )
  },

  async borrarGasto(id) {
    await ejecutar(supabase.from('gastos').delete().eq('id', id), 'No se pudo borrar el gasto')
  },

  listarFijos: () =>
    ejecutar<Fijo[]>(supabase.from('fijos').select(FIJ).order('dia').order('nombre'), 'No se pudieron cargar los fijos'),

  guardarFijo(f) {
    const { id, ...resto } = f
    const v = validarFijo(resto)
    if (!v.ok) return Promise.reject(new Error('No se pudo guardar el fijo'))
    const q = id
      ? supabase.from('fijos').update(v.datos).eq('id', id).select(FIJ).single()
      : supabase.from('fijos').insert(v.datos).select(FIJ).single()
    return ejecutar<Fijo>(q, 'No se pudo guardar el fijo')
  },

  async borrarFijo(id) {
    await ejecutar(supabase.from('fijos').delete().eq('id', id), 'No se pudo borrar el fijo')
  },

  async apuntarFijo(f, fecha, fijo_mes) {
    const fila = { categoria_id: f.categoria_id, importe_cent: f.importe_cent, fecha, nota: f.nombre, fijo_id: f.id, fijo_mes }
    await ejecutar(
      supabase.from('gastos').upsert(fila, { onConflict: 'fijo_id,fijo_mes', ignoreDuplicates: true }),
      'No se pudieron apuntar los fijos',
    )
  },

  async marcarFijo(id, ultimo_mes) {
    await ejecutar(supabase.from('fijos').update({ ultimo_mes }).eq('id', id), 'No se pudieron apuntar los fijos')
  },
}
