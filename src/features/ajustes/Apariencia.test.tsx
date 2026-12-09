import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { leerTema } from '../../lib/tema'
import { Apariencia } from './Apariencia'

describe('Apariencia', () => {
  beforeEach(() => {
    localStorage.clear()
    delete document.documentElement.dataset.tono
    delete document.documentElement.dataset.modo
  })

  it('por defecto: Cielo y Automático', () => {
    render(<Apariencia />)
    expect(screen.getByRole('radio', { name: 'Cielo' })).toBeChecked()
    expect(screen.getByRole('button', { name: 'Automático' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('cambiar el tono y el modo los aplica y los recuerda', async () => {
    render(<Apariencia />)
    await userEvent.click(screen.getByRole('radio', { name: 'Lavanda' }))
    await userEvent.click(screen.getByRole('button', { name: 'Oscuro' }))
    expect(document.documentElement.dataset.tono).toBe('lavanda')
    expect(document.documentElement.dataset.modo).toBe('oscuro')
    expect(leerTema()).toEqual({ tono: 'lavanda', modo: 'oscuro' })
  })

  it('un valor guardado roto vuelve al tema inicial', () => {
    localStorage.setItem('fz:tema', '{"tono":"<script>","modo":7}')
    expect(leerTema()).toEqual({ tono: 'cielo', modo: 'auto' })
    localStorage.setItem('fz:tema', 'no es json')
    expect(leerTema()).toEqual({ tono: 'cielo', modo: 'auto' })
  })
})
