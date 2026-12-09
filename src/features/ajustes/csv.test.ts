import { describe, expect, it } from 'vitest'
import type { Categoria } from '../../datos/tipos'
import { aCsv } from './csv'

const cats: Categoria[] = [
  { id: 'c1', nombre: 'Súper', icono: '', orden: 0, archivada: false, tipo: 'gasto' },
  { id: 'c2', nombre: 'Sueldo', icono: '', orden: 1, archivada: false, tipo: 'ingreso' },
]
const g = (nota: string | null, categoria_id = 'c1', fijo_id: string | null = null) => ({ id: 'x', categoria_id, importe_cent: 2350, fecha: '2026-11-21', nota, fijo_id })

describe('aCsv', () => {
  it('BOM, cabecera y separador ;', () => {
    expect(aCsv([g('pan')], cats)).toBe('﻿fecha;tipo;categoria;importe;nota;fijo\r\n2026-11-21;gasto;Súper;23,50;pan;no\r\n')
  })
  it('comillas y punto y coma se escapan', () => {
    expect(aCsv([g('a;"b"')], cats)).toContain(';"a;""b"""')
  })
  it.each(['=1+1', '+3', '-2', '@SUM(A1)', '\tx', '\rx'])('neutraliza fórmulas: %s', (nota) => {
    const linea = aCsv([g(nota)], cats).split('\r\n')[1]
    expect(linea.split(';').slice(4, -1).join(';')).toMatch(/^"?'/)
  })
  it('ingreso y movimiento de un fijo', () => {
    expect(aCsv([g('Nómina', 'c2', 'f1')], cats).split('\r\n')[1]).toBe('2026-11-21;ingreso;Sueldo;23,50;Nómina;sí')
  })
  it('categoría desconocida y nota vacía', () => {
    expect(aCsv([g(null, 'zz')], cats).split('\r\n')[1]).toBe('2026-11-21;gasto;Sin categoría;23,50;;no')
  })
})
