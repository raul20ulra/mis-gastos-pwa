import type { Categoria, Gasto } from '../../datos/tipos'

// Un texto que empieza por = + - @ (o tab / retorno) Excel lo ejecutaría como fórmula: se le antepone '.
function celda(v: string): string {
  let s = /^[=+\-@\t\r]/.test(v) ? `'${v}` : v
  if (/[;"\r\n]/.test(s)) s = `"${s.replaceAll('"', '""')}"`
  return s
}

const importe = (cent: number) => `${Math.trunc(cent / 100)},${String(cent % 100).padStart(2, '0')}`

export function aCsv(gastos: Gasto[], categorias: Categoria[]): string {
  const porId = new Map(categorias.map((c) => [c.id, c]))
  const filas = gastos.map((g) => {
    const c = porId.get(g.categoria_id)
    return [
      g.fecha,
      c?.tipo ?? 'gasto',
      celda(c?.nombre ?? 'Sin categoría'),
      importe(g.importe_cent),
      celda(g.nota ?? ''),
      g.fijo_id ? 'sí' : 'no',
    ].join(';')
  })
  return '﻿' + ['fecha;tipo;categoria;importe;nota;fijo', ...filas].map((l) => l + '\r\n').join('')
}

/** Descarga local (Blob), sin pasar por ningún servidor. */
export function descargarCsv(texto: string, nombre: string): void {
  const url = URL.createObjectURL(new Blob([texto], { type: 'text/csv;charset=utf-8' }))
  const a = Object.assign(document.createElement('a'), { href: url, download: nombre })
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
