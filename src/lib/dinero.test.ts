import { describe, expect, it } from 'vitest'
import { formatearImporte, MAX_CENT, parsearImporte } from './dinero'

describe('parsearImporte', () => {
  it.each([
    ['23,5', 2350],
    ['23.50', 2350],
    [' 1.234,56 ', 123456],
    ['1,234.56', 123456],
    [',5', 50],
    ['7', 700],
    ['0,01', 1],
    ['1000000', 100000000],
    ['0,1', 10],
    ['19,99', 1999],
  ])('%s → %i céntimos', (texto, cent) => expect(parsearImporte(texto)).toBe(cent))

  it.each(['0', '0,00', '', 'abc', '1,234', '2,345,6', '-5', '1e3', '1000000,01', '3,456'])(
    '%s → null',
    (texto) => expect(parsearImporte(texto)).toBeNull(),
  )

  it('el máximo es 100 000 000 céntimos', () => expect(MAX_CENT).toBe(100_000_000))
})

describe('formatearImporte', () => {
  it('23,50 €', () => expect(formatearImporte(2350).replace(/\s/g, ' ')).toBe('23,50 €'))
  it('miles con separador', () => expect(formatearImporte(123456).replace(/\s/g, ' ')).toBe('1234,56 €'.replace('1234', '1.234')))
})
