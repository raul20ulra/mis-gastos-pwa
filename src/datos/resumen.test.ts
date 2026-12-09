import { describe, expect, it } from 'vitest'
import { resumenMes } from './resumen'
import type { Categoria, Gasto } from './tipos'

const cat = (id: string, tipo: 'gasto' | 'ingreso' = 'gasto', archivada = false): Categoria => ({ id, nombre: id, icono: '', orden: 0, archivada, tipo })
let n = 0
const g = (categoria_id: string, importe_cent: number): Gasto => ({ id: String(n++), categoria_id, importe_cent, fecha: '2026-11-01', nota: null, fijo_id: null })

describe('resumenMes', () => {
  const cats = [cat('super'), cat('bares'), cat('viejo', 'gasto', true), cat('vacia'), cat('sueldo', 'ingreso'), cat('rsa', 'ingreso')]
  it('separa gastos e ingresos; % y orden por importe; incluye archivadas con movimientos', () => {
    const r = resumenMes([g('super', 1000), g('bares', 2000), g('super', 1000), g('viejo', 1000), g('sueldo', 9000), g('rsa', 1000)], [g('super', 4000)], cats)
    expect(r.gastos.total).toBe(5000)
    expect(r.ingresos.total).toBe(10000)
    expect(r.ahorro).toBe(5000)
    expect(r.totalAnterior).toBe(4000)
    expect(r.variacionPct).toBe(25)
    expect(r.gastos.porCategoria.map((f) => [f.categoria.id, f.total, f.pct])).toEqual([
      ['super', 2000, 40],
      ['bares', 2000, 40],
      ['viejo', 1000, 20],
    ])
    expect(r.ingresos.porCategoria.map((f) => [f.categoria.id, f.pct])).toEqual([
      ['sueldo', 90],
      ['rsa', 10],
    ])
  })
  it('la variación compara solo gastos; ingresos del mes anterior no cuentan', () => {
    const r = resumenMes([g('super', 100)], [g('sueldo', 5000)], cats)
    expect(r.variacionPct).toBeNull()
  })
  it('ahorro negativo si se gasta más de lo que entra', () => {
    expect(resumenMes([g('super', 300), g('sueldo', 100)], [], cats).ahorro).toBe(-200)
  })
  it('mes vacío → todo 0 y sin filas', () => {
    const r = resumenMes([], [g('super', 100)], cats)
    expect(r).toMatchObject({ ahorro: 0, variacionPct: -100, gastos: { total: 0, porCategoria: [] }, ingresos: { total: 0, porCategoria: [] } })
  })
  it('movimiento con categoría desconocida → «Sin categoría» como gasto, no se pierde', () => {
    const r = resumenMes([g('borrada', 300)], [], cats)
    expect(r.gastos.total).toBe(300)
    expect(r.gastos.porCategoria[0].categoria.nombre).toBe('Sin categoría')
  })
})
