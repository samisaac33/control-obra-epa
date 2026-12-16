import {
  DESALOJO_TRASVASE_PLANILLA_2_M3,
  INTERVENCION_SAN_ANTONIO_PLANILLA_2,
  INTERVENCIONES_TRASVASE_PLANILLA_2,
  TENDIDO_TRASVASE_PLANILLA_2_M3,
} from "@/src/data/planilla/libro-obra-resumen-canal-planilla-2"
import type { FrenteDesazolveVae } from "@/src/data/planilla/canales-desazolve-tramos-vae"
import type { DiaCronogramaFrente } from "@/src/lib/libro-obra-cronograma-frente"
import { cronogramaLibroObraResumenCanalDesdeIntervenciones } from "@/src/lib/libro-obra-cronograma-resumen-canal-p1"

/** Mismas intervenciones MAP que P1; cierra saldo medido en SABANA (no tramos VAE nuevos). */
export function cronogramaLibroObraResumenCanalPlanilla2(
  frente: FrenteDesazolveVae,
  desde: string,
  hasta: string
): DiaCronogramaFrente[] {
  return cronogramaLibroObraResumenCanalDesdeIntervenciones(frente, desde, hasta, {
    intervencionesTrasvase: INTERVENCIONES_TRASVASE_PLANILLA_2,
    intervencionSanAntonio: INTERVENCION_SAN_ANTONIO_PLANILLA_2,
    desalojoTrasvaseM3: DESALOJO_TRASVASE_PLANILLA_2_M3,
    tendidoTrasvaseM3: TENDIDO_TRASVASE_PLANILLA_2_M3,
    fechasSanAntonioUnaExcavadora: new Set(),
  })
}