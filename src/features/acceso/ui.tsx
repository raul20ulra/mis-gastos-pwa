import type { ReactNode } from 'react'

// Piezas comunes de las pantallas de acceso (tokens semánticos del tema).
export function Tarjeta({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <main className="grid min-h-dvh place-items-center bg-fondo p-6 text-tinta">
      <section className="w-full max-w-sm rounded-xl bg-superficie p-8 shadow-tarjeta">
        <img src="./icono-192.png" alt="" width={64} height={64} className="mb-4 size-16 rounded-[18px] shadow-tarjeta" />
        <h1 className="mb-6 font-display text-[28px] font-bold leading-tight tracking-tight">{titulo}</h1>
        {children}
      </section>
    </main>
  )
}

/** Campo sin relleno lateral ni tamaño de letra, para casos que necesitan otros. */
export const campoBase =
  'mt-1 block w-full rounded-[12px] border border-linea-campo bg-superficie py-2.5 text-tinta ' +
  'placeholder:text-tinta-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-acento'

export const campo = `${campoBase} px-3.5 text-[17px]`

export const boton =
  'pulsar w-full min-h-12 rounded-[14px] bg-acento px-4 py-2.5 text-[17px] font-semibold text-sobre-acento ' +
  'hover:opacity-90 disabled:opacity-40 focus:outline-none focus-visible:ring-2 ' +
  'focus-visible:ring-tinta focus-visible:ring-offset-2 focus-visible:ring-offset-fondo motion-reduce:transition-none'

export const botonSecundario =
  'w-full rounded-[14px] px-4 py-2 text-[17px] text-acento hover:opacity-80 focus:outline-none ' +
  'focus-visible:ring-2 focus-visible:ring-acento'

export function MensajeError({ texto }: { texto: string }) {
  return texto ? (
    <p role="alert" className="text-sm text-error">
      {texto}
    </p>
  ) : null
}

/** Formulario de código TOTP de 6 cifras. */
export function FormCodigo({ alEnviar }: { alEnviar: (codigo: string) => Promise<boolean> }) {
  return (
    <form
      className="space-y-4"
      onSubmit={async (e) => {
        e.preventDefault()
        const form = e.currentTarget
        const input = form.elements.namedItem('codigo') as HTMLInputElement
        const btn = form.querySelector('button')!
        btn.disabled = true
        try {
          if (!(await alEnviar(input.value.trim()))) input.select()
        } finally {
          btn.disabled = false // si alEnviar lanza (red), el botón no se queda bloqueado
        }
      }}
    >
      <label className="block text-sm text-tinta-2">
        Código de 6 cifras
        <input
          name="codigo"
          className={`${campo} text-center font-mono text-lg tracking-[0.4em]`}
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9]{6}"
          maxLength={6}
          required
          autoFocus
        />
      </label>
      <button className={boton}>Verificar</button>
    </form>
  )
}
