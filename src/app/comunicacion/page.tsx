import type { Metadata } from "next"
import { Megaphone } from "lucide-react"

import { ComunicacionGeneradorPanel } from "@/src/components/comunicacion/ComunicacionGeneradorPanel"

export const metadata: Metadata = {
  title: "Comunicación — Instagram EPA",
  description:
    "Generación de piezas para redes sociales de la Empresa Pública del Agua con la API de Google.",
  robots: { index: false, follow: false },
}

export default function ComunicacionPage() {
  return (
    <div className="flex min-h-dvh flex-col bg-[oklch(0.98_0.002_264)] text-foreground">
      <header className="border-b border-foreground/10 bg-card/80 px-4 py-6 shadow-sm sm:px-6">
        <EncabezadoComunicacion />
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
        <ComunicacionGeneradorPanel />
      </main>
    </div>
  )
}

function EncabezadoComunicacion() {
  return (
    <div className="flex min-w-0 items-start gap-3">
      <div className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg border border-foreground/10 bg-muted/80 text-foreground/80">
        <Megaphone className="size-4" strokeWidth={1.75} aria-hidden />
      </div>
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
          EPA EP · Comunicación
        </p>
        <h1 className="mt-1 font-heading text-xl font-semibold tracking-tight sm:text-2xl">
          Piezas para Instagram
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
          Ruta interna para el equipo de comunicación: mejora fotográfica y maquetación al estilo
          oficial, usando modelos de imagen de Google (Gemini).
        </p>
      </div>
    </div>
  )
}