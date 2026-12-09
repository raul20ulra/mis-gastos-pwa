import { z } from 'zod'
import { MAX_CENT } from '../lib/dinero'
import type { NuevaCategoria, NuevoFijo, NuevoGasto } from './tipos'

// Mismos límites que los `check` de la base (char_length cuenta caracteres Unicode, como [...s].length).
const largo = (max: number, min = 0) =>
  z.string().refine((s) => [...s].length <= max && [...s].length >= min, `Entre ${min} y ${max} caracteres`)

const fechaReal = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((s) => {
    const [a, m, d] = s.split('-').map(Number)
    const f = new Date(a, m - 1, d)
    return f.getFullYear() === a && f.getMonth() === m - 1 && f.getDate() === d
  }, 'Fecha no válida')

const esquemaGasto = z.object({
  categoria_id: z.uuid(),
  importe_cent: z.number().int().min(1).max(MAX_CENT),
  fecha: fechaReal,
  nota: z
    .string()
    .nullable()
    .transform((s) => (s?.trim() ? s.trim() : null))
    .pipe(largo(200).nullable()),
})

const esquemaCategoria = z.object({
  nombre: z.string().transform((s) => s.trim()).pipe(largo(40, 1)),
  icono: z.string().transform((s) => s.trim()).pipe(largo(8)),
  tipo: z.enum(['gasto', 'ingreso']),
})

const esquemaFijo = z.object({
  categoria_id: z.uuid(),
  nombre: z.string().transform((s) => s.trim()).pipe(largo(60, 1)),
  importe_cent: z.number().int().min(1).max(MAX_CENT),
  dia: z.number().int().min(1).max(31),
  activo: z.boolean(),
  ultimo_mes: fechaReal.refine((s) => s.endsWith('-01'), 'Debe ser el día 1 del mes'),
})

type Resultado<T> = { ok: true; datos: T } | { ok: false; errores: string[] }

function validar<T>(esquema: z.ZodType<T>, v: unknown): Resultado<T> {
  const r = esquema.safeParse(v)
  return r.success ? { ok: true, datos: r.data } : { ok: false, errores: r.error.issues.map((i) => i.message) }
}

export const validarGasto = (g: NuevoGasto) => validar(esquemaGasto, g) as Resultado<NuevoGasto>
export const validarCategoria = (c: Omit<NuevaCategoria, 'id'>) =>
  validar(esquemaCategoria, c) as Resultado<Omit<NuevaCategoria, 'id'>>
export const validarFijo = (f: Omit<NuevoFijo, 'id'>) => validar(esquemaFijo, f) as Resultado<Omit<NuevoFijo, 'id'>>
