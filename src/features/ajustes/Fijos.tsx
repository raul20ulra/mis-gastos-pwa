import { useCallback, useEffect, useRef, useState } from 'react'
import { boton, campo, foco, MensajeError, tarjeta } from '../../app/ui'
import { useAlmacen } from '../../datos/contexto'
import type { Categoria, Fijo } from '../../datos/tipos'
import { formatearImporte, parsearImporte } from '../../lib/dinero'
import { aTexto } from '../../lib/fechas'

type Props = { categorias: Categoria[]; alCambiar: () => void; hoy?: Date }

const pequeno = `min-h-11 rounded-s px-2 text-sm text-tinta-2 hover:text-tinta ${foco}`

/** Gastos e ingresos que se repiten cada mes: la app los apunta sola el día indicado. */
export function Fijos({ categorias, alCambiar, hoy = new Date() }: Props) {
  const almacen = useAlmacen()
  const [fijos, setFijos] = useState<Fijo[] | null>(null)
  const [error, setError] = useState('')
  const [confirmar, setConfirmar] = useState<string | null>(null)
  const [nombre, setNombre] = useState('')
  const [importe, setImporte] = useState('')
  const [categoria, setCategoria] = useState('')
  const [dia, setDia] = useState(String(hoy.getDate()))
  const [incluir, setIncluir] = useState(true)
  const bloqueo = useRef(false)

  const cargar = useCallback(() => {
    almacen
      .listarFijos()
      .then(setFijos)
      .catch((e) => setError(e instanceof Error ? e.message : 'No se pudieron cargar los fijos'))
  }, [almacen])
  useEffect(cargar, [cargar])

  async function hacer(accion: () => Promise<unknown>) {
    if (bloqueo.current) return false
    bloqueo.current = true
    setError('')
    try {
      await accion()
      cargar()
      alCambiar()
      return true
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo guardar el fijo')
      return false
    } finally {
      bloqueo.current = false
    }
  }

  const porId = new Map(categorias.map((c) => [c.id, c]))
  const cent = parsearImporte(importe)
  const diaNum = Number(dia)
  const valido = nombre.trim() && cent !== null && categoria && Number.isInteger(diaNum) && diaNum >= 1 && diaNum <= 31
  const activas = categorias.filter((c) => !c.archivada)

  return (
    <div className={tarjeta}>
      <h2 className="text-[17px] font-semibold text-tinta">🔁 Fijos mensuales</h2>
      <p className="mt-1 text-xs text-tinta-2">
        Se apuntan solos cada mes el día indicado (si el mes es más corto, el último día). Para cambiar el importe de un mes concreto, edítalo en «Mes».
      </p>
      <MensajeError texto={error} />

      {fijos && fijos.length > 0 && (
        <ul className="mt-3 flex flex-col gap-2">
          {fijos.map((f) => {
            const c = porId.get(f.categoria_id)
            return (
              <li key={f.id} aria-label={f.nombre} className={`flex flex-wrap items-center gap-x-2 border-b border-linea pb-2 last:border-0 ${f.activo ? '' : 'opacity-60'}`}>
                <span className="min-w-0 flex-1 text-tinta">
                  <span aria-hidden="true">{c?.icono} </span>
                  {f.nombre}
                  <span className="block text-xs text-tinta-2">
                    {c?.tipo === 'ingreso' ? 'Ingreso' : 'Gasto'} · día {f.dia} · {formatearImporte(f.importe_cent)}
                    {f.activo ? '' : ' · en pausa'}
                  </span>
                </span>
                <button type="button" className={pequeno} onClick={() => void hacer(() => almacen.guardarFijo({ ...f, activo: !f.activo }))}>
                  {f.activo ? 'Pausar' : 'Reanudar'}
                </button>
                <button
                  type="button"
                  className={`${pequeno} ${confirmar === f.id ? 'font-semibold text-error hover:text-error' : ''}`}
                  onClick={() => (confirmar === f.id ? void hacer(() => almacen.borrarFijo(f.id)) : setConfirmar(f.id))}
                >
                  {confirmar === f.id ? '¿Borrar?' : 'Borrar'}
                </button>
              </li>
            )
          })}
        </ul>
      )}

      <form
        className="mt-4 grid grid-cols-2 gap-2"
        onSubmit={async (e) => {
          e.preventDefault()
          if (!valido) return
          const mesActual = new Date(hoy.getFullYear(), hoy.getMonth(), 1)
          const ultimo = incluir ? new Date(hoy.getFullYear(), hoy.getMonth() - 1, 1) : mesActual
          const ok = await hacer(() =>
            almacen.guardarFijo({
              categoria_id: categoria,
              nombre: nombre.trim(),
              importe_cent: cent!,
              dia: diaNum,
              activo: true,
              ultimo_mes: aTexto(ultimo),
            }),
          )
          if (ok) {
            setNombre('')
            setImporte('')
          }
        }}
      >
        <label className="col-span-2 text-sm text-tinta-2">
          Nombre del fijo
          <input value={nombre} onChange={(e) => setNombre(e.target.value)} maxLength={60} placeholder="Alquiler, Netflix, Nómina…" className={`${campo} min-h-11`} />
        </label>
        <label className="text-sm text-tinta-2">
          Importe del fijo (€)
          <input value={importe} onChange={(e) => setImporte(e.target.value)} inputMode="decimal" className={`${campo} min-h-11`} />
        </label>
        <label className="text-sm text-tinta-2">
          Día del mes
          <input type="number" min={1} max={31} value={dia} onChange={(e) => setDia(e.target.value)} className={`${campo} min-h-11`} />
        </label>
        <label className="col-span-2 text-sm text-tinta-2">
          Categoría del fijo
          <select value={categoria} onChange={(e) => setCategoria(e.target.value)} className={`${campo} min-h-11`}>
            <option value="">Elige…</option>
            <optgroup label="Gastos">
              {activas.filter((c) => c.tipo === 'gasto').map((c) => (
                <option key={c.id} value={c.id}>
                  {c.icono} {c.nombre}
                </option>
              ))}
            </optgroup>
            <optgroup label="Ingresos">
              {activas.filter((c) => c.tipo === 'ingreso').map((c) => (
                <option key={c.id} value={c.id}>
                  {c.icono} {c.nombre}
                </option>
              ))}
            </optgroup>
          </select>
        </label>
        <label className="col-span-2 flex min-h-11 items-center gap-2 text-sm text-tinta-2">
          <input type="checkbox" checked={incluir} onChange={(e) => setIncluir(e.target.checked)} className="size-5 accent-acento" />
          Incluir este mes
        </label>
        <button className={`${boton} col-span-2 min-h-11`} disabled={!valido}>
          Añadir fijo
        </button>
      </form>
    </div>
  )
}
