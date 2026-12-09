import { StrictMode, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import './estilos.css'
import { aplicarTema, leerTema } from './lib/tema'

// El tono y la apariencia se aplican antes de pintar nada (sin parpadeo de colores).
aplicarTema(leerTema())
matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', () => aplicarTema(leerTema()))

const raiz = createRoot(document.getElementById('raiz')!)
const pintar = (n: ReactNode) => raiz.render(<StrictMode>{n}</StrictMode>)

// Modo demo (npm run dev -- --mode demo): datos ficticios en memoria, sin Supabase.
// Se importa por separado para que el modo real ni siquiera cargue el almacén demo (y viceversa).
if (import.meta.env.MODE === 'demo') {
  void Promise.all([import('./app/App'), import('./datos/demo')]).then(([{ App }, { crearAlmacenDemo }]) =>
    pintar(<App almacen={crearAlmacenDemo()} demo />),
  )
} else {
  void import('./app/Puerta').then(({ Puerta }) => pintar(<Puerta />))
}
