import { describe, expect, it } from 'vitest'
import { crearAlmacenDemo } from './demo'

describe('almacén demo (memoria, datos ficticios)', () => {
  const hoy = new Date(2026, 10, 21)
  it('trae categorías y gastos de este mes y del anterior', async () => {
    const a = crearAlmacenDemo(hoy)
    expect((await a.listarCategorias()).length).toBe(12)
    expect((await a.listarFijos()).length).toBeGreaterThan(0)
    expect((await a.gastosEntre('2026-11-01', '2026-12-01')).length).toBeGreaterThan(5)
    expect((await a.gastosEntre('2026-10-01', '2026-11-01')).length).toBeGreaterThan(5)
  })
  it('crear, editar y borrar', async () => {
    const a = crearAlmacenDemo(hoy)
    const [c] = await a.listarCategorias()
    const g = await a.crearGasto({ categoria_id: c.id, importe_cent: 100, fecha: '2026-11-21', nota: null })
    await a.actualizarGasto(g.id, { ...g, importe_cent: 200 })
    expect((await a.todosLosGastos()).find((x) => x.id === g.id)?.importe_cent).toBe(200)
    await a.borrarGasto(g.id)
    expect((await a.todosLosGastos()).find((x) => x.id === g.id)).toBeUndefined()
  })
  it('valida igual que el real', async () => {
    const a = crearAlmacenDemo(hoy)
    const [c] = await a.listarCategorias()
    await expect(a.crearGasto({ categoria_id: c.id, importe_cent: 0, fecha: '2026-11-21', nota: null })).rejects.toThrow()
  })
})
