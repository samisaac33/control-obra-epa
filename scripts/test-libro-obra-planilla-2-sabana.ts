/**
 * Cuadre libro programático planilla 2 vs SABANA.pdf
 * npx tsx scripts/test-libro-obra-planilla-2-sabana.ts
 */
import assert from "node:assert/strict"

import {
  MEDICION_SABANA_PLANILLA_2,
  VALOR_EJECUTADO_USD_PLANILLA_2_SABANA,
} from "../src/data/planilla/medicion-rubros-sabana-ejecutado"
import { presupuestoDesasolveEmergencia } from "../src/data/planilla/presupuesto-desasolve-emergencia"
import { valoresPorDefectoPlanilla } from "../src/data/planilla/planilla-defaults-ejecucion"
import { PROYECTO_DESASOLVE_CANALES } from "../src/data/proyectos/catalog"
import { INTERVENCIONES_TRASVASE_PLANILLA_1 } from "../src/data/planilla/libro-obra-resumen-canal-planilla-1"
import { periodoPorNumero } from "../src/lib/planilla-calculo"
import { cronogramaLibroObraFrente } from "../src/lib/libro-obra-cronograma-frente"
import { consolidarLibroObraPeriodoPlanillaConsolidado } from "../src/lib/libro-obra-sintetico"
import { hitosSeverinoPorFechaPlanilla } from "../src/lib/libro-obra-cronograma-severino"
import { calcularRequerimientoPago } from "../src/lib/planilla-requerimiento-pago"

const defs = valoresPorDefectoPlanilla(PROYECTO_DESASOLVE_CANALES)!
const now = new Date().toISOString()
const config = {
  proyecto_id: PROYECTO_DESASOLVE_CANALES,
  ...defs,
  registrado_por: null,
  created_at: now,
  updated_at: now,
}

const periodo = periodoPorNumero(config, 2)!
assert.ok(periodo)
assert.equal(periodo.fecha_inicio, "2026-11-25")
assert.equal(periodo.fecha_fin, "2026-12-16")
assert.equal(periodo.dias_calendario, 22)

const req = calcularRequerimientoPago(
  presupuestoDesasolveEmergencia,
  config,
  periodo,
  2,
  MEDICION_SABANA_PLANILLA_2
)
assert.ok(
  Math.abs(req.montoPeriodo - VALOR_EJECUTADO_USD_PLANILLA_2_SABANA) < 1,
  `monto período ${req.montoPeriodo} ≈ SABANA ${VALOR_EJECUTADO_USD_PLANILLA_2_SABANA}`
)

const rub2 = req.lineas.find((l) => l.rubroId === 2)!
const rub3 = req.lineas.find((l) => l.rubroId === 3)!
assert.equal(rub2.cantidadPeriodo, 315_657)
assert.equal(rub3.cantidadPeriodo, 30_040)

const cronTras = cronogramaLibroObraFrente(
  "trasvase",
  periodo.fecha_inicio,
  periodo.fecha_fin,
  presupuestoDesasolveEmergencia,
  config,
  periodo,
  2,
  2,
  MEDICION_SABANA_PLANILLA_2
)

const sumDes = cronTras.reduce((s, d) => s + d.actividades.reduce((t, a) => t + a.m3Desazolve, 0), 0)
const sumDesal = cronTras.reduce((s, d) => s + d.actividades.reduce((t, a) => t + a.m3Desalojo, 0), 0)
const sumTen = cronTras.reduce((s, d) => s + d.actividades.reduce((t, a) => t + a.m3Tendido, 0), 0)

const idsTramoP2 = new Set(
  cronTras.flatMap((d) => d.actividades.map((a) => a.tramoId)).filter(Boolean)
)
for (const i of INTERVENCIONES_TRASVASE_PLANILLA_1) {
  assert.ok(
    idsTramoP2.has(`resumen-canal-map-${i.mapa}`),
    `P2 debe usar misma intervención MAP ${i.mapa}, no tramos VAE nuevos`
  )
}
assert.ok(!idsTramoP2.size || ![...idsTramoP2].some((id) => id.startsWith("vae-")), "sin tramos catálogo VAE en P2")

assert.ok(Math.abs(sumDes - 315_657) < 1, `Σ desazolve trasvase P2 = ${sumDes}`)
assert.ok(Math.abs(sumDesal - 30_040) < 1, `Σ desalojo trasvase P2 = ${sumDesal}`)
assert.ok(Math.abs(sumTen - 30_040) < 1, `Σ tendido trasvase P2 = ${sumTen}`)

const cronSa = cronogramaLibroObraFrente(
  "san_antonio",
  periodo.fecha_inicio,
  periodo.fecha_fin,
  presupuestoDesasolveEmergencia,
  config,
  periodo,
  2,
  6,
  MEDICION_SABANA_PLANILLA_2
)
const sumSa = cronSa.reduce((s, d) => s + d.actividades.reduce((t, a) => t + a.m3Desazolve, 0), 0)
assert.ok(Math.abs(sumSa - 17_136) < 1, `Σ desazolve SA P2 = ${sumSa}`)

const entradas = consolidarLibroObraPeriodoPlanillaConsolidado(
  PROYECTO_DESASOLVE_CANALES,
  periodo.fecha_inicio,
  periodo.fecha_fin,
  [],
  [],
  [],
  [],
  [],
  presupuestoDesasolveEmergencia,
  config,
  periodo,
  2,
  MEDICION_SABANA_PLANILLA_2
)
assert.ok(entradas.length >= 20, "libro P2 con producción casi diaria (22 días)")

const hitosSev = hitosSeverinoPorFechaPlanilla(periodo, 2, config)
assert.equal(hitosSev.size, 4, "Severino P2: cierre 9–15 + hitos 16–18")
const eInicio = entradas.find((e) => e.fecha === periodo.fecha_inicio)
const textoSevInicio = eInicio?.formatoEpa?.bloqueSeverino?.trabajosRealizados ?? ""
assert.ok(
  textoSevInicio.includes("Rub. 9") &&
    textoSevInicio.includes("26-oct–24-nov-2026"),
  "primer día P2 amarra liquidación 9–15 con obra P1"
)
assert.ok(!/sabana/i.test(textoSevInicio), "libro sin mención SABANA")
assert.ok(!textoSevInicio.includes("EPA-EPA-2026-00134-RES-001"), "libro sin código de resolución en narrativa")

console.log("OK planilla 2 SABANA:", {
  diasLibro: entradas.length,
  montoPeriodoUsd: req.montoPeriodo,
  m3Trasvase: sumDes,
  m3Desalojo: sumDesal,
  m3SanAntonio: sumSa,
})