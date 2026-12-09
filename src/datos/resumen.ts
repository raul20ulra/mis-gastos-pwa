import type { Categoria, Gasto } from './tipos'

export type FilaResumen = { categoria: Categoria; total: number; pct: number; gastos: Gasto[] }
export type Bloque = { total: number; porCategoria: FilaResumen[] }
export type Resumen = {
  gastos: Bloque
  ingresos: Bloque
  /** ingresos − gastos (puede ser negativo). */
  ahorro: number
  /** Total de gastos del mes anterior. */
  totalAnterior: number
  /** Variación de los gastos frente al mes anterior (null si el anterior no tuvo gastos). */
  variacionPct: number | null
}

const SIN_CATEGORIA: Categoria = { id: '', nombre: 'Sin categoría', icono: '❔', orden: 999, archivada: true, tipo: 'gasto' }

const suma = (gs: Gasto[]) => gs.reduce((t, g) => t + g.importe_cent, 0)

function bloque(movs: Gasto[], porId: Map<string, Categoria>): Bloque {
  const grupos = new Map<string, Gasto[]>()
  for (const g of movs) {
    const clave = porId.has(g.categoria_id) ? g.categoria_id : ''
    grupos.set(clave, [...(grupos.get(clave) ?? []), g])
  }
  const total = suma(movs)
  const porCategoria = [...grupos]
    .map(([id, gs]) => {
      const t = suma(gs)
      return { categoria: porId.get(id) ?? SIN_CATEGORIA, total: t, pct: total ? Math.round((t / total) * 100) : 0, gastos: gs }
    })
    .filter((f) => f.total > 0)
    .sort((a, b) => b.total - a.total || a.categoria.orden - b.categoria.orden)
  return { total, porCategoria }
}

/** Resumen de un mes: ingresos, gastos, ahorro, variación de gastos y reparto por categoría (de mayor a menor). */
export function resumenMes(movs: Gasto[], movsAnterior: Gasto[], categorias: Categoria[]): Resumen {
  const porId = new Map(categorias.map((c) => [c.id, c]))
  const esIngreso = (g: Gasto) => porId.get(g.categoria_id)?.tipo === 'ingreso'
  const gastos = bloque(movs.filter((g) => !esIngreso(g)), porId)
  const ingresos = bloque(movs.filter(esIngreso), porId)
  const totalAnterior = suma(movsAnterior.filter((g) => !esIngreso(g)))
  const variacionPct = totalAnterior ? Math.round(((gastos.total - totalAnterior) / totalAnterior) * 100) : null
  return { gastos, ingresos, ahorro: ingresos.total - gastos.total, totalAnterior, variacionPct }
}
