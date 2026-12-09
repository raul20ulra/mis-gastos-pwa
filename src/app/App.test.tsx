import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { crearAlmacenDemo } from '../datos/demo'
import { App } from './App'

describe('App', () => {
  it('al abrir apunta los fijos que tocaban y lo avisa', async () => {
    const almacen = crearAlmacenDemo(new Date())
    const antes = (await almacen.todosLosGastos()).filter((g) => g.fijo_id).length
    render(<App almacen={almacen} demo />)
    expect(await screen.findByText(/🔁 Apuntado/)).toBeInTheDocument()
    const despues = (await almacen.todosLosGastos()).filter((g) => g.fijo_id).length
    expect(despues).toBeGreaterThan(antes)
  })
})
