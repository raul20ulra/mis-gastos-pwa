// Tono pastel y apariencia (claro / oscuro / automático). Es una preferencia de este dispositivo:
// se guarda en localStorage (sin datos personales) y se aplica antes de pintar la app.
export const TONOS = [
  { id: 'cielo', nombre: 'Cielo', muestra: '#b0deee', acento: '#356782' },
  { id: 'lavanda', nombre: 'Lavanda', muestra: '#ddd5f5', acento: '#5b4b9e' },
  { id: 'menta', nombre: 'Menta', muestra: '#c4ead6', acento: '#2c6e55' },
  { id: 'melocoton', nombre: 'Melocotón', muestra: '#f7d5c4', acento: '#9a4a2e' },
  { id: 'rosa', nombre: 'Rosa', muestra: '#f5cddd', acento: '#94405f' },
] as const

export type Tono = (typeof TONOS)[number]['id']
export type Modo = 'auto' | 'claro' | 'oscuro'
export type Tema = { tono: Tono; modo: Modo }

export const MODOS: [Modo, string][] = [
  ['auto', 'Automático'],
  ['claro', 'Claro'],
  ['oscuro', 'Oscuro'],
]

export const TEMA_INICIAL: Tema = { tono: 'cielo', modo: 'auto' }
const CLAVE = 'fz:tema'

const esTono = (v: unknown): v is Tono => TONOS.some((t) => t.id === v)
const esModo = (v: unknown): v is Modo => v === 'auto' || v === 'claro' || v === 'oscuro'

export function leerTema(): Tema {
  try {
    const v = JSON.parse(localStorage.getItem(CLAVE) ?? 'null') as Partial<Tema> | null
    return { tono: esTono(v?.tono) ? v.tono : TEMA_INICIAL.tono, modo: esModo(v?.modo) ? v.modo : TEMA_INICIAL.modo }
  } catch {
    return TEMA_INICIAL
  }
}

export function guardarTema(t: Tema): void {
  try {
    localStorage.setItem(CLAVE, JSON.stringify(t))
  } catch {
    // modo privado o almacenamiento bloqueado: el tema vale solo para esta visita
  }
}

/** Pone el tema en <html> y ajusta el color de la barra del sistema al fondo resultante. */
export function aplicarTema(t: Tema, doc: Document = document): void {
  const raiz = doc.documentElement
  raiz.dataset.tono = t.tono
  raiz.dataset.modo = t.modo
  const fondo = getComputedStyle(raiz).getPropertyValue('--color-fondo').trim()
  const meta = doc.querySelector('meta[name="theme-color"]')
  if (meta && fondo) meta.setAttribute('content', fondo)
}
