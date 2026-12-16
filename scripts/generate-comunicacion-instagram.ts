import { mkdir, writeFile } from "node:fs/promises"
import path from "node:path"

import {
  CAMPANA_ROCAFUERTE_NINO_2026_12_05,
  type ComunicacionPiezaInstagram,
} from "../src/data/comunicacion/campanas"
import { generarPiezaInstagramComunicacion } from "../src/lib/comunicacion/google-imagen-instagram"

async function main() {
  const pieza = (process.argv[2] ?? "portada") as ComunicacionPiezaInstagram
  const campana = CAMPANA_ROCAFUERTE_NINO_2026_12_05

  console.log(`Generando pieza «${pieza}» para campaña ${campana.id}…`)
  const resultado = await generarPiezaInstagramComunicacion(campana, pieza)

  const extension = resultado.mediaType.includes("png") ? "png" : "jpg"
  const dirSalida = path.join(
    process.cwd(),
    "public",
    "comunicacion",
    "campanas",
    campana.id,
    "salida"
  )
  await mkdir(dirSalida, { recursive: true })
  const archivo = path.join(dirSalida, `${pieza}.${extension}`)
  await writeFile(archivo, resultado.uint8Array)

  console.log(`Listo: ${archivo}`)
  console.log(`Modelo: ${resultado.modelo}`)
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error)
  process.exit(1)
})