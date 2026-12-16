import type { MedicionRubroGuardada } from "@/src/lib/planilla-requerimiento-pago"

/**
 * Mediciones ejecutadas — Planilla de avance N° 2 FINAL (SABANA.pdf / PLANILLA 2 STH.xlsx).
 * Fuente contractual: orden de cambio + liquidación Consorcio STH, período P2: 26-nov–16-dic-2026.
 */

export const FUENTE_MEDICION_SABANA = "SABANA planilla 2 final EPA-EPA-2026-00134-RES-001"

/** Desazolve trasvase según balance de cantidades (OC). */
export const CANTIDAD_DESAZOLVE_OC_TRASVASE_M3 = 763_355.5

export const CANTIDAD_DESALOJO_OC_TRASVASE_M3 = 70_159.2

/** Planilla 1 — cantidades del período (columna acum. anterior al abrir P2). */
export const MEDICION_SABANA_PLANILLA_1: MedicionRubroGuardada[] = [
  { rubro_id: 1, cantidad_acumulada_anterior: 0, cantidad_periodo: 36.38 },
  { rubro_id: 2, cantidad_acumulada_anterior: 0, cantidad_periodo: 447_697.52 },
  { rubro_id: 3, cantidad_acumulada_anterior: 0, cantidad_periodo: 40_118.15 },
  { rubro_id: 4, cantidad_acumulada_anterior: 0, cantidad_periodo: 40_118.15 },
  { rubro_id: 5, cantidad_acumulada_anterior: 0, cantidad_periodo: 1.14 },
  { rubro_id: 6, cantidad_acumulada_anterior: 0, cantidad_periodo: 54_554.9 },
  { rubro_id: 7, cantidad_acumulada_anterior: 0, cantidad_periodo: 0 },
  { rubro_id: 8, cantidad_acumulada_anterior: 0, cantidad_periodo: 0 },
]

/** Planilla 2 — cierre contractual (ítems globales Severino en este período). */
export const MEDICION_SABANA_PLANILLA_2: MedicionRubroGuardada[] = [
  { rubro_id: 1, cantidad_acumulada_anterior: 36.38, cantidad_periodo: 34.48 },
  { rubro_id: 2, cantidad_acumulada_anterior: 447_697.52, cantidad_periodo: 315_657 },
  { rubro_id: 3, cantidad_acumulada_anterior: 40_118.15, cantidad_periodo: 30_040 },
  { rubro_id: 4, cantidad_acumulada_anterior: 40_118.15, cantidad_periodo: 30_040 },
  { rubro_id: 5, cantidad_acumulada_anterior: 1.14, cantidad_periodo: 0.36 },
  { rubro_id: 6, cantidad_acumulada_anterior: 54_554.9, cantidad_periodo: 17_136 },
  { rubro_id: 7, cantidad_acumulada_anterior: 0, cantidad_periodo: 0 },
  { rubro_id: 8, cantidad_acumulada_anterior: 0, cantidad_periodo: 0 },
  { rubro_id: 9, cantidad_acumulada_anterior: 0, cantidad_periodo: 1 },
  { rubro_id: 10, cantidad_acumulada_anterior: 0, cantidad_periodo: 1 },
  { rubro_id: 11, cantidad_acumulada_anterior: 0, cantidad_periodo: 1 },
  { rubro_id: 12, cantidad_acumulada_anterior: 0, cantidad_periodo: 1 },
  { rubro_id: 13, cantidad_acumulada_anterior: 0, cantidad_periodo: 1 },
  { rubro_id: 14, cantidad_acumulada_anterior: 0, cantidad_periodo: 1 },
  { rubro_id: 15, cantidad_acumulada_anterior: 0, cantidad_periodo: 1 },
  { rubro_id: 16, cantidad_acumulada_anterior: 0, cantidad_periodo: 1 },
  { rubro_id: 17, cantidad_acumulada_anterior: 0, cantidad_periodo: 1 },
  { rubro_id: 18, cantidad_acumulada_anterior: 0, cantidad_periodo: 1 },
]

export function medicionSabanaPorPlanilla(planillaNumero: 1 | 2): MedicionRubroGuardada[] {
  return planillaNumero === 1 ? MEDICION_SABANA_PLANILLA_1 : MEDICION_SABANA_PLANILLA_2
}

/** Valores USD planilla 2 (control de requerimiento de pago). */
export const VALOR_EJECUTADO_USD_PLANILLA_1_SABANA = 1_061_987.0165
export const VALOR_EJECUTADO_USD_PLANILLA_2_SABANA = 731_887.54