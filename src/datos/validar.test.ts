import { describe, expect, it } from 'vitest'
import { validarCategoria, validarFijo, validarGasto } from './validar'

const ok = { categoria_id: '00000000-0000-4000-8000-000000000001', importe_cent: 2350, fecha: '2026-11-21', nota: null }

describe('validarGasto', () => {
  it('válido; nota vacía → null', () => {
    expect(validarGasto({ ...ok, nota: '  ' })).toEqual({ ok: true, datos: { ...ok, nota: null } })
  })
  it.each([0, -1, 1.5, 100_000_001])('importe %s → error', (importe_cent) =>
    expect(validarGasto({ ...ok, importe_cent }).ok).toBe(false))
  it('fecha imposible → error', () => expect(validarGasto({ ...ok, fecha: '2026-02-30' }).ok).toBe(false))
  it('nota de 200 caracteres con emojis vale; 201 no', () => {
    expect(validarGasto({ ...ok, nota: '😀'.repeat(200) }).ok).toBe(true)
    expect(validarGasto({ ...ok, nota: '😀'.repeat(201) }).ok).toBe(false)
  })
  it('categoría que no es uuid → error', () => expect(validarGasto({ ...ok, categoria_id: 'x' }).ok).toBe(false))
})

describe('validarCategoria', () => {
  it('recorta espacios', () =>
    expect(validarCategoria({ nombre: '  Gym ', icono: '🏋️', tipo: 'gasto' })).toEqual({ ok: true, datos: { nombre: 'Gym', icono: '🏋️', tipo: 'gasto' } }))
  it('nombre vacío o de 41 → error', () => {
    expect(validarCategoria({ nombre: ' ', icono: '', tipo: 'gasto' }).ok).toBe(false)
    expect(validarCategoria({ nombre: 'a'.repeat(41), icono: '', tipo: 'gasto' }).ok).toBe(false)
  })
})

describe('validarFijo', () => {
  const f = { categoria_id: '00000000-0000-4000-8000-000000000001', nombre: ' Alquiler ', importe_cent: 50000, dia: 5, activo: true, ultimo_mes: '2026-10-01' }
  it('válido y recorta el nombre', () => expect(validarFijo(f)).toMatchObject({ ok: true, datos: { nombre: 'Alquiler' } }))
  it.each([0, 32, 1.5])('día %s → error', (dia) => expect(validarFijo({ ...f, dia }).ok).toBe(false))
  it('ultimo_mes tiene que ser día 1', () => expect(validarFijo({ ...f, ultimo_mes: '2026-10-02' }).ok).toBe(false))
  it('nombre vacío → error', () => expect(validarFijo({ ...f, nombre: '  ' }).ok).toBe(false))
})
