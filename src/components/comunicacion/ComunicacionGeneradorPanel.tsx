"use client"

import { useState } from "react"
import { ImageIcon, Loader2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import {
  CAMPANA_ROCAFUERTE_NINO_2026_12_05,
  type ComunicacionPiezaInstagram,
} from "@/src/data/comunicacion/campanas"

const PIEZAS: { id: ComunicacionPiezaInstagram; etiqueta: string }[] = [
  { id: "portada", etiqueta: "Portada del carrusel" },
  { id: "antes", etiqueta: "Antes" },
  { id: "accion", etiqueta: "Acción en campo" },
  { id: "despues", etiqueta: "Después" },
]

export function ComunicacionGeneradorPanel() {
  const campana = CAMPANA_ROCAFUERTE_NINO_2026_12_05
  const [pieza, setPieza] = useState<ComunicacionPiezaInstagram>("portada")
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [vistaPrevia, setVistaPrevia] = useState<string | null>(null)
  const [meta, setMeta] = useState<{ modelo?: string; ruta?: string } | null>(null)

  async function generar() {
    setCargando(true)
    setError(null)
    if (vistaPrevia) {
      URL.revokeObjectURL(vistaPrevia)
      setVistaPrevia(null)
    }
    setMeta(null)

    try {
      const response = await fetch("/api/comunicacion/generar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          campanaId: campana.id,
          pieza,
          guardarEnPublico: true,
        }),
      })

      if (!response.ok) {
        const data = (await response.json().catch(() => null)) as { error?: string } | null
        throw new Error(data?.error ?? `Error ${response.status}`)
      }

      const blob = await response.blob()
      setVistaPrevia(URL.createObjectURL(blob))
      setMeta({
        modelo: response.headers.get("X-Comunicacion-Modelo") ?? undefined,
        ruta: response.headers.get("X-Comunicacion-Ruta-Publica") ?? undefined,
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo generar la pieza.")
    } finally {
      setCargando(false)
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <Card className="border-foreground/10">
        <CardHeader>
          <CardTitle className="text-base">{campana.titulo}</CardTitle>
          <CardDescription className="leading-relaxed">
            {campana.actividad} — {campana.canton}, {campana.provincia}.{" "}
            {campana.fechaEtiqueta}. Generación con Google Gemini (image) siguiendo la línea
            gráfica de EPA en Instagram.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <fieldset className="space-y-2">
            <legend className="text-sm font-medium text-foreground">Pieza a generar</legend>
            <div className="flex flex-wrap gap-2">
              {PIEZAS.map((item) => (
                <Button
                  key={item.id}
                  type="button"
                  size="sm"
                  variant={pieza === item.id ? "default" : "outline"}
                  onClick={() => setPieza(item.id)}
                  disabled={cargando}
                >
                  {item.etiqueta}
                </Button>
              ))}
            </div>
          </fieldset>

          <Button type="button" className="w-full sm:w-auto" disabled={cargando} onClick={() => void generar()}>
            {cargando ? (
              <>
                <Loader2 className="size-4 animate-spin" aria-hidden />
                Generando con Google…
              </>
            ) : (
              <>
                <ImageIcon className="size-4" aria-hidden />
                Generar pieza
              </>
            )}
          </Button>

          {error ? <p className="text-sm text-destructive">{error}</p> : null}

          <p className="text-xs text-muted-foreground">
            Hashtags sugeridos: {campana.hashtags.join(" ")}
          </p>
        </CardContent>
      </Card>

      <Card className="border-foreground/10">
        <CardHeader>
          <CardTitle className="text-base">Vista previa</CardTitle>
          <CardDescription>
            {meta?.ruta
              ? `Guardada en ${meta.ruta}${meta.modelo ? ` · modelo ${meta.modelo}` : ""}`
              : "La imagen generada aparecerá aquí."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {vistaPrevia ? (
            // eslint-disable-next-line @next/next/no-img-element -- blob URL de generación dinámica
            <img
              src={vistaPrevia}
              alt={`Vista previa ${pieza} campaña ${campana.id}`}
              className="mx-auto w-full max-w-md rounded-lg border border-border shadow-sm"
            />
          ) : (
            <div className="flex min-h-[320px] items-center justify-center rounded-lg border border-dashed border-border bg-muted/30 p-6 text-center text-sm text-muted-foreground">
              Seleccione una pieza y pulse «Generar pieza».
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}