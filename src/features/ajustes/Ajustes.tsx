import { Fragment, useState } from 'react'
import { boton, campo, foco, MensajeError, tarjeta, TituloGrande } from '../../app/ui'
import { Apariencia } from './Apariencia'
import { useAlmacen } from '../../datos/contexto'
import type { Categoria, Tipo } from '../../datos/tipos'
import { hoyLocal } from '../../lib/fechas'
import { aCsv, descargarCsv } from './csv'
import { Fijos } from './Fijos'

type Props = { categorias: Categoria[]; alCambiar: () => void; salir?: () => Promise<void> }

const pequeno = `pulsar grid size-11 place-items-center rounded-full bg-superficie-2 text-tinta disabled:opacity-30 ${foco}`

export function Ajustes({ categorias, alCambiar, salir }: Props) {
  const almacen = useAlmacen()
  const [error, setError] = useState('')
  const [nueva, setNueva] = useState('')
  const [tipoNueva, setTipoNueva] = useState<Tipo>('gasto')
  const ordenadas = [...categorias].sort(
    (a, b) => Number(a.tipo === 'ingreso') - Number(b.tipo === 'ingreso') || Number(a.archivada) - Number(b.archivada) || a.orden - b.orden,
  )

  async function hacer(accion: () => Promise<unknown>) {
    setError('')
    try {
      await accion()
      alCambiar()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo guardar el cambio')
    }
  }

  const mover = (activas: Categoria[], i: number, d: -1 | 1) => {
    const ids = activas.map((c) => c.id)
    ;[ids[i], ids[i + d]] = [ids[i + d], ids[i]]
    void hacer(() => almacen.reordenar(ids))
  }

  async function exportar() {
    setError('')
    try {
      descargarCsv(aCsv(await almacen.todosLosGastos(), categorias), `gastos-${hoyLocal()}.csv`)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo exportar')
    }
  }

  return (
    <section aria-labelledby="t-ajustes" className="flex flex-col gap-4">
      <TituloGrande id="t-ajustes">Ajustes</TituloGrande>
      <MensajeError texto={error} />

      <Apariencia />

      <div className={tarjeta}>
        <h2 className="mb-3 text-[17px] font-semibold text-tinta">Categorías</h2>
        <ul className="flex flex-col gap-2">
          {ordenadas.map((c, n) => {
            const activas = ordenadas.filter((x) => !x.archivada && x.tipo === c.tipo)
            const i = activas.indexOf(c)
            const cabecera = n === 0 || ordenadas[n - 1].tipo !== c.tipo
            return (
              <Fragment key={c.id}>
              {cabecera && (
                <li aria-hidden="true" className="pt-2 text-xs font-semibold uppercase tracking-wide text-tinta-2">
                  {c.tipo === 'ingreso' ? 'De ingreso' : 'De gasto'}
                </li>
              )}
              <li aria-label={c.nombre} className={`flex flex-wrap items-center gap-2 border-b border-linea pb-2 last:border-0 ${c.archivada ? 'opacity-60' : ''}`}>
                <span aria-hidden="true" className="w-7 text-center text-xl">
                  {c.icono}
                </span>
                <label className="min-w-0 flex-1 basis-[calc(100%-2.25rem)]">
                  <span className="sr-only">Nombre</span>
                  <input
                    defaultValue={c.nombre}
                    maxLength={40}
                    enterKeyHint="done"
                    className={`${campo} mt-0 min-h-11`}
                    onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
                    onBlur={(e) => {
                      const v = e.currentTarget.value.trim()
                      if (v && v !== c.nombre) void hacer(() => almacen.guardarCategoria({ id: c.id, nombre: v, icono: c.icono, tipo: c.tipo }))
                      else e.currentTarget.value = c.nombre
                    }}
                  />
                </label>
                <span className="ml-auto" />
                {!c.archivada && (
                  <>
                    <button type="button" aria-label={`Subir ${c.nombre}`} disabled={i === 0} onClick={() => mover(activas, i, -1)} className={pequeno}>
                      ↑
                    </button>
                    <button
                      type="button"
                      aria-label={`Bajar ${c.nombre}`}
                      disabled={i === activas.length - 1}
                      onClick={() => mover(activas, i, 1)}
                      className={pequeno}
                    >
                      ↓
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => void hacer(() => almacen.archivarCategoria(c.id, !c.archivada))}
                  className={`min-h-11 rounded-s px-2 text-sm text-tinta-2 hover:text-tinta ${foco}`}
                >
                  {c.archivada ? 'Recuperar' : 'Archivar'}
                </button>
              </li>
              </Fragment>
            )
          })}
        </ul>
        <p className="mt-2 text-xs text-tinta-2">Archivar oculta la categoría al apuntar, pero no borra sus gastos.</p>
        <form
          className="mt-4 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            const nombre = nueva.trim()
            if (!nombre) return
            void hacer(async () => {
              await almacen.guardarCategoria({ nombre, icono: '🏷️', tipo: tipoNueva })
              setNueva('')
            })
          }}
        >
          <label>
            <span className="sr-only">Tipo de la nueva categoría</span>
            <select value={tipoNueva} onChange={(e) => setTipoNueva(e.target.value as Tipo)} className={`${campo} mt-0 min-h-11 w-auto`}>
              <option value="gasto">Gasto</option>
              <option value="ingreso">Ingreso</option>
            </select>
          </label>
          <label className="min-w-0 flex-1">
            <span className="sr-only">Nueva categoría</span>
            <input value={nueva} onChange={(e) => setNueva(e.target.value)} maxLength={40} placeholder="Nueva categoría" className={`${campo} mt-0 min-h-11`} />
          </label>
          <button className={`${boton.replace('w-full ', '')} min-h-11 px-5`}>Añadir</button>
        </form>
      </div>

      <Fijos categorias={categorias} alCambiar={alCambiar} />

      <div className={`${tarjeta} space-y-2`}>
        <h2 className="text-[17px] font-semibold text-tinta">Tus datos</h2>
        <p className="text-sm text-tinta-2">Descarga todos tus gastos e ingresos en un CSV (se abre con Excel o Numbers).</p>
        <button type="button" onClick={() => void exportar()} className={`${boton} min-h-11`}>
          Exportar CSV
        </button>
      </div>

      {salir && (
        <button type="button" onClick={() => void salir()} className={`pulsar min-h-12 w-full rounded-l bg-superficie text-[17px] text-error shadow-tarjeta ${foco}`}>
          Cerrar sesión
        </button>
      )}
    </section>
  )
}
