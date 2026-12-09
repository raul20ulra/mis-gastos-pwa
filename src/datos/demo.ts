import { aTexto } from '../lib/fechas'
import { CATEGORIAS_INICIALES, type Almacen, type Categoria, type Fijo, type Gasto, type NuevoGasto } from './tipos'
import { validarCategoria, validarFijo, validarGasto } from './validar'

// Modo demo: todo en memoria y con datos FICTICIOS (nada se guarda ni se envía).
// Sirve para probar la app sin cuenta y como base de la futura demo del portafolio.
const uuid = () => crypto.randomUUID()

// [índice de categoría, euros, día del mes, nota] — inventado, solo de ejemplo.
const PLANTILLA: [number, number, number, string | null][] = [
  [0, 54.3, 2, null], [0, 38.9, 9, null], [0, 61.15, 16, null], [1, 24.5, 4, 'Cena'], [1, 12.8, 13, null],
  [2, 40, 1, 'Abono'], [3, 72.4, 5, 'Luz'], [4, 12.99, 3, 'Música'], [4, 8.99, 10, 'Vídeo'], [5, 30, 15, 'Cine'],
  [6, 18.6, 8, null], [7, 45, 12, null], [8, 9.5, 18, null],
  [9, 1450, 1, 'Nómina'], [10, 320, 14, 'Proyecto web'], [11, 60, 19, 'Venta'],
]

export function crearAlmacenDemo(hoy = new Date()): Almacen {
  let categorias: Categoria[] = CATEGORIAS_INICIALES.map((c, orden) => ({ ...c, id: uuid(), orden, archivada: false }))
  let gastos: Gasto[] = []
  // Fijos ficticios ya al día (su movimiento de este mes, si tocaba, está en la plantilla de arriba).
  let fijos: Fijo[] = [
    { id: uuid(), categoria_id: '', nombre: 'Alquiler', importe_cent: 55000, dia: 1, activo: true, ultimo_mes: '' },
    { id: uuid(), categoria_id: '', nombre: 'Gimnasio', importe_cent: 2990, dia: 28, activo: true, ultimo_mes: '' },
  ]
  for (const desfase of [0, 1]) {
    const base = new Date(hoy.getFullYear(), hoy.getMonth() - desfase, 1)
    const ultimo = desfase === 0 ? hoy.getDate() : new Date(base.getFullYear(), base.getMonth() + 1, 0).getDate()
    PLANTILLA.forEach(([ci, euros, dia, nota], i) => {
      if (dia > ultimo) return
      const ajuste = desfase ? 1 + ((i % 3) - 1) * 0.15 : 1 // el mes anterior varía un poco
      gastos.push({
        id: uuid(),
        categoria_id: categorias[ci].id,
        importe_cent: Math.round(euros * ajuste * 100),
        fecha: aTexto(new Date(base.getFullYear(), base.getMonth(), dia)),
        nota,
        fijo_id: null,
      })
    })
  }
  const mesActual = aTexto(new Date(hoy.getFullYear(), hoy.getMonth(), 1))
  const mesPrevio = aTexto(new Date(hoy.getFullYear(), hoy.getMonth() - 1, 1))
  fijos = fijos.map((f, i) => ({
    ...f,
    categoria_id: categorias[i === 0 ? 3 : 5].id,
    ultimo_mes: f.dia <= hoy.getDate() ? mesPrevio : mesActual, // el de este mes se apuntará al abrir
  }))

  const valido = (g: NuevoGasto) => {
    const v = validarGasto(g)
    if (!v.ok) throw new Error('No se pudo guardar el gasto')
    return v.datos
  }
  const copia = <T,>(x: T): T => structuredClone(x)

  return {
    listarCategorias: async () => copia([...categorias].sort((a, b) => a.orden - b.orden)),
    sembrarCategorias: async () => copia([...categorias].sort((a, b) => a.orden - b.orden)),
    async guardarCategoria(c) {
      const v = validarCategoria(c)
      if (!v.ok || categorias.some((x) => x.nombre === v.datos.nombre && x.id !== c.id))
        throw new Error('No se pudo guardar la categoría (¿nombre repetido?)')
      if (c.id) {
        categorias = categorias.map((x) => (x.id === c.id ? { ...x, ...v.datos } : x))
        return copia(categorias.find((x) => x.id === c.id)!)
      }
      const nueva = { ...v.datos, id: uuid(), orden: categorias.length, archivada: false }
      categorias.push(nueva)
      return copia(nueva)
    },
    async reordenar(ids) {
      categorias = categorias.map((c) => ({ ...c, orden: ids.indexOf(c.id) === -1 ? c.orden : ids.indexOf(c.id) }))
    },
    async archivarCategoria(id, archivada) {
      categorias = categorias.map((c) => (c.id === id ? { ...c, archivada } : c))
    },
    gastosEntre: async (desde, hasta) =>
      copia(gastos.filter((g) => g.fecha >= desde && g.fecha < hasta).sort((a, b) => b.fecha.localeCompare(a.fecha))),
    todosLosGastos: async () => copia([...gastos].sort((a, b) => a.fecha.localeCompare(b.fecha))),
    async crearGasto(g) {
      const nuevo = { ...valido(g), id: uuid(), fijo_id: null }
      gastos.push(nuevo)
      return copia(nuevo)
    },
    async actualizarGasto(id, g) {
      const datos = valido(g)
      const previo = gastos.find((x) => x.id === id)
      const nuevo = { ...previo, ...datos, id, fijo_id: previo?.fijo_id ?? null }
      gastos = gastos.map((x) => (x.id === id ? nuevo : x))
      return copia(nuevo)
    },
    async borrarGasto(id) {
      gastos = gastos.filter((g) => g.id !== id)
    },
    listarFijos: async () => copia([...fijos].sort((a, b) => a.dia - b.dia)),
    async guardarFijo(f) {
      const { id, ...resto } = f
      const v = validarFijo(resto)
      if (!v.ok) throw new Error('No se pudo guardar el fijo')
      const nuevo = { ...v.datos, id: id ?? uuid() }
      fijos = id ? fijos.map((x) => (x.id === id ? nuevo : x)) : [...fijos, nuevo]
      return copia(nuevo)
    },
    async borrarFijo(id) {
      fijos = fijos.filter((f) => f.id !== id)
    },
    async apuntarFijo(f, fecha, fijo_mes) {
      if (gastos.some((g) => g.fijo_id === f.id && (g as Gasto & { fijo_mes?: string }).fijo_mes === fijo_mes)) return
      gastos.push({ id: uuid(), categoria_id: f.categoria_id, importe_cent: f.importe_cent, fecha, nota: f.nombre, fijo_id: f.id, fijo_mes } as Gasto)
    },
    async marcarFijo(id, ultimo_mes) {
      fijos = fijos.map((f) => (f.id === id ? { ...f, ultimo_mes } : f))
    },
  }
}
