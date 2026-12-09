import { beforeEach, describe, expect, it, vi } from 'vitest'

// Constructor de consultas simulado: cada cadena termina devolviendo `respuesta`.
const bd = vi.hoisted(() => {
  const llamadas: { metodo: string; args: unknown[] }[] = []
  const estado = { respuesta: { data: null as unknown, error: null as unknown } }
  const q: Record<string, unknown> = {}
  for (const m of ['select', 'insert', 'update', 'delete', 'upsert', 'eq', 'gte', 'lt', 'order', 'single'])
    q[m] = (...args: unknown[]) => (llamadas.push({ metodo: m, args }), q)
  q.then = (ok: (v: unknown) => unknown) => Promise.resolve(estado.respuesta).then(ok)
  return { llamadas, estado, from: vi.fn(() => q) }
})
vi.mock('../lib/supabase', () => ({ supabase: { from: bd.from } }))

import { almacenSupabase } from './supabase'

const gasto = { categoria_id: '00000000-0000-4000-8000-000000000001', importe_cent: 2350, fecha: '2026-11-21', nota: 'pan' }

beforeEach(() => {
  bd.llamadas.length = 0
  bd.estado.respuesta = { data: null, error: null }
})

describe('almacenSupabase', () => {
  it('crearGasto inserta lo validado (sin user_id: lo pone la base)', async () => {
    bd.estado.respuesta = { data: { id: 'g1', ...gasto }, error: null }
    await expect(almacenSupabase.crearGasto(gasto)).resolves.toMatchObject({ id: 'g1' })
    expect(bd.from).toHaveBeenCalledWith('gastos')
    const insert = bd.llamadas.find((l) => l.metodo === 'insert')!
    expect(insert.args[0]).toEqual(gasto)
  })

  it('un gasto no válido no llega a la base', async () => {
    await expect(almacenSupabase.crearGasto({ ...gasto, importe_cent: 0 })).rejects.toThrow('No se pudo guardar el gasto')
    expect(bd.llamadas.find((l) => l.metodo === 'insert')).toBeUndefined()
  })

  it('un error de la base se muestra genérico', async () => {
    bd.estado.respuesta = { data: null, error: { message: 'violates row-level security policy' } }
    await expect(almacenSupabase.gastosEntre('2026-11-01', '2026-12-01')).rejects.toThrow(/^No se pudieron cargar los gastos$/)
  })

  it('gastosEntre filtra por fecha con hasta exclusivo', async () => {
    bd.estado.respuesta = { data: [], error: null }
    await almacenSupabase.gastosEntre('2026-11-01', '2026-12-01')
    expect(bd.llamadas).toContainEqual({ metodo: 'gte', args: ['fecha', '2026-11-01'] })
    expect(bd.llamadas).toContainEqual({ metodo: 'lt', args: ['fecha', '2026-12-01'] })
  })

  it('sembrarCategorias con 0 categorías inserta las 12 iniciales', async () => {
    bd.estado.respuesta = { data: [], error: null }
    await almacenSupabase.sembrarCategorias()
    const up = bd.llamadas.find((l) => l.metodo === 'upsert')!
    expect((up.args[0] as unknown[]).length).toBe(12)
  })

  it('quien ya tiene categorías de gasto recibe solo las 3 de ingreso', async () => {
    bd.estado.respuesta = { data: [{ id: 'x', nombre: 'Súper', icono: '', orden: 0, archivada: false, tipo: 'gasto' }], error: null }
    await almacenSupabase.sembrarCategorias()
    const up = bd.llamadas.find((l) => l.metodo === 'upsert')!
    expect((up.args[0] as { tipo: string }[]).map((c) => c.tipo)).toEqual(['ingreso', 'ingreso', 'ingreso'])
  })

  it('apuntarFijo no duplica: upsert por (fijo_id, fijo_mes) ignorando repetidos', async () => {
    const f = { id: 'f1', categoria_id: gasto.categoria_id, nombre: 'Alquiler', importe_cent: 50000, dia: 5, activo: true, ultimo_mes: '2026-10-01' }
    await almacenSupabase.apuntarFijo(f, '2026-11-05', '2026-11-01')
    const up = bd.llamadas.find((l) => l.metodo === 'upsert')!
    expect(up.args[0]).toEqual({ categoria_id: f.categoria_id, importe_cent: 50000, fecha: '2026-11-05', nota: 'Alquiler', fijo_id: 'f1', fijo_mes: '2026-11-01' })
    expect(up.args[1]).toEqual({ onConflict: 'fijo_id,fijo_mes', ignoreDuplicates: true })
  })
})
