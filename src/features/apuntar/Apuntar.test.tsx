import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { AlmacenContexto } from '../../datos/contexto'
import type { Almacen, Categoria } from '../../datos/tipos'
import { Apuntar } from './Apuntar'

const cats: Categoria[] = [
  { id: 'c1', nombre: 'Supermercado', icono: '🛒', orden: 0, archivada: false, tipo: 'gasto' },
  { id: 'c2', nombre: 'Viejo', icono: '', orden: 1, archivada: true, tipo: 'gasto' },
  { id: 'c3', nombre: 'Sueldo', icono: '💼', orden: 2, archivada: false, tipo: 'ingreso' },
]

function montar(ahora = () => new Date(2026, 10, 21, 10)) {
  let resolver: (v: unknown) => void = () => {}
  const almacen = {
    crearGasto: vi.fn(() => new Promise((r) => (resolver = r))),
    borrarGasto: vi.fn(async () => {}),
  } as unknown as Almacen
  render(
    <AlmacenContexto.Provider value={almacen}>
      <Apuntar categorias={cats} ahora={ahora} />
    </AlmacenContexto.Provider>,
  )
  return { almacen, resolver: (v: unknown) => resolver(v) }
}

const tecla = (t: string) => userEvent.click(screen.getByRole('button', { name: t }))

describe('Apuntar', () => {
  it('2,3 , 5 + Supermercado + Guardar → un solo gasto de 2350 céntimos aunque se pulse dos veces', async () => {
    const { almacen, resolver } = montar()
    for (const t of ['2', '3', 'coma', '5']) await tecla(t)
    expect(screen.getByTestId('importe')).toHaveTextContent('23,5')
    await userEvent.click(screen.getByRole('button', { name: /Supermercado/ }))
    const guardar = screen.getByRole('button', { name: 'Guardar' })
    await userEvent.dblClick(guardar)
    expect(almacen.crearGasto).toHaveBeenCalledTimes(1)
    expect(almacen.crearGasto).toHaveBeenCalledWith({ categoria_id: 'c1', importe_cent: 2350, fecha: '2026-11-21', nota: null })
    resolver({ id: 'g1' })
    expect(await screen.findByText(/Guardado/)).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Deshacer' }))
    expect(almacen.borrarGasto).toHaveBeenCalledWith('g1')
  })

  it('sin categoría o sin importe, Guardar está desactivado; las archivadas no salen', async () => {
    montar()
    expect(screen.getByRole('button', { name: 'Guardar' })).toBeDisabled()
    await tecla('5')
    expect(screen.getByRole('button', { name: 'Guardar' })).toBeDisabled()
    expect(screen.queryByRole('button', { name: /Viejo/ })).toBeNull()
  })

  it('no deja más de 2 decimales', async () => {
    montar()
    for (const t of ['1', 'coma', '2', '3', '4']) await tecla(t)
    expect(screen.getByTestId('importe')).toHaveTextContent('1,23')
  })

  it('app abierta antes de medianoche: el gasto de las 00:30 se guarda con el día nuevo', async () => {
    let reloj = new Date(2026, 10, 30, 23, 50)
    const { almacen } = montar(() => reloj)
    await tecla('5')
    await userEvent.click(screen.getByRole('button', { name: /Supermercado/ }))
    reloj = new Date(2026, 11, 1, 0, 30)
    await tecla('Guardar')
    expect(almacen.crearGasto).toHaveBeenCalledWith(expect.objectContaining({ fecha: '2026-12-01' }))
  })

  it('el teclado no deja pasar de 6 cifras enteras (máximo 999.999,99 €)', async () => {
    montar()
    for (const t of ['1', '2', '3', '4', '5', '6', '7']) await tecla(t)
    expect(screen.getByTestId('importe')).toHaveTextContent('123456')
    expect(screen.getByTestId('importe')).not.toHaveTextContent('1234567')
  })

  it('Gasto | Ingreso cambia las categorías y permite apuntar un ingreso', async () => {
    const { almacen, resolver } = montar()
    expect(screen.queryByRole('button', { name: /Sueldo/ })).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: /^Ingreso$/ }))
    expect(screen.queryByRole('button', { name: /Supermercado/ })).toBeNull()
    await tecla('9')
    await userEvent.click(screen.getByRole('button', { name: /Sueldo/ }))
    await tecla('Guardar')
    expect(almacen.crearGasto).toHaveBeenCalledWith(expect.objectContaining({ categoria_id: 'c3', importe_cent: 900 }))
    resolver({ id: 'g9' })
    expect(await screen.findByText(/Ingreso guardado/)).toBeInTheDocument()
  })

  it('«Ayer» cambia la fecha del gasto', async () => {
    const { almacen } = montar()
    await tecla('5')
    await userEvent.click(screen.getByRole('button', { name: /Supermercado/ }))
    await userEvent.click(screen.getByRole('button', { name: 'Ayer' }))
    await tecla('Guardar')
    expect(almacen.crearGasto).toHaveBeenCalledWith(expect.objectContaining({ fecha: '2026-11-20' }))
  })
})
