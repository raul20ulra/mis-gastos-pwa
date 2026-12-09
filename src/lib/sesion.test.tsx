import { act, render, renderHook, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

// Supabase simulado: sesión y nivel de garantía controlados por el test.
const auth = vi.hoisted(() => {
  type Oyente = (evento: string, sesion: unknown) => void
  const estado = { sesion: null as unknown, nivel: 'aal1', oyentes: new Set<Oyente>() }
  const emitir = (evento: string) => estado.oyentes.forEach((f) => f(evento, estado.sesion))
  return {
    estado,
    emitir,
    getSession: vi.fn(async () => ({ data: { session: estado.sesion }, error: null })),
    onAuthStateChange: vi.fn((f: Oyente) => {
      estado.oyentes.add(f)
      return { data: { subscription: { unsubscribe: () => estado.oyentes.delete(f) } } }
    }),
    signOut: vi.fn(async () => {
      estado.sesion = null
      emitir('SIGNED_OUT')
      return { error: null }
    }),
    mfa: {
      getAuthenticatorAssuranceLevel: vi.fn(async () => ({
        data: { currentLevel: estado.nivel, nextLevel: 'aal2' },
        error: null,
      })),
    },
  }
})
vi.mock('./supabase', () => ({ supabase: { auth } }))

import { guardarBorrador, leerBorrador, salir, useCaducidad, useInactividad, useSesion } from './sesion'

const entrar = (nivel: 'aal1' | 'aal2') => {
  auth.estado.sesion = { access_token: 'x', user: { id: 'u' } }
  auth.estado.nivel = nivel
  auth.emitir('SIGNED_IN')
}

beforeEach(() => {
  auth.estado.sesion = null
  auth.estado.nivel = 'aal1'
  vi.clearAllMocks()
})

describe('useSesion', () => {
  it('sin sesión → fuera', async () => {
    const { result } = renderHook(() => useSesion())
    expect(result.current.estado).toBe('cargando')
    await waitFor(() => expect(result.current.estado).toBe('fuera'))
  })

  it('con contraseña pero sin AAL2 → mfa (nunca dentro)', async () => {
    auth.estado.sesion = { access_token: 'x', user: { id: 'u' } }
    const { result } = renderHook(() => useSesion())
    await waitFor(() => expect(result.current.estado).toBe('mfa'))
  })

  it('con AAL2 → dentro', async () => {
    auth.estado.sesion = { access_token: 'x', user: { id: 'u' } }
    auth.estado.nivel = 'aal2'
    const { result } = renderHook(() => useSesion())
    await waitFor(() => expect(result.current.estado).toBe('dentro'))
  })

  it('si falla la consulta del nivel → mfa (falla cerrado)', async () => {
    auth.estado.sesion = { access_token: 'x', user: { id: 'u' } }
    auth.mfa.getAuthenticatorAssuranceLevel.mockResolvedValueOnce({ data: null, error: new Error('x') } as never)
    const { result } = renderHook(() => useSesion())
    await waitFor(() => expect(result.current.estado).toBe('mfa'))
  })
})

describe('useInactividad', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('avisa a los 28 minutos y llama a salir() a los 30', () => {
    const { result } = renderHook(() => useInactividad(30, 28))
    act(() => vi.advanceTimersByTime(28 * 60_000 - 5_000))
    expect(result.current.aviso).toBe(false)
    act(() => vi.advanceTimersByTime(5_000))
    expect(result.current.aviso).toBe(true)
    expect(auth.signOut).not.toHaveBeenCalled()
    act(() => vi.advanceTimersByTime(2 * 60_000))
    expect(auth.signOut).toHaveBeenCalledTimes(1)
  })

  it('la actividad reinicia la cuenta y quita el aviso', () => {
    const { result } = renderHook(() => useInactividad(30, 28))
    act(() => vi.advanceTimersByTime(28 * 60_000))
    expect(result.current.aviso).toBe(true)
    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown'))
      vi.advanceTimersByTime(5_000)
    })
    expect(result.current.aviso).toBe(false)
    act(() => vi.advanceTimersByTime(25 * 60_000))
    expect(auth.signOut).not.toHaveBeenCalled()
  })
})

describe('borradores en memoria', () => {
  function Panel() {
    const { estado, salir } = useSesion()
    return (
      <div>
        <p>{estado}</p>
        <button onClick={() => salir()}>salir</button>
      </div>
    )
  }

  it('un borrador guardado antes de salir se recupera al volver a entrar', async () => {
    render(<Panel />)
    await act(async () => entrar('aal2'))
    await screen.findByText('dentro')

    guardarBorrador('form-cliente', { nombre: 'Prueba' })
    await act(async () => screen.getByText('salir').click())
    await screen.findByText('fuera')

    await act(async () => entrar('aal2'))
    await screen.findByText('dentro')
    expect(leerBorrador('form-cliente')).toEqual({ nombre: 'Prueba' })
    expect(Object.keys(sessionStorage)).toHaveLength(0)
    expect(Object.keys(localStorage)).toHaveLength(0)
  })
})

describe('useCaducidad', () => {
  const DIA = 86_400_000
  beforeEach(() => localStorage.clear())

  it('última apertura hace 15 días → salir()', () => {
    const ahora = 100 * DIA
    localStorage.setItem('fz:ultimaApertura', String(ahora - 15 * DIA))
    const alCaducar = vi.fn()
    renderHook(() => useCaducidad(14, () => ahora, alCaducar))
    expect(alCaducar).toHaveBeenCalledTimes(1)
    // Se borra la marca: al volver a entrar no vuelve a caducar en el acto.
    expect(localStorage.getItem('fz:ultimaApertura')).toBeNull()
  })

  it('última apertura hace 13 días → sigue dentro y actualiza la marca', () => {
    const ahora = 100 * DIA
    localStorage.setItem('fz:ultimaApertura', String(ahora - 13 * DIA))
    const alCaducar = vi.fn()
    renderHook(() => useCaducidad(14, () => ahora, alCaducar))
    expect(alCaducar).not.toHaveBeenCalled()
    expect(localStorage.getItem('fz:ultimaApertura')).toBe(String(ahora))
  })

  it('sin marca previa (primera vez) → no caduca y la crea', () => {
    const alCaducar = vi.fn()
    renderHook(() => useCaducidad(14, () => 5, alCaducar))
    expect(alCaducar).not.toHaveBeenCalled()
    expect(localStorage.getItem('fz:ultimaApertura')).toBe('5')
  })
})

describe('caducidad: casos de la revisión', () => {
  const DIA = 86_400_000
  beforeEach(() => localStorage.clear())

  it('ya en el primer render dice «caducada» (la app no llega a montarse ni a pedir datos)', () => {
    localStorage.setItem('fz:ultimaApertura', String(DIA))
    const renders: boolean[] = []
    renderHook(() => renders.push(useCaducidad(14, () => 20 * DIA, vi.fn())))
    expect(renders[0]).toBe(true)
  })

  it('cerrar sesión borra la marca: el siguiente login, aunque sea semanas después, no expulsa', async () => {
    localStorage.setItem('fz:ultimaApertura', '123')
    await salir()
    expect(localStorage.getItem('fz:ultimaApertura')).toBeNull()
  })
})
