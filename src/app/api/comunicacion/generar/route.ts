import { writeFile, mkdir } from "node:fs/promises"
import path from "node:path"

import {
  campanaComunicacionPorId,
  type ComunicacionPiezaInstagram,
} from "@/src/data/comunicacion/campanas"
import { generarPiezaInstagramComunicacion } from "@/src/lib/comunicacion/google-imagen-instagram"
import { verificarCredencialesGoogle } from "@/src/lib/mapa-asistente-google"

export const maxDuration = 120

const PIEZAS_VALIDAS = new Set<ComunicacionPiezaInstagram>([
  "portada",
  "antes",
  "despues",
  "accion",
])

type BodyGenerar = {
  campanaId?: string
  pieza?: ComunicacionPiezaInstagram
  guardarEnPublico?: boolean
}

export async function POST(request: Request) {
  const googleAuth = verificarCredencialesGoogle()
  if (!googleAuth.ok) {
    return Response.json({ error: googleAuth.mensaje }, { status: 503 })
  }

  let body: BodyGenerar
  try {
    body = (await request.json()) as BodyGenerar
  } catch {
    return Response.json({ error: "Cuerpo JSON inválido." }, { status: 400 })
  }

  const campanaId = body.campanaId?.trim()
  const pieza = body.pieza
  if (!campanaId || !pieza || !PIEZAS_VALIDAS.has(pieza)) {
    return Response.json(
      { error: "Indique campanaId y pieza (portada | antes | despues | accion)." },
      { status: 400 }
    )
  }

  const campana = campanaComunicacionPorId(campanaId)
  if (!campana) {
    return Response.json({ error: "Campaña no encontrada." }, { status: 404 })
  }

  try {
    const resultado = await generarPiezaInstagramComunicacion(campana, pieza)
    const extension = resultado.mediaType.includes("png") ? "png" : "jpg"
    const nombreArchivo = `${pieza}.${extension}`
    const rutaPublica = `/comunicacion/campanas/${campana.id}/salida/${nombreArchivo}`

    if (body.guardarEnPublico) {
      const dirSalida = path.join(
        process.cwd(),
        "public",
        "comunicacion",
        "campanas",
        campana.id,
        "salida"
      )
      await mkdir(dirSalida, { recursive: true })
      await writeFile(path.join(dirSalida, nombreArchivo), resultado.uint8Array)
    }

    return new Response(Buffer.from(resultado.uint8Array), {
      status: 200,
      headers: {
        "Content-Type": resultado.mediaType,
        "Cache-Control": "no-store",
        "X-Comunicacion-Modelo": resultado.modelo,
        "X-Comunicacion-Pieza": pieza,
        "X-Comunicacion-Ruta-Publica": rutaPublica,
      },
    })
  } catch (error) {
    const mensaje = error instanceof Error ? error.message : "Error al generar la imagen."
    return Response.json({ error: mensaje }, { status: 502 })
  }
}