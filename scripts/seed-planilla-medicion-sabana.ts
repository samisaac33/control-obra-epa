/**
 * Inserta mediciones SABANA en Supabase (requiere service role o sesión autorizada).
 * npx tsx scripts/seed-planilla-medicion-sabana.ts
 */
import { readFileSync } from "node:fs"
import path from "node:path"

import { createClient } from "@supabase/supabase-js"

import {
  MEDICION_SABANA_PLANILLA_1,
  MEDICION_SABANA_PLANILLA_2,
} from "../src/data/planilla/medicion-rubros-sabana-ejecutado"
import { PROYECTO_DESASOLVE_CANALES } from "../src/data/proyectos/catalog"
import { guardarMedicionesRubrosPlanilla } from "../src/lib/cargar-planilla-medicion-rubros"

const url = process.env.NEXT_PUBLIC_SUPABASE_URL
const key =
  process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

if (!url || !key) {
  console.error("Faltan NEXT_PUBLIC_SUPABASE_URL y clave Supabase en el entorno.")
  process.exit(1)
}

function jwtRole(apiKey: string): string | null {
  try {
    const payload = JSON.parse(Buffer.from(apiKey.split(".")[1]!, "base64url").toString("utf8"))
    return typeof payload.role === "string" ? payload.role : null
  } catch {
    try {
      const payload = JSON.parse(Buffer.from(apiKey.split(".")[1]!, "base64").toString("utf8"))
      return typeof payload.role === "string" ? payload.role : null
    } catch {
      return null
    }
  }
}

const role = jwtRole(key)
if (role !== "service_role") {
  const ref = new URL(url).hostname.split(".")[0]
  console.error(
    [
      `La clave configurada no es service_role (rol JWT: ${role ?? "desconocido"}).`,
      "Los inserts en planilla_medicion_rubros exigen service_role o SQL Editor (bypass RLS).",
      "",
      "Opción A — Supabase → SQL Editor (proyecto " + ref + "):",
      "  Pegue y ejecute supabase/seed/planilla_medicion_rubros_sabana.sql",
      "",
      "Opción B — Añada la service_role real en el entorno y vuelva a ejecutar:",
      "  npm run seed:planilla-medicion-sabana",
    ].join("\n")
  )
  process.exit(1)
}

const supabase = createClient(url, key)

function filas(planilla: 1 | 2) {
  const meds = planilla === 1 ? MEDICION_SABANA_PLANILLA_1 : MEDICION_SABANA_PLANILLA_2
  return meds.map((m) => ({
    proyecto_id: PROYECTO_DESASOLVE_CANALES,
    planilla_numero: planilla,
    rubro_id: m.rubro_id,
    cantidad_periodo: m.cantidad_periodo,
    cantidad_acumulada_anterior: m.cantidad_acumulada_anterior,
    observaciones: "SABANA planilla 2 final (seed script)",
  }))
}

async function main() {
  const sqlPath = path.join(
    process.cwd(),
    "supabase/seed/planilla_medicion_rubros_sabana.sql"
  )
  console.log("SQL de referencia:", sqlPath)
  console.log(readFileSync(sqlPath, "utf8").split("\n")[0])

  await guardarMedicionesRubrosPlanilla(supabase, [...filas(1), ...filas(2)])
  console.log("Mediciones SABANA guardadas para planillas 1 y 2.")
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})