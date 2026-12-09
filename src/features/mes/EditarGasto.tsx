import { useEffect, useRef, useState } from 'react'
import { boton, botonSecundario, campo, MensajeError } from '../../app/ui'
import { useAlmacen } from '../../datos/contexto'
import type { Categoria, Gasto } from '../../datos/tipos'
import { parsearImporte } from '../../lib/dinero'

const aTextoImporte = (cent: number) => `${Math.trunc(cent / 100)},${String(cent % 100).padStart(2, '0')}`

type Props = { gasto: Gasto; categorias: Categoria[]; alCerrar: (cambio: boolean) => void }

/** Hoja para editar o borrar un gasto (borrar pide confirmación). */
export function EditarGasto({ gasto, categorias, alCerrar }: Props) {
  const almacen = useAlmacen()
  const [importe, setImporte] = useState(aTextoImporte(gasto.importe_cent))
  const [categoria, setCategoria] = useState(gasto.categoria_id)
  const [fecha, setFecha] = useState(gasto.fecha)
  const [nota, setNota] = useState(gasto.nota ?? '')
  const [confirmar, setConfirmar] = useState(false)
  const [ocupado, setOcupado] = useState(false)
  const [error, setError] = useState('')
  const primero = useRef<HTMLInputElement>(null)
  const bloqueo = useRef(false)
  const confirmadoEn = useRef(0) // un doble toque no debe saltarse la confirmación de borrar

  useEffect(() => {
    primero.current?.focus()
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && alCerrar(false)
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [alCerrar])

  // Mismo tipo (gasto o ingreso) que el movimiento; las archivadas solo si es su categoría actual.
  const tipo = categorias.find((c) => c.id === gasto.categoria_id)?.tipo ?? 'gasto'
  const opciones = categorias.filter((c) => c.tipo === tipo && (!c.archivada || c.id === gasto.categoria_id))

  async function hacer(accion: () => Promise<unknown>) {
    if (bloqueo.current) return
    bloqueo.current = true
    setOcupado(true)
    setError('')
    try {
      await accion()
      alCerrar(true)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo guardar el gasto')
      bloqueo.current = false
      setOcupado(false)
    }
  }

  const cent = parsearImporte(importe)

  return (
    <div className="fixed inset-0 z-30 flex items-end justify-center bg-black/40 sm:items-center" onClick={() => alCerrar(false)}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="t-editar"
        onClick={(e) => e.stopPropagation()}
        className="entra w-full max-w-md space-y-3 rounded-t-[28px] bg-superficie p-6 pt-3 pb-[calc(1.5rem+env(safe-area-inset-bottom))] shadow-flotante sm:rounded-xl"
      >
        <span aria-hidden="true" className="mx-auto mb-2 block h-1.5 w-10 rounded-full bg-linea sm:hidden" />
        <h2 id="t-editar" className="font-display text-xl font-semibold text-tinta">
          {tipo === 'ingreso' ? 'Editar ingreso' : 'Editar gasto'}
        </h2>
        {gasto.fijo_id && <p className="text-sm text-tinta-2">🔁 Apuntado por un fijo: el cambio afecta solo a este mes.</p>}
        <label className="block text-sm text-tinta-2">
          Importe (€)
          <input ref={primero} value={importe} onChange={(e) => setImporte(e.target.value)} inputMode="decimal" className={`${campo} min-h-11`} />
        </label>
        <label className="block text-sm text-tinta-2">
          Categoría
          <select value={categoria} onChange={(e) => setCategoria(e.target.value)} className={`${campo} min-h-11`}>
            {opciones.map((c) => (
              <option key={c.id} value={c.id}>
                {c.icono} {c.nombre}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm text-tinta-2">
          Fecha
          <input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} className={`${campo} min-h-11`} />
        </label>
        <label className="block text-sm text-tinta-2">
          Nota
          <input value={nota} onChange={(e) => setNota(e.target.value)} maxLength={200} className={`${campo} min-h-11`} />
        </label>
        <MensajeError texto={error || (cent === null ? 'Escribe un importe válido, p. ej. 12,50' : '')} />
        <button
          type="button"
          className={`${boton} min-h-11`}
          disabled={ocupado || cent === null}
          onClick={() =>
            void hacer(() =>
              almacen.actualizarGasto(gasto.id, { categoria_id: categoria, importe_cent: cent!, fecha, nota: nota.trim() || null }),
            )
          }
        >
          Guardar cambios
        </button>
        <button
          type="button"
          disabled={ocupado}
          onClick={() => {
            if (!confirmar) {
              confirmadoEn.current = Date.now()
              setConfirmar(true)
            } else if (Date.now() - confirmadoEn.current > 400) {
              void hacer(() => almacen.borrarGasto(gasto.id))
            }
          }}
          className={`${botonSecundario} min-h-11 ${confirmar ? 'font-semibold text-error hover:text-error' : ''}`}
        >
          {confirmar ? '¿Seguro? Borrar' : 'Borrar'}
        </button>
        <button type="button" onClick={() => alCerrar(false)} className={`${botonSecundario} min-h-11`}>
          Cancelar
        </button>
      </div>
    </div>
  )
}
