import { useCallback, useEffect, useState } from 'react'
import { Encabezado, foco, MensajeError, tarjeta, TituloGrande } from '../../app/ui'
import { useAlmacen } from '../../datos/contexto'
import { resumenMes, type Bloque, type Resumen } from '../../datos/resumen'
import type { Categoria, Fijo, Gasto } from '../../datos/tipos'
import { formatearImporte } from '../../lib/dinero'
import { fechaCorta, mesAnterior, mesSiguiente, nombreMes, rangoMes } from '../../lib/fechas'
import { EditarGasto } from './EditarGasto'

type Props = { categorias: Categoria[]; hoy?: Date }

function textoVariacion(r: Resumen, mesPrevio: number): string {
  if (r.variacionPct === null) return 'Sin datos del mes anterior'
  const nombre = nombreMes(mesPrevio)
  if (r.variacionPct === 0) return `= igual que ${nombre}`
  return `${r.variacionPct > 0 ? '▲' : '▼'} ${Math.abs(r.variacionPct)} % frente a ${nombre}`
}

const flecha = `pulsar grid size-10 place-items-center rounded-full bg-superficie text-acento shadow-tarjeta disabled:opacity-30 ${foco}`

function Chevron({ d }: { d: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
      <path d={d} />
    </svg>
  )
}

export function Mes({ categorias, hoy = new Date() }: Props) {
  const almacen = useAlmacen()
  const actual = { anio: hoy.getFullYear(), mes: hoy.getMonth() + 1 }
  const [sel, setSel] = useState(actual)
  const [resumen, setResumen] = useState<Resumen | null>(null)
  const [error, setError] = useState('')
  const [abierta, setAbierta] = useState<string | null>(null)
  const [editando, setEditando] = useState<Gasto | null>(null)
  const [version, setVersion] = useState(0)
  const [fijos, setFijos] = useState<Fijo[] | null>(null)
  const esActual = sel.anio === actual.anio && sel.mes === actual.mes
  const previo = mesAnterior(sel.anio, sel.mes)

  useEffect(() => {
    let vivo = true
    setError('')
    const r = rangoMes(sel.anio, sel.mes)
    const rp = rangoMes(previo.anio, previo.mes)
    Promise.all([almacen.gastosEntre(r.desde, r.hasta), almacen.gastosEntre(rp.desde, rp.hasta)])
      .then(([g, gp]) => vivo && setResumen(resumenMes(g, gp, categorias)))
      .catch((e) => vivo && setError(e instanceof Error ? e.message : 'No se pudieron cargar los gastos'))
    return () => {
      vivo = false
    }
  }, [almacen, categorias, sel.anio, sel.mes, version])

  useEffect(() => {
    let vivo = true
    almacen
      .listarFijos()
      .then((f) => vivo && setFijos(f))
      .catch(() => vivo && setFijos(null)) // si falla, solo se oculta la línea de fijos
    return () => {
      vivo = false
    }
  }, [almacen, version])

  const tipoDe = new Map(categorias.map((c) => [c.id, c.tipo]))
  const sumaFijos = (tipo: 'gasto' | 'ingreso') =>
    (fijos ?? []).filter((f) => f.activo && (tipoDe.get(f.categoria_id) ?? 'gasto') === tipo).reduce((t, f) => t + f.importe_cent, 0)

  const cerrar = useCallback((cambio: boolean) => {
    setEditando(null)
    if (cambio) setVersion((v) => v + 1)
  }, [])

  const mover = (d: { anio: number; mes: number }) => {
    setResumen(null)
    setAbierta(null)
    setSel(d)
  }

  return (
    <section aria-labelledby="t-mes" className="flex flex-col gap-4">
      <div className="flex items-end justify-between gap-2">
        <TituloGrande id="t-mes" antes={sel.anio} nombre={`${nombreMes(sel.mes)} ${sel.anio}`}>
          {nombreMes(sel.mes)}
        </TituloGrande>
        <div className="flex gap-1.5 pb-1">
          <button type="button" aria-label="Mes anterior" onClick={() => mover(previo)} className={flecha}>
            <Chevron d="M15 5l-7 7 7 7" />
          </button>
          <button type="button" aria-label="Mes siguiente" disabled={esActual} onClick={() => mover(mesSiguiente(sel.anio, sel.mes))} className={flecha}>
            <Chevron d="M9 5l7 7-7 7" />
          </button>
        </div>
      </div>

      <MensajeError texto={error} />
      {!resumen && !error && <p className="text-tinta-2">Cargando…</p>}

      {resumen && (
        <>
          <div className={`${tarjeta} grid grid-cols-3 gap-x-2 gap-y-3`}>
            <Cifra titulo="Ingresos" id="ingresos" valor={resumen.ingresos.total} clase="text-ok" />
            <Cifra titulo="Gastos" id="total" valor={resumen.gastos.total} clase="text-tinta" />
            <Cifra
              titulo="Ahorro"
              id="ahorro"
              valor={resumen.ahorro}
              clase={resumen.ahorro < 0 ? 'text-error' : 'text-acento'}
            />
            <p className="col-span-3 border-t border-linea pt-3 text-sm text-tinta-2">Gastos: {textoVariacion(resumen, previo.mes)}</p>
            {fijos && fijos.some((f) => f.activo) && (
              <p data-testid="fijos" className="col-span-3 text-sm text-tinta-2">
                🔁 Fijos al mes:{' '}
                {[
                  sumaFijos('gasto') > 0 && `${formatearImporte(sumaFijos('gasto'))} en gastos`,
                  sumaFijos('ingreso') > 0 && `${formatearImporte(sumaFijos('ingreso'))} en ingresos`,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
            )}
          </div>

          <ListaBloque
            titulo="Gastos"
            bloque={resumen.gastos}
            vacio="No hay gastos apuntados este mes."
            abierta={abierta}
            setAbierta={setAbierta}
            alEditar={setEditando}
          />
          <ListaBloque
            titulo="Ingresos"
            bloque={resumen.ingresos}
            vacio="No hay ingresos apuntados este mes."
            abierta={abierta}
            setAbierta={setAbierta}
            alEditar={setEditando}
            color="bg-ok"
          />
        </>
      )}

      {editando && <EditarGasto gasto={editando} categorias={categorias} alCerrar={cerrar} />}
    </section>
  )
}

function Cifra({ titulo, id, valor, clase }: { titulo: string; id: string; valor: number; clase: string }) {
  return (
    <div className="min-w-0">
      <p className="text-[13px] text-tinta-2">{titulo}</p>
      <p data-testid={id} className={`truncate font-display text-[19px] font-semibold tabular-nums tracking-tight sm:text-[22px] ${clase}`}>
        {formatearImporte(valor)}
      </p>
    </div>
  )
}

type PropsLista = {
  titulo: string
  bloque: Bloque
  vacio: string
  abierta: string | null
  setAbierta: (v: string | null) => void
  alEditar: (g: Gasto) => void
  color?: string
}

function ListaBloque({ titulo, bloque, vacio, abierta, setAbierta, alEditar, color = 'bg-acento' }: PropsLista) {
  return (
    <section className="flex flex-col">
      <Encabezado>{titulo}</Encabezado>
      {bloque.porCategoria.length === 0 ? (
        <p className={`${tarjeta} text-sm text-tinta-2`}>{vacio}</p>
      ) : (
        <ul className={`${tarjeta} divide-y divide-linea py-1`} aria-label={`${titulo} por categoría`}>
          {bloque.porCategoria.map((f) => {
            const clave = `${titulo}-${f.categoria.id || 'sin'}`
            const abiertaEsta = abierta === clave
            return (
              <li key={clave} className="py-3">
                <button
                  type="button"
                  aria-expanded={abiertaEsta}
                  onClick={() => setAbierta(abiertaEsta ? null : clave)}
                  className={`block w-full rounded-s text-left ${foco}`}
                >
                  <span className="flex items-baseline justify-between gap-2 text-tinta">
                    <span>
                      <span aria-hidden="true">{f.categoria.icono} </span>
                      {f.categoria.nombre}
                    </span>
                    <span className="tabular-nums">
                      {formatearImporte(f.total)} <span className="text-sm text-tinta-2">· {f.pct} %</span>
                    </span>
                  </span>
                  <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-superficie-2" aria-hidden="true">
                    <span className={`block h-full rounded-full ${color}`} style={{ width: `${Math.max(f.pct, 2)}%` }} />
                  </span>
                </button>
                {abiertaEsta && (
                  <ul aria-label={`Movimientos de ${f.categoria.nombre}`} className="mt-3 divide-y divide-linea">
                    {f.gastos.map((g) => (
                      <li key={g.id}>
                        <button
                          type="button"
                          onClick={() => alEditar(g)}
                          className={`flex min-h-11 w-full items-center justify-between gap-2 rounded-s py-2 text-left text-sm text-tinta-2 hover:text-tinta ${foco}`}
                        >
                          <span>
                            {g.fijo_id && <span title="Fijo mensual">🔁 </span>}
                            {fechaCorta(g.fecha)}
                            {g.nota ? ` · ${g.nota}` : ''}
                          </span>
                          <span className="tabular-nums text-tinta">{formatearImporte(g.importe_cent)}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
