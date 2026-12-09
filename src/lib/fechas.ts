// Fechas AAAA-MM-DD siempre en hora local (nunca toISOString, que pasa a UTC y cambia el día).
const dos = (n: number) => String(n).padStart(2, '0')

export function aTexto(d: Date): string {
  return `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`
}

export function hoyLocal(ahora = new Date()): string {
  return aTexto(ahora)
}

export function ayerLocal(ahora = new Date()): string {
  return aTexto(new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate() - 1))
}

/** Mes 1–12. `hasta` es exclusivo (primer día del mes siguiente). */
export function rangoMes(anio: number, mes: number): { desde: string; hasta: string } {
  return { desde: aTexto(new Date(anio, mes - 1, 1)), hasta: aTexto(new Date(anio, mes, 1)) }
}

export function mesAnterior(anio: number, mes: number): { anio: number; mes: number } {
  return mes === 1 ? { anio: anio - 1, mes: 12 } : { anio, mes: mes - 1 }
}

export function mesSiguiente(anio: number, mes: number): { anio: number; mes: number } {
  return mes === 12 ? { anio: anio + 1, mes: 1 } : { anio, mes: mes + 1 }
}

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']

export function nombreMes(mes: number): string {
  return MESES[mes - 1]
}

/** «21 nov» para listas. */
export function fechaCorta(texto: string): string {
  const [, m, d] = texto.split('-').map(Number)
  return `${d} ${MESES[m - 1].slice(0, 3)}`
}
