/**
 * Planilla 2 — mismo mapa/intervenciones que P1; volúmenes = saldo a ejecutar en el período (SABANA).
 */

import {
  INTERVENCIONES_TRASVASE_PLANILLA_1,
  INTERVENCION_SAN_ANTONIO_PLANILLA_1,
  VOLUMEN_DESAZOLVE_TRASVASE_PLANILLA_1,
  type IntervencionResumenCanalPlanilla1,
} from "@/src/data/planilla/libro-obra-resumen-canal-planilla-1"
import { MEDICION_SABANA_PLANILLA_2 } from "@/src/data/planilla/medicion-rubros-sabana-ejecutado"

function cantidadSabana(rubroId: number): number {
  const m = MEDICION_SABANA_PLANILLA_2.find((x) => x.rubro_id === rubroId)
  return m?.cantidad_periodo ?? 0
}

/** Reparte saldo trasvase entre las mismas intervenciones MAP que planilla 1. */
export function saldoIntervencionesMismaBase(
  base: IntervencionResumenCanalPlanilla1[],
  saldoTotalM3: number
): IntervencionResumenCanalPlanilla1[] {
  const baseSum = base.reduce((s, i) => s + i.volumenM3, 0)
  if (baseSum <= 0 || saldoTotalM3 <= 0) {
    return base.map((i) => ({ ...i, volumenM3: 0 }))
  }

  const out = base.map((i) => ({
    ...i,
    volumenM3: Math.round((i.volumenM3 / baseSum) * saldoTotalM3 * 100) / 100,
  }))
  const drift = Math.round((saldoTotalM3 - out.reduce((s, x) => s + x.volumenM3, 0)) * 100) / 100
  if (out.length > 0 && Math.abs(drift) > 0) {
    out[out.length - 1] = {
      ...out[out.length - 1]!,
      volumenM3: Math.round((out[out.length - 1]!.volumenM3 + drift) * 100) / 100,
    }
  }
  return out
}

export const DESAZOLVE_TRASVASE_SALDO_PLANILLA_2_M3 = cantidadSabana(2)

export const DESALOJO_TRASVASE_PLANILLA_2_M3 = cantidadSabana(3)

export const TENDIDO_TRASVASE_PLANILLA_2_M3 = cantidadSabana(4)

export const DESAZOLVE_SAN_ANTONIO_SALDO_PLANILLA_2_M3 = cantidadSabana(6)

/** Σ debe cuadrar con saldo SABANA trasvase (315.657 m³). */
export const INTERVENCIONES_TRASVASE_PLANILLA_2 = saldoIntervencionesMismaBase(
  INTERVENCIONES_TRASVASE_PLANILLA_1,
  DESAZOLVE_TRASVASE_SALDO_PLANILLA_2_M3
)

export const INTERVENCION_SAN_ANTONIO_PLANILLA_2: IntervencionResumenCanalPlanilla1 = {
  ...INTERVENCION_SAN_ANTONIO_PLANILLA_1,
  volumenM3: DESAZOLVE_SAN_ANTONIO_SALDO_PLANILLA_2_M3,
}

export const VOLUMEN_DESAZOLVE_TRASVASE_PLANILLA_2 = INTERVENCIONES_TRASVASE_PLANILLA_2.reduce(
  (s, i) => s + i.volumenM3,
  0
)

/** Control: P1 + P2 trasvase ≈ acumulado rub. 2 (misma cartera de tramos). */
export const VOLUMEN_DESAZOLVE_TRASVASE_ACUMULADO_SABANA =
  VOLUMEN_DESAZOLVE_TRASVASE_PLANILLA_1 + VOLUMEN_DESAZOLVE_TRASVASE_PLANILLA_2

export const FECHA_INICIO_PLANILLA_2_RESUMEN_CANAL = "2026-11-26"
export const FECHA_FIN_PLANILLA_2_RESUMEN_CANAL = "2026-12-25"