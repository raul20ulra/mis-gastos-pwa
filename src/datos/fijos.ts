import { aTexto } from '../lib/fechas'
import type { Almacen, Fijo } from './tipos'

export type Pendiente = { fijo: Fijo; fecha: string; fijo_mes: string }

const MAX_MESES = 12 // si llevas mucho sin abrir la app, como mucho se recupera un año

/** Movimientos de fijos que ya tocaban y aún no se han apuntado (pura, sin efectos). */
export function pendientesDeFijos(fijos: Fijo[], hoy = new Date()): Pendiente[] {
  const hoyTxt = aTexto(hoy)
  const limite = new Date(hoy.getFullYear(), hoy.getMonth() - (MAX_MESES - 1), 1)
  const fuera: Pendiente[] = []
  for (const f of fijos) {
    if (!f.activo) continue
    const [a, m] = f.ultimo_mes.split('-').map(Number)
    let mes = new Date(a, m, 1) // el mes siguiente al último apuntado
    if (mes < limite) mes = limite
    while (mes <= hoy) {
      const ultimoDia = new Date(mes.getFullYear(), mes.getMonth() + 1, 0).getDate()
      const fecha = aTexto(new Date(mes.getFullYear(), mes.getMonth(), Math.min(f.dia, ultimoDia)))
      if (fecha > hoyTxt) break
      fuera.push({ fijo: f, fecha, fijo_mes: aTexto(mes) })
      mes = new Date(mes.getFullYear(), mes.getMonth() + 1, 1)
    }
  }
  return fuera
}

/**
 * Apunta los fijos pendientes y avanza `ultimo_mes` de cada uno (solo si todos sus apuntes fueron bien).
 * Devuelve cuántos movimientos se apuntaron. Es idempotente: la base impide duplicar (fijo_id, fijo_mes).
 */
export async function aplicarFijos(almacen: Almacen, hoy = new Date()): Promise<number> {
  const pendientes = pendientesDeFijos(await almacen.listarFijos(), hoy)
  const porFijo = new Map<string, Pendiente[]>()
  for (const p of pendientes) porFijo.set(p.fijo.id, [...(porFijo.get(p.fijo.id) ?? []), p])
  for (const [id, ps] of porFijo) {
    for (const p of ps) await almacen.apuntarFijo(p.fijo, p.fecha, p.fijo_mes)
    await almacen.marcarFijo(id, ps.at(-1)!.fijo_mes)
  }
  return pendientes.length
}
