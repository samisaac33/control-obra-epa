export type ComunicacionPiezaInstagram =
  | "portada"
  | "antes"
  | "despues"
  | "accion"

export type ComunicacionCampana = {
  id: string
  titulo: string
  fechaEtiqueta: string
  provincia: string
  canton: string
  contexto: string
  actividad: string
  hashtags: string[]
  fuentes: {
    referenciaEstilo: string
    campoExcavadoraAccion: string
    campoPalizadaPuente: string
    campoCanalInundado: string
  }
}

export const CAMPANA_ROCAFUERTE_NINO_2026_12_05: ComunicacionCampana = {
  id: "rocafuerte-nino-2026-12-05",
  titulo: "Emergencia El Niño — Limpieza de palizada",
  fechaEtiqueta: "05 de diciembre de 2026",
  provincia: "Manabí",
  canton: "Rocafuerte",
  contexto: "Fenómeno de El Niño",
  actividad: "Limpieza de palizada en canal de riego",
  hashtags: [
    "#AquíHayAgua",
    "#EPAEP",
    "#ElNiño",
    "#Manabí",
    "#Rocafuerte",
    "#AguaParaEcuador",
  ],
  fuentes: {
    referenciaEstilo:
      "/comunicacion/campanas/rocafuerte-nino-2026-12-05/fuentes/referencia-estilo-instagram.jpg",
    campoExcavadoraAccion:
      "/comunicacion/campanas/rocafuerte-nino-2026-12-05/fuentes/campo-excavadora-accion.jpg",
    campoPalizadaPuente:
      "/comunicacion/campanas/rocafuerte-nino-2026-12-05/fuentes/campo-palizada-puente.jpg",
    campoCanalInundado:
      "/comunicacion/campanas/rocafuerte-nino-2026-12-05/fuentes/campo-canal-inundado.jpg",
  },
}

export const CAMPANAS_COMUNICACION: Record<string, ComunicacionCampana> = {
  [CAMPANA_ROCAFUERTE_NINO_2026_12_05.id]: CAMPANA_ROCAFUERTE_NINO_2026_12_05,
}

export function campanaComunicacionPorId(id: string): ComunicacionCampana | null {
  return CAMPANAS_COMUNICACION[id] ?? null
}