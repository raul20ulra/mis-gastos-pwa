import { describe, expect, it } from 'vitest'
import { ayerLocal, hoyLocal, mesAnterior, nombreMes, rangoMes } from './fechas'

describe('fechas locales', () => {
  it('a las 23:59 del último día sigue siendo ese día', () =>
    expect(hoyLocal(new Date(2026, 10, 30, 23, 59))).toBe('2026-11-30'))
  it('a las 00:30 es el día nuevo', () => expect(hoyLocal(new Date(2026, 11, 1, 0, 30))).toBe('2026-12-01'))
  it('ayer cruza el mes y el año', () => expect(ayerLocal(new Date(2027, 0, 1, 9))).toBe('2026-12-31'))
  it('rango de diciembre (hasta exclusivo)', () =>
    expect(rangoMes(2026, 12)).toEqual({ desde: '2026-12-01', hasta: '2027-01-01' }))
  it('rango de febrero', () => expect(rangoMes(2027, 2)).toEqual({ desde: '2027-02-01', hasta: '2027-03-01' }))
  it('mes anterior a enero', () => expect(mesAnterior(2027, 1)).toEqual({ anio: 2026, mes: 12 }))
  it('nombre del mes en español', () => expect(nombreMes(10)).toBe('octubre'))
})
