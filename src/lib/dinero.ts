// Importes siempre en céntimos enteros (nunca coma flotante en la base de datos).
export const MAX_CENT = 100_000_000

/**
 * Texto escrito por la persona → céntimos, o null si no es un importe válido (> 0 y ≤ MAX_CENT).
 * Acepta coma o punto decimal (máx. 2 decimales) y separador de miles en grupos de 3.
 * Lo ambiguo («1,234» o «1.234») se rechaza en vez de adivinar.
 */
export function parsearImporte(texto: string): number | null {
  const t = texto.replace(/\s/g, '')
  if (!/^[\d.,]+$/.test(t)) return null
  const ultima = Math.max(t.lastIndexOf(','), t.lastIndexOf('.'))
  let entera = t
  let decimales = ''
  if (ultima >= 0) {
    const sep = t[ultima]
    const otro = sep === ',' ? '.' : ','
    const veces = t.split(sep).length - 1
    const cola = t.slice(ultima + 1)
    const esDecimal = t.includes(otro) || (veces === 1 && cola.length <= 2)
    if (esDecimal) {
      if (cola.length === 0 || cola.length > 2 || t.slice(0, ultima).includes(sep)) return null
      entera = t.slice(0, ultima)
      decimales = cola
      if (t.includes(otro)) {
        if (!/^\d{1,3}(?:[.,]\d{3})*$/.test(entera) || entera.includes(sep)) return null
        entera = entera.replaceAll(otro, '')
      }
    } else {
      // Solo separadores de miles, varios y en grupos de 3 («1.234.567»).
      if (veces < 2 || !/^\d{1,3}(?:[.,]\d{3})+$/.test(t)) return null
      entera = t.replaceAll(sep, '')
    }
  }
  if (!/^\d*$/.test(entera) || (entera === '' && decimales === '')) return null
  const cent = Number(entera || '0') * 100 + Number(decimales.padEnd(2, '0'))
  return Number.isSafeInteger(cent) && cent > 0 && cent <= MAX_CENT ? cent : null
}

const formato = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR', useGrouping: 'always' } as unknown as Intl.NumberFormatOptions)

export function formatearImporte(cent: number): string {
  return formato.format(cent / 100)
}
