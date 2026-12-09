import { useEffect, useRef, useState } from 'react'
import { chip, chipActivo, chipInactivo, boton, campo, campoBase, foco, MensajeError, Segmentado } from '../../app/ui'
import { useAlmacen } from '../../datos/contexto'
import type { Categoria, Tipo } from '../../datos/tipos'
import { formatearImporte, parsearImporte } from '../../lib/dinero'
import { ayerLocal, hoyLocal } from '../../lib/fechas'

const TECLAS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', ',', '0', '⌫'] as const

/** Añade una tecla al importe escrito: una sola coma, máx. 2 decimales y 6 cifras enteras (≤ 999.999,99 €). */
export function teclear(actual: string, t: string): string {
  if (t === '⌫') return actual.slice(0, -1)
  if (t === ',') return actual.includes(',') ? actual : (actual || '0') + ','
  const [ent, dec] = actual.split(',')
  if (dec !== undefined) return dec.length >= 2 ? actual : actual + t
  if (ent === '0') return t
  return ent.length >= 6 ? actual : actual + t
}

type Props = { categorias: Categoria[]; ahora?: () => Date }

export function Apuntar({ categorias, ahora = () => new Date() }: Props) {
  const almacen = useAlmacen()
  const [tipo, setTipo] = useState<Tipo>('gasto')
  const [texto, setTexto] = useState('')
  const [categoria, setCategoria] = useState<string | null>(null)
  const [nota, setNota] = useState('')
  const [conNota, setConNota] = useState(false)
  // null = «hoy», resuelto al guardar (la app puede seguir abierta pasada la medianoche).
  const [fechaElegida, setFecha] = useState<string | null>(null)
  const hoyTxt = hoyLocal(ahora())
  const ayerTxt = ayerLocal(ahora())
  const fecha = fechaElegida ?? hoyTxt
  const [error, setError] = useState('')
  const [guardando, setGuardando] = useState(false)
  const [ultimo, setUltimo] = useState<{ id: string; cent: number; tipo: Tipo } | null>(null)
  const bloqueo = useRef(false) // evita el doble toque antes de que React repinte

  const cent = parsearImporte(texto)
  const visibles = categorias.filter((c) => !c.archivada && c.tipo === tipo)
  const listo = cent !== null && categoria !== null && !guardando

  // El aviso «Guardado · Deshacer» dura 5 s.
  useEffect(() => {
    if (!ultimo) return
    const t = setTimeout(() => setUltimo(null), 5000)
    return () => clearTimeout(t)
  }, [ultimo])

  // Teclado físico (ordenador), salvo cuando se escribe en un campo.
  useEffect(() => {
    const alPulsar = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest('input, textarea, select')) return
      if (/^[0-9]$/.test(e.key)) setTexto((v) => teclear(v, e.key))
      else if (e.key === ',' || e.key === '.') setTexto((v) => teclear(v, ','))
      else if (e.key === 'Backspace') setTexto((v) => teclear(v, '⌫'))
    }
    window.addEventListener('keydown', alPulsar)
    return () => window.removeEventListener('keydown', alPulsar)
  }, [])

  async function guardar() {
    if (bloqueo.current || cent === null || !categoria) return
    bloqueo.current = true
    setGuardando(true)
    setError('')
    try {
      const g = await almacen.crearGasto({
        categoria_id: categoria,
        importe_cent: cent,
        fecha: fechaElegida ?? hoyLocal(ahora()),
        nota: nota.trim() || null,
      })
      setUltimo({ id: g.id, cent, tipo })
      setTexto('')
      setNota('')
      setConNota(false)
      setCategoria(null)
      setFecha(null)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo guardar el gasto')
    } finally {
      bloqueo.current = false
      setGuardando(false)
    }
  }

  async function deshacer() {
    if (!ultimo) return
    const { id } = ultimo
    setUltimo(null)
    try {
      await almacen.borrarGasto(id)
    } catch {
      setError('No se pudo deshacer. Bórralo desde «Mes».')
    }
  }

  return (
    <section aria-labelledby="t-apuntar" className="flex flex-col gap-3">
      <h1 id="t-apuntar" className="sr-only">
        Apuntar un gasto o un ingreso
      </h1>
      <Segmentado
        etiqueta="Tipo de movimiento"
        opciones={[
          ['gasto', 'Gasto'],
          ['ingreso', 'Ingreso'],
        ]}
        valor={tipo}
        alCambiar={(v) => {
          setTipo(v)
          setCategoria(null)
        }}
      />
      <p
        data-testid="importe"
        aria-live="polite"
        className={`py-1 text-center font-display text-[56px] font-light leading-none tabular-nums tracking-tight ${tipo === 'ingreso' ? 'text-ok' : 'text-tinta'}`}
      >
        {texto || '0'}
        <span className="ml-1 text-[32px] text-tinta-2">€</span>
      </p>

      <fieldset>
        <legend className="sr-only">Categoría</legend>
        <div className="grid grid-cols-3 gap-2">
          {visibles.map((c) => (
            <button
              key={c.id}
              type="button"
              aria-pressed={categoria === c.id}
              onClick={() => setCategoria(c.id)}
              className={`${chip} flex min-h-12 items-center gap-1.5 rounded-[14px] px-2 py-1 text-left leading-tight ${categoria === c.id ? chipActivo : chipInactivo}`}
            >
              <span aria-hidden="true" className="text-lg">
                {c.icono}
              </span>
              <span className="min-w-0 text-[11px] leading-tight hyphens-auto">{c.nombre}</span>
            </button>
          ))}
        </div>
      </fieldset>

      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            ['Hoy', null],
            ['Ayer', ayerTxt],
          ] as const
        ).map(([nombre, valor]) => (
          <button
            key={nombre}
            type="button"
            aria-pressed={fechaElegida === valor}
            onClick={() => setFecha(valor)}
            className={`${chip} rounded-full px-4 ${fechaElegida === valor ? chipActivo : chipInactivo}`}
          >
            {nombre}
          </button>
        ))}
        <label className="min-w-0 flex-1">
          <span className="sr-only">Otra fecha</span>
          <input
            type="date"
            value={fecha}
            max={hoyTxt}
            onChange={(e) => e.target.value && setFecha(e.target.value === hoyLocal(ahora()) ? null : e.target.value)}
            className={`${campoBase} mt-0 min-h-11 px-2 text-[15px]`}
          />
        </label>
        <button
          type="button"
          aria-pressed={conNota}
          onClick={() => setConNota((v) => !v)}
          className={`${chip} rounded-full px-4 ${conNota || nota ? chipActivo : chipInactivo}`}
        >
          Nota
        </button>
      </div>

      {conNota && (
        <label className="block text-sm text-tinta-2">
          <span className="sr-only">Nota (opcional)</span>
          <input
            autoFocus
            value={nota}
            onChange={(e) => setNota(e.target.value)}
            maxLength={200}
            placeholder="Nota (opcional)"
            className={`${campo} mt-0 min-h-11`}
          />
        </label>
      )}

      <div className="grid grid-cols-3 gap-2" role="group" aria-label="Teclado numérico">
        {TECLAS.map((t) => (
          <button
            key={t}
            type="button"
            aria-label={t === ',' ? 'coma' : t === '⌫' ? 'Borrar' : t}
            onClick={() => setTexto((v) => teclear(v, t))}
            className={`pulsar min-h-12 rounded-[14px] bg-superficie text-[26px] font-normal text-tinta shadow-tarjeta active:bg-superficie-2 ${foco}`}
          >
            {t}
          </button>
        ))}
      </div>

      <MensajeError texto={error} />
      <button type="button" className={boton} disabled={!listo} onClick={() => void guardar()}>
        Guardar
      </button>

      {ultimo && (
        <div
          role="status"
          className="entra cristal fixed inset-x-4 bottom-24 z-20 mx-auto flex max-w-md items-center justify-between rounded-[16px] border border-linea/70 px-4 py-2 text-tinta shadow-flotante"
        >
          <span>{ultimo.tipo === 'ingreso' ? 'Ingreso guardado' : 'Guardado'} · {formatearImporte(ultimo.cent)}</span>
          <button type="button" onClick={() => void deshacer()} className={`min-h-11 px-3 font-semibold text-acento ${foco}`}>
            Deshacer
          </button>
        </div>
      )}
    </section>
  )
}
