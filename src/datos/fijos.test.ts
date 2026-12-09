import { describe, expect, it, vi } from 'vitest'
import { aplicarFijos, pendientesDeFijos } from './fijos'
import type { Almacen, Fijo } from './tipos'

const fijo = (p: Partial<Fijo> = {}): Fijo => ({
  id: 'f1', categoria_id: 'c1', nombre: 'Alquiler', importe_cent: 50000, dia: 5, activo: true, ultimo_mes: '2026-10-01', ...p,
})
const hoy = new Date(2026, 10, 21) // 21 nov 2026

describe('pendientesDeFijos', () => {
  it('toca el día 5 de noviembre', () => {
    expect(pendientesDeFijos([fijo()], hoy)).toEqual([{ fijo: fijo(), fecha: '2026-11-05', fijo_mes: '2026-11-01' }])
  })
  it('si el día aún no ha llegado, no se apunta', () => {
    expect(pendientesDeFijos([fijo({ dia: 25 })], hoy)).toEqual([])
  })
  it('el día 31 en febrero cae el 28', () => {
    const r = pendientesDeFijos([fijo({ dia: 31, ultimo_mes: '2027-01-01' })], new Date(2027, 1, 28))
    expect(r.map((p) => p.fecha)).toEqual(['2027-02-28'])
  })
  it('recupera los meses sin abrir la app, como mucho 12', () => {
    const r = pendientesDeFijos([fijo({ ultimo_mes: '2024-01-01' })], hoy)
    expect(r).toHaveLength(12)
    expect(r[0].fecha).toBe('2025-12-05')
    expect(r.at(-1)!.fecha).toBe('2026-11-05')
  })
  it('pausado o ya apuntado este mes → nada', () => {
    expect(pendientesDeFijos([fijo({ activo: false }), fijo({ ultimo_mes: '2026-11-01' })], hoy)).toEqual([])
  })
})

describe('aplicarFijos', () => {
  it('apunta lo pendiente y luego avanza ultimo_mes (borrar un apunte no lo recrea)', async () => {
    const orden: string[] = []
    const almacen = {
      listarFijos: vi.fn(async () => [fijo({ ultimo_mes: '2026-09-01' })]),
      apuntarFijo: vi.fn(async (_f: Fijo, fecha: string) => void orden.push(`apuntar ${fecha}`)),
      marcarFijo: vi.fn(async (_id: string, mes: string) => void orden.push(`marcar ${mes}`)),
    } as unknown as Almacen
    expect(await aplicarFijos(almacen, hoy)).toBe(2)
    expect(orden).toEqual(['apuntar 2026-10-05', 'apuntar 2026-11-05', 'marcar 2026-11-01'])
  })
  it('si falla un apunte no avanza ese fijo (se reintenta la próxima vez)', async () => {
    const almacen = {
      listarFijos: vi.fn(async () => [fijo()]),
      apuntarFijo: vi.fn(async () => {
        throw new Error('red')
      }),
      marcarFijo: vi.fn(),
    } as unknown as Almacen
    await expect(aplicarFijos(almacen, hoy)).rejects.toThrow()
    expect(almacen.marcarFijo).not.toHaveBeenCalled()
  })
})
