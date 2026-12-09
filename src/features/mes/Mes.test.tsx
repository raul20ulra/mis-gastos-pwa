import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { AlmacenContexto } from '../../datos/contexto'
import type { Almacen, Categoria, Fijo, Gasto } from '../../datos/tipos'
import { Mes } from './Mes'

const cats: Categoria[] = [
  { id: 'c1', nombre: 'Supermercado', icono: '🛒', orden: 0, archivada: false, tipo: 'gasto' },
  { id: 'c2', nombre: 'Ocio', icono: '🎉', orden: 1, archivada: false, tipo: 'gasto' },
  { id: 'c3', nombre: 'Sueldo', icono: '💼', orden: 2, archivada: false, tipo: 'ingreso' },
]
const g = (id: string, categoria_id: string, importe_cent: number, fecha: string, fijo_id: string | null = null): Gasto => ({
  id, categoria_id, importe_cent, fecha, nota: null, fijo_id,
})
const nov = [g('a', 'c2', 1000, '2026-11-02'), g('b', 'c1', 3000, '2026-11-05', 'f1'), g('c', 'c1', 1000, '2026-11-20'), g('s', 'c3', 10000, '2026-11-01')]
const oct = [g('d', 'c1', 4000, '2026-10-10'), g('e', 'c3', 9999, '2026-10-01')]
const fijos: Fijo[] = [
  { id: 'f1', categoria_id: 'c1', nombre: 'Alquiler', importe_cent: 50000, dia: 5, activo: true, ultimo_mes: '2026-11-01' },
  { id: 'f2', categoria_id: 'c3', nombre: 'Nómina', importe_cent: 145000, dia: 1, activo: true, ultimo_mes: '2026-11-01' },
  { id: 'f3', categoria_id: 'c2', nombre: 'Pausado', importe_cent: 999, dia: 1, activo: false, ultimo_mes: '2026-11-01' },
]

function montar() {
  const almacen = {
    gastosEntre: vi.fn(async (desde: string) => (desde === '2026-11-01' ? nov : desde === '2026-10-01' ? oct : [])),
    listarFijos: vi.fn(async () => fijos),
    actualizarGasto: vi.fn(async (id: string, x: Gasto) => ({ ...x, id })),
    borrarGasto: vi.fn(async () => {}),
  } as unknown as Almacen
  render(
    <AlmacenContexto.Provider value={almacen}>
      <Mes categorias={cats} hoy={new Date(2026, 10, 21)} />
    </AlmacenContexto.Provider>,
  )
  return almacen
}

const norm = (s: string | null) => (s ?? '').replace(/\s/g, ' ')

describe('Mes', () => {
  it('ingresos, gastos, ahorro, variación de gastos y categorías de mayor a menor', async () => {
    montar()
    expect(await screen.findByRole('heading', { name: /noviembre 2026/i })).toBeInTheDocument()
    expect(norm((await screen.findByTestId('total')).textContent)).toContain('50,00 €')
    expect(norm(screen.getByTestId('ingresos').textContent)).toContain('100,00 €')
    expect(norm(screen.getByTestId('ahorro').textContent)).toContain('50,00 €')
    expect(screen.getByText(/▲ 25 % frente a octubre/)).toBeInTheDocument()
    const filas = within(screen.getByRole('list', { name: 'Gastos por categoría' }))
      .getAllByRole('listitem')
      .map((li) => norm(li.textContent))
    expect(filas[0]).toMatch(/Supermercado.*40,00 €.*80 %/)
    expect(filas[1]).toMatch(/Ocio.*10,00 €.*20 %/)
    expect(within(screen.getByRole('list', { name: 'Ingresos por categoría' })).getAllByRole('listitem')[0]).toHaveTextContent(/Sueldo/)
  })

  it('muestra cuánto suman los fijos activos al mes', async () => {
    montar()
    expect(norm((await screen.findByTestId('fijos')).textContent)).toMatch(/500,00 €.*gastos.*1\.450,00 €.*ingresos/)
  })

  it('los movimientos de un fijo llevan 🔁', async () => {
    montar()
    await userEvent.click(await screen.findByRole('button', { name: /Supermercado/ }))
    const lista = screen.getByRole('list', { name: 'Movimientos de Supermercado' })
    const botones = within(lista).getAllByRole('button')
    expect(botones.filter((b) => b.textContent?.includes('🔁')).map((b) => norm(b.textContent))).toEqual([expect.stringContaining('30,00 €')])
  })

  it('no deja pasar del mes actual; sí ir al anterior', async () => {
    montar()
    await screen.findByTestId('total')
    expect(screen.getByRole('button', { name: 'Mes siguiente' })).toBeDisabled()
    await userEvent.click(screen.getByRole('button', { name: 'Mes anterior' }))
    expect(await screen.findByRole('heading', { name: /octubre 2026/i })).toBeInTheDocument()
    expect(await screen.findByText(/Sin datos del mes anterior/)).toBeInTheDocument()
  })

  it('tocar una categoría muestra sus movimientos; tocar uno permite borrarlo con confirmación', async () => {
    const almacen = montar()
    await userEvent.click(await screen.findByRole('button', { name: /Supermercado/ }))
    const lista = screen.getByRole('list', { name: 'Movimientos de Supermercado' })
    expect(within(lista).getAllByRole('button')).toHaveLength(2)
    await userEvent.click(within(lista).getAllByRole('button')[0])
    const hoja = screen.getByRole('dialog')
    await userEvent.click(within(hoja).getByRole('button', { name: 'Borrar' }))
    expect(almacen.borrarGasto).not.toHaveBeenCalled()
    const t = Date.now()
    const reloj = vi.spyOn(Date, 'now').mockReturnValue(t + 1000) // confirma con calma, no de un doble toque
    await userEvent.click(within(hoja).getByRole('button', { name: '¿Seguro? Borrar' }))
    reloj.mockRestore()
    expect(almacen.borrarGasto).toHaveBeenCalledTimes(1)
  })

  it('un doble toque en «Borrar» no se salta la confirmación', async () => {
    const almacen = montar()
    await userEvent.click(await screen.findByRole('button', { name: /Supermercado/ }))
    await userEvent.click(within(screen.getByRole('list', { name: 'Movimientos de Supermercado' })).getAllByRole('button')[0])
    await userEvent.dblClick(within(screen.getByRole('dialog')).getByRole('button', { name: 'Borrar' }))
    expect(almacen.borrarGasto).not.toHaveBeenCalled()
  })
})
