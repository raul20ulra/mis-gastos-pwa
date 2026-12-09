import { useState } from 'react'
import { Segmentado, tarjeta } from '../../app/ui'
import { aplicarTema, guardarTema, leerTema, MODOS, TONOS, type Tema } from '../../lib/tema'

/** Tono pastel y apariencia de la app. Se guarda en este dispositivo y se aplica al momento. */
export function Apariencia() {
  const [tema, setTema] = useState<Tema>(leerTema)

  function cambiar(t: Tema) {
    setTema(t)
    guardarTema(t)
    aplicarTema(t)
  }

  return (
    <div className={`${tarjeta} space-y-4`}>
      <h2 className="text-[17px] font-semibold text-tinta">Apariencia</h2>
      <fieldset>
        <legend className="mb-2 text-sm text-tinta-2">Tono</legend>
        <div className="grid grid-cols-5 gap-1">
          {TONOS.map((t) => {
            const activo = tema.tono === t.id
            return (
              <label key={t.id} className="flex min-w-0 cursor-pointer flex-col items-center gap-1 text-[11px] text-tinta-2">
                <input
                  type="radio"
                  name="tono"
                  value={t.id}
                  checked={activo}
                  onChange={() => cambiar({ ...tema, tono: t.id })}
                  className="peer sr-only"
                />
                <span
                  aria-hidden="true"
                  className={`pulsar grid size-11 place-items-center rounded-full ring-offset-2 ring-offset-superficie peer-focus-visible:ring-2 peer-focus-visible:ring-tinta ${
                    activo ? 'ring-2 ring-acento' : ''
                  }`}
                  style={{ background: `linear-gradient(135deg, ${t.muestra} 55%, ${t.acento} 55%)` }}
                >
                  {activo && (
                    <svg viewBox="0 0 24 24" className="size-5 drop-shadow" fill="none" stroke="#fff" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
                      <path d="M5 12.5l4.5 4.5L19 7.5" />
                    </svg>
                  )}
                </span>
                <span className={activo ? 'font-semibold text-tinta' : ''}>{t.nombre}</span>
              </label>
            )
          })}
        </div>
      </fieldset>
      <div>
        <p className="mb-2 text-sm text-tinta-2" id="t-modo">
          Modo
        </p>
        <Segmentado etiqueta="Modo claro u oscuro" opciones={MODOS} valor={tema.modo} alCambiar={(modo) => cambiar({ ...tema, modo })} />
      </div>
    </div>
  )
}
