// Estilos comunes de la app (tokens semánticos del tema, estilo iOS). Botones de al menos 44 px de alto.
import type { ReactNode } from 'react'
export { boton, botonSecundario, campo, campoBase, MensajeError } from '../features/acceso/ui'

export const foco = 'focus:outline-none focus-visible:ring-2 focus-visible:ring-acento'

export const chip = `pulsar min-h-11 text-[15px] motion-reduce:transition-none ${foco}`

export const chipActivo = 'bg-acento font-semibold text-sobre-acento shadow-tarjeta'
export const chipInactivo = 'bg-superficie text-tinta shadow-tarjeta hover:bg-superficie-2'

export const tarjeta = 'rounded-l bg-superficie p-4 shadow-tarjeta'

/** Título grande, como en las apps de iOS. */
export function TituloGrande({ id, children, antes, nombre }: { id: string; children: ReactNode; antes?: ReactNode; nombre?: string }) {
  return (
    <div>
      {antes && <p aria-hidden={nombre ? true : undefined} className="text-[13px] font-semibold uppercase tracking-wide text-tinta-2">{antes}</p>}
      <h1 id={id} aria-label={nombre} className="font-display text-[34px] font-bold leading-[1.1] tracking-tight text-tinta first-letter:uppercase">
        {children}
      </h1>
    </div>
  )
}

/** Encabezado de un grupo (texto pequeño en mayúsculas sobre la tarjeta). */
export function Encabezado({ children }: { children: ReactNode }) {
  return <h2 className="px-4 pb-1.5 text-[13px] font-medium uppercase tracking-wide text-tinta-2">{children}</h2>
}

/** Control segmentado de iOS: pista gris y la opción elegida en blanco. */
export function Segmentado<T extends string>({
  etiqueta,
  opciones,
  valor,
  alCambiar,
}: {
  etiqueta: string
  opciones: readonly (readonly [T, string])[]
  valor: T
  alCambiar: (v: T) => void
}) {
  return (
    <div role="group" aria-label={etiqueta} className="flex gap-0.5 rounded-[12px] bg-pista p-0.5">
      {opciones.map(([v, nombre]) => (
        <button
          key={v}
          type="button"
          aria-pressed={valor === v}
          onClick={() => alCambiar(v)}
          className={`min-h-10 flex-1 rounded-[10px] px-2 text-[15px] transition-colors duration-150 motion-reduce:transition-none ${foco} ${
            valor === v ? 'bg-pista-sel font-semibold text-tinta shadow-tarjeta' : 'text-tinta-2 hover:text-tinta'
          }`}
        >
          {nombre}
        </button>
      ))}
    </div>
  )
}
