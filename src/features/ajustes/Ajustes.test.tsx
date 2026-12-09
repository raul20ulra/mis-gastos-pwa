import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { AlmacenContexto } from '../../datos/contexto'
import type { Almacen, Categoria } from '../../datos/tipos'
import { Ajustes } from './Ajustes'

const cats: Categoria[] = [
  { id: 'c1', nombre: 'Supermercado', icono: '🛒', orden: 0, archivada: false, tipo: 'gasto' },
  { id: 'c2', nombre: 'Ocio', icono: '🎉', orden: 1, archivada: false, tipo: 'gasto' },
]

function montar(salir?: () => Promise<void>) {
  const almacen = {
    guardarCategoria: vi.fn(async (c: Categoria) => c),
    reordenar: vi.fn(async () => {}),
    archivarCategoria: vi.fn(async () => {}),
    todosLosGastos: vi.fn(async () => []),
    listarFijos: vi.fn(async () => []),
  } as unknown as Almacen
  const alCambiar = vi.fn()
  render(
    <AlmacenContexto.Provider value={almacen}>
      <Ajustes categorias={cats} alCambiar={alCambiar} salir={salir} />
    </AlmacenContexto.Provider>,
  )
  return { almacen, alCambiar }
}

describe('Ajustes', () => {
  it('bajar Supermercado reordena y avisa del cambio', async () => {
    const { almacen, alCambiar } = montar()
    await userEvent.click(screen.getByRole('button', { name: 'Bajar Supermercado' }))
    expect(almacen.reordenar).toHaveBeenCalledWith(['c2', 'c1'])
    expect(alCambiar).toHaveBeenCalled()
  })

  it('renombrar y archivar', async () => {
    const { almacen } = montar()
    const fila = screen.getByRole('listitem', { name: 'Ocio' })
    const nombre = within(fila).getByLabelText('Nombre')
    await userEvent.clear(nombre)
    await userEvent.type(nombre, 'Planes{Enter}')
    expect(almacen.guardarCategoria).toHaveBeenCalledWith({ id: 'c2', nombre: 'Planes', icono: '🎉', tipo: 'gasto' })
    await userEvent.click(within(fila).getByRole('button', { name: 'Archivar' }))
    expect(almacen.archivarCategoria).toHaveBeenCalledWith('c2', true)
  })

  it('nueva categoría', async () => {
    const { almacen } = montar()
    await userEvent.type(screen.getByLabelText('Nueva categoría'), 'Gimnasio')
    await userEvent.click(screen.getByRole('button', { name: 'Añadir' }))
    expect(almacen.guardarCategoria).toHaveBeenCalledWith({ nombre: 'Gimnasio', icono: '🏷️', tipo: 'gasto' })
    await userEvent.selectOptions(screen.getByLabelText('Tipo de la nueva categoría'), 'ingreso')
    await userEvent.type(screen.getByLabelText('Nueva categoría'), 'Alquiler de piso')
    await userEvent.click(screen.getByRole('button', { name: 'Añadir' }))
    expect(almacen.guardarCategoria).toHaveBeenLastCalledWith({ nombre: 'Alquiler de piso', icono: '🏷️', tipo: 'ingreso' })
  })

  it('cerrar sesión solo aparece si hay sesión', async () => {
    montar()
    expect(screen.queryByRole('button', { name: 'Cerrar sesión' })).toBeNull()
  })
})
