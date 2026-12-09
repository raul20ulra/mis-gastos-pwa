import type { Session } from '@supabase/supabase-js'
import { useCallback, useEffect, useRef, useState } from 'react'
import { supabase } from './supabase'

export type EstadoSesion = 'cargando' | 'fuera' | 'mfa' | 'dentro'

/** Cierra la sesión de esta pestaña (también la invalida en Supabase). */
export async function salir(): Promise<void> {
  borrarMarca() // así el siguiente inicio de sesión no hereda una marca vieja
  await supabase.auth.signOut({ scope: 'local' })
}

/** 'dentro' solo con AAL2 (contraseña + TOTP). Ante cualquier duda: 'mfa' o 'fuera'. */
export function useSesion(): { estado: EstadoSesion; salir: () => Promise<void> } {
  const [estado, setEstado] = useState<EstadoSesion>('cargando')

  useEffect(() => {
    let turno = 0
    let vivo = true
    const evaluar = async (sesion: Session | null) => {
      const mio = ++turno
      let nuevo: EstadoSesion = 'fuera'
      if (sesion) {
        const { data, error } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel()
        nuevo = !error && data?.currentLevel === 'aal2' ? 'dentro' : 'mfa'
      }
      if (vivo && mio === turno) setEstado(nuevo)
    }

    supabase.auth.getSession().then(({ data }) => evaluar(data.session))
    // Supabase pide no llamar a auth dentro del callback: se difiere al siguiente ciclo.
    const { data } = supabase.auth.onAuthStateChange((_evento, sesion) => {
      setTimeout(() => void evaluar(sesion), 0)
    })
    return () => {
      vivo = false
      data.subscription.unsubscribe()
    }
  }, [])

  return { estado, salir }
}

const EVENTOS_ACTIVIDAD = ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchstart', 'scroll'] as const

/** Aviso a los `aviso` minutos sin actividad y cierre de sesión a los `minutos`. */
export function useInactividad(minutos = 30, aviso = 28, alCaducar: () => unknown = salir) {
  const [avisando, setAvisando] = useState(false)
  const ultima = useRef(Date.now())
  const caducado = useRef(false)
  const alCaducarRef = useRef(alCaducar)
  alCaducarRef.current = alCaducar

  const seguir = useCallback(() => {
    ultima.current = Date.now()
    caducado.current = false
    setAvisando(false)
  }, [])

  useEffect(() => {
    const marcar = () => void (ultima.current = Date.now())
    const comprobar = () => {
      const quieto = Date.now() - ultima.current
      if (quieto >= minutos * 60_000) {
        if (!caducado.current) {
          caducado.current = true
          void alCaducarRef.current()
        }
        return
      }
      caducado.current = false
      setAvisando(quieto >= aviso * 60_000)
    }
    // Se compara con la hora real: también caduca tras dormir el ordenador o con la pestaña en segundo plano.
    const reloj = setInterval(comprobar, 5_000)
    EVENTOS_ACTIVIDAD.forEach((e) => window.addEventListener(e, marcar, { passive: true }))
    document.addEventListener('visibilitychange', comprobar)
    return () => {
      clearInterval(reloj)
      EVENTOS_ACTIVIDAD.forEach((e) => window.removeEventListener(e, marcar))
      document.removeEventListener('visibilitychange', comprobar)
    }
  }, [minutos, aviso])

  return { aviso: avisando, seguir }
}

const MARCA = 'fz:ultimaApertura'

function borrarMarca(): void {
  try {
    localStorage.removeItem(MARCA)
  } catch {
    /* sin almacenamiento */
  }
}

function caducada(dias: number, t: number): boolean {
  let previa = NaN
  try {
    previa = Number(localStorage.getItem(MARCA))
  } catch {
    /* sin almacenamiento: se trata como primera vez */
  }
  return Number.isFinite(previa) && previa > 0 && t - previa > dias * 86_400_000
}

/**
 * Sesión larga en el móvil: si han pasado `dias` desde la última apertura, cierra la sesión.
 * Devuelve `true` YA en el primer render si está caducada, para no montar la app ni pedir datos.
 * Si no, renueva la marca. Solo guarda una fecha (nunca datos) en localStorage.
 */
export function useCaducidad(dias = 14, ahora: () => number = Date.now, alCaducar: () => unknown = salir): boolean {
  const [estaCaducada, setCaducada] = useState(() => caducada(dias, ahora()))
  useEffect(() => {
    const comprobar = () => {
      const t = ahora()
      if (caducada(dias, t)) {
        borrarMarca()
        setCaducada(true)
        void alCaducar()
        return
      }
      try {
        localStorage.setItem(MARCA, String(t))
      } catch {
        /* ignorar */
      }
    }
    comprobar()
    // Al volver a la app (la PWA puede seguir viva en segundo plano días enteros).
    const alVolver = () => document.visibilityState === 'visible' && comprobar()
    document.addEventListener('visibilitychange', alVolver)
    return () => document.removeEventListener('visibilitychange', alVolver)
  }, [dias, ahora, alCaducar])
  return estaCaducada
}

// Borradores de formularios: solo en memoria de esta pestaña (nunca en localStorage).
// Sobreviven al cierre por inactividad y se recuperan al volver a entrar sin recargar.
const borradores = new Map<string, unknown>()

export function guardarBorrador(clave: string, valor: unknown): void {
  borradores.set(clave, structuredClone(valor))
}

export function leerBorrador<T = unknown>(clave: string): T | undefined {
  const v = borradores.get(clave)
  return v === undefined ? undefined : (structuredClone(v) as T)
}

export function borrarBorrador(clave: string): void {
  borradores.delete(clave)
}
