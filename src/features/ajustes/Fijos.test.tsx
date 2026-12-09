import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { AlmacenContexto } from '../../datos/contexto'
import type { Almacen, Categoria, Fijo } from '../../datos/tipos'
import { Fijos } from './Fijos'

const cats: Categoria[] = [
  { id: 'c1', nombre: 'Casa y facturas', icono: '🏠', orden: 0, archivada: false, tipo: 'gasto' },
  { id: 'c3', nombre: 'Sueldo', icono: '💼', orden: 1, archivada: false, tipo: 'ingreso' },
]
const alquiler: Fijo = { id: 'f1', categoria_id: 'c1', nombre: 'Alquiler', importe_cent: 50000, dia: 5, activo: true, ultimo_mes: '2026-11-01' }

function montar() {
  const almacen = {
    listarFijos: vi.fn(async () => [alquiler]),
    guardarFijo: vi.fn(async (f: Fijo) => ({ ...f, id: f.id ?? 'nuevo' })),
    borrarFijo: vi.fn(async () => {}),
  } as unknown as Almacen
  const alCambiar = vi.fn()
  render(
    <AlmacenContexto.Provider value={almacen}>
      <Fijos categorias={cats} hoy={new Date(2026, 10, 21)} alCambiar={alCambiar} />
    </AlmacenContexto.Provider>,
  )
  return { almacen, alCambiar }
}

describe('Fijos', () => {
  it('lista los fijos con día e importe', async () => {
    montar()
    const fila = await screen.findByRole('listitem', { name: 'Alquiler' })
    expect(fila.textContent?.replace(/\s/g, ' ')).toMatch(/día 5.*500,00 €/)
  })

  it('añadir uno incluyendo este mes → ultimo_mes = mes anterior y avisa para apuntarlo', async () => {
    const { almacen, alCambiar } = montar()
    await screen.findByRole('listitem', { name: 'Alquiler' })
    await userEvent.type(screen.getByLabelText('Nombre del fijo'), 'Netflix')
    await userEvent.type(screen.getByLabelText('Importe del fijo (€)'), '12,99')
    await userEvent.selectOptions(screen.getByLabelText('Categoría del fijo'), 'c1')
    await userEvent.clear(screen.getByLabelText('Día del mes'))
    await userEvent.type(screen.getByLabelText('Día del mes'), '15')
    await userEvent.click(screen.getByRole('button', { name: 'Añadir fijo' }))
    expect(almacen.guardarFijo).toHaveBeenCalledWith({
      categoria_id: 'c1', nombre: 'Netflix', importe_cent: 1299, dia: 15, activo: true, ultimo_mes: '2026-10-01',
    })
    expect(alCambiar).toHaveBeenCalled()
  })

  it('sin «Incluir este mes» → empieza el mes que viene', async () => {
    const { almacen } = montar()
    await screen.findByRole('listitem', { name: 'Alquiler' })
    await userEvent.type(screen.getByLabelText('Nombre del fijo'), 'Nómina')
    await userEvent.type(screen.getByLabelText('Importe del fijo (€)'), '1450')
    await userEvent.selectOptions(screen.getByLabelText('Categoría del fijo'), 'c3')
    await userEvent.click(screen.getByLabelText('Incluir este mes'))
    await userEvent.click(screen.getByRole('button', { name: 'Añadir fijo' }))
    expect(almacen.guardarFijo).toHaveBeenCalledWith(expect.objectContaining({ categoria_id: 'c3', ultimo_mes: '2026-11-01' }))
  })

  it('pausar y borrar (con confirmación)', async () => {
    const { almacen } = montar()
    const fila = await screen.findByRole('listitem', { name: 'Alquiler' })
    await userEvent.click(within(fila).getByRole('button', { name: 'Pausar' }))
    expect(almacen.guardarFijo).toHaveBeenCalledWith({ ...alquiler, activo: false })
    await userEvent.click(within(fila).getByRole('button', { name: 'Borrar' }))
    expect(almacen.borrarFijo).not.toHaveBeenCalled()
    await userEvent.click(within(fila).getByRole('button', { name: '¿Borrar?' }))
    expect(almacen.borrarFijo).toHaveBeenCalledWith('f1')
  })
})
