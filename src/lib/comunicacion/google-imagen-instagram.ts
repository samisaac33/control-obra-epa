import { createGoogleGenerativeAI } from "@ai-sdk/google"
import { generateImage } from "ai"
import { readFileSync } from "node:fs"
import path from "node:path"

import {
  type ComunicacionCampana,
  type ComunicacionPiezaInstagram,
} from "@/src/data/comunicacion/campanas"
import { googleGenerativeApiKey } from "@/src/lib/mapa-asistente-google"

const MODELOS_IMAGEN = [
  "gemini-2.5-flash-image",
  "gemini-3.1-flash-image-preview",
] as const

function leerImagenPublica(desdeRaizProyecto: string, rutaPublica: string): Buffer {
  const relativa = rutaPublica.replace(/^\//, "")
  return readFileSync(path.join(desdeRaizProyecto, "public", relativa))
}

function piezaPrompt(
  campana: ComunicacionCampana,
  pieza: ComunicacionPiezaInstagram
): { texto: string; imagenesCampo: Buffer[] } {
  const lineaSistema = `EMERGENCIA ${campana.contexto.toUpperCase()} — ${campana.provincia.toUpperCase()}`
  const lineaObra = `Canal de riego · ${campana.canton}`

  const baseEstilo = `
Diseña una pieza vertical para Instagram de la Empresa Pública del Agua (EPA EP) de Ecuador.

REFERENCIA DE ESTILO (primera imagen adjunta): replica fielmente la composición editorial — franja superior blanca con borde ondulado, logo estilizado "EEEPAA" (azul marino, tipografía redondeada gruesa), cinta "¡Aquí hay agua!", cajas de texto con textura de pincel (amarilla y azul cian) superpuestas, flecha dibujada a mano, salpicaduras decorativas, foto principal de alta calidad en el centro, pie institucional blanco sobre la foto con escudo de Ecuador + "GOBIERNO DEL ECUADOR" | "Empresa Pública del Agua EPA EP".

FOTOGRAFÍA DE CAMPO (siguientes imágenes): mejora resolución, nitidez, balance de blancos e iluminación; conserva la escena real (maquinaria, canal, palizada, entorno tropical de Manabí). No inventes personas ni equipos distintos.

Textos obligatorios en español (ortografía ecuatoriana):
- Caja amarilla pequeña arriba: "Realizamos"
- Caja amarilla principal: "${
    pieza === "portada"
      ? campana.actividad
      : pieza === "antes"
        ? "Antes: canal obstruido"
        : pieza === "despues"
          ? "Después: canal despejado"
          : "Trabajo en campo"
  }"
- Caja azul línea superior (mayúsculas, compacta): "${lineaSistema}"
- Caja azul línea inferior (grande, bold): "${lineaObra}"
- Fecha discreta en la franja blanca: "${campana.fechaEtiqueta}"

${
  pieza === "portada"
    ? "Esta es la PORTADA del carrusel: impacto visual, excavadora en acción retirando palizada."
    : pieza === "antes"
      ? "Pieza ANTES: enfatiza acumulación de palizada y caudal turbio sin maquinaria dominante."
      : pieza === "despues"
        ? "Pieza DESPUÉS: canal con flujo visible y zona de trabajo ordenada; tono esperanzador."
        : "Pieza de ACCIÓN intermedia: maquinaria EPA trabajando en el canal."
}

Salida: un único gráfico listo para publicar, sin marcos de mockup ni texto fuera del diseño.
`.trim()

  const imagenesCampo: Buffer[] = []
  if (pieza === "portada" || pieza === "accion") {
    imagenesCampo.push(leerImagenPublica(process.cwd(), campana.fuentes.campoExcavadoraAccion))
  }
  if (pieza === "antes") {
    imagenesCampo.push(leerImagenPublica(process.cwd(), campana.fuentes.campoPalizadaPuente))
    imagenesCampo.push(leerImagenPublica(process.cwd(), campana.fuentes.campoCanalInundado))
  }
  if (pieza === "despues") {
    imagenesCampo.push(leerImagenPublica(process.cwd(), campana.fuentes.campoExcavadoraAccion))
  }

  return { texto: baseEstilo, imagenesCampo }
}

export type ResultadoImagenComunicacion = {
  mediaType: string
  uint8Array: Uint8Array
  modelo: string
  pieza: ComunicacionPiezaInstagram
}

export async function generarPiezaInstagramComunicacion(
  campana: ComunicacionCampana,
  pieza: ComunicacionPiezaInstagram
): Promise<ResultadoImagenComunicacion> {
  const apiKey = googleGenerativeApiKey()
  if (!apiKey) {
    throw new Error(
      "Configure GOOGLE_GENERATIVE_AI_API_KEY o GEMINI_API_KEY para generar piezas de comunicación."
    )
  }

  const estilo = leerImagenPublica(process.cwd(), campana.fuentes.referenciaEstilo)
  const { texto, imagenesCampo } = piezaPrompt(campana, pieza)
  const google = createGoogleGenerativeAI({ apiKey })

  let ultimoError: unknown = null
  for (const modeloId of MODELOS_IMAGEN) {
    try {
      const result = await generateImage({
        model: google.image(modeloId),
        aspectRatio: "4:5",
        prompt: {
          text: texto,
          images: [estilo, ...imagenesCampo],
        },
        providerOptions: {
          google: {
            imageConfig: {
              aspectRatio: "4:5",
              imageSize: "2K",
            },
          },
        },
      })

      const archivo = result.image
      return {
        mediaType: archivo.mediaType,
        uint8Array: archivo.uint8Array,
        modelo: modeloId,
        pieza,
      }
    } catch (err) {
      ultimoError = err
    }
  }

  throw ultimoError instanceof Error
    ? ultimoError
    : new Error("No se pudo generar la imagen con los modelos de Google configurados.")
}