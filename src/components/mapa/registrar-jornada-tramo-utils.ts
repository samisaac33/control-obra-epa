import type { CanalTramo } from "@/src/data/tramos/types"
import type { TramoRegistroMaquinaria, TramoRegistroMaquinariaInput } from "@/src/lib/tramo-maquinaria-historial"
import type { ProyectoEquipoMaquinaria } from "@/src/lib/proyecto-equipos-maquinaria"
import type { TramoPuntoAvance } from "@/src/lib/tramo-geometria"

export const EQUIPO_OTRO_VALUE = "__otro__"

/** Separador al guardar varios equipos en el campo texto `equipo`. */
export const SEPARADOR_EQUIPOS_JORNADA = ", "

export type RegistrarJornadaFormState = {
  fecha: string
  metros: string
  equiposSeleccionIds: string[]
  /** Solo si alguna fila usa `EQUIPO_OTRO_VALUE` (registros antiguos sin catálogo). */
  equipoOtroTexto: string
  horas: string
  observaciones: string
}

export function estadoInicialJornada(fechaIso?: string): RegistrarJornadaFormState {
  const hoy = fechaIso ?? new Date().toISOString().slice(0, 10)
  return {
    fecha: hoy,
    metros: "",
    equiposSeleccionIds: [""],
    equipoOtroTexto: "",
    horas: "",
    observaciones: "",
  }
}

function resolverNombreFilaEquipo(
  equipoId: string,
  equipoOtroTexto: string,
  equipos: ProyectoEquipoMaquinaria[]
): string {
  if (equipoId === EQUIPO_OTRO_VALUE) {
    return equipoOtroTexto.trim()
  }
  const encontrado = equipos.find((e) => e.id === equipoId)
  return encontrado?.nombre.trim() ?? ""
}

/** Ids de catálogo elegidos (sin filas vacías ni duplicados). */
export function equiposIdsEfectivosJornada(state: RegistrarJornadaFormState): string[] {
  const vistos = new Set<string>()
  const ids: string[] = []
  for (const id of state.equiposSeleccionIds) {
    const trimmed = id.trim()
    if (!trimmed || vistos.has(trimmed)) continue
    vistos.add(trimmed)
    ids.push(trimmed)
  }
  return ids
}

export function resolverNombresEquiposJornada(
  state: RegistrarJornadaFormState,
  equipos: ProyectoEquipoMaquinaria[]
): string[] {
  return equiposIdsEfectivosJornada(state)
    .map((id) => resolverNombreFilaEquipo(id, state.equipoOtroTexto, equipos))
    .filter((nombre) => nombre.length > 0)
}

export function validarJornadaFormState(
  state: RegistrarJornadaFormState,
  equipos: ProyectoEquipoMaquinaria[]
): string | null {
  const ids = equiposIdsEfectivosJornada(state)
  const nombres = resolverNombresEquiposJornada(state, equipos)
  const metrosNum = Number(state.metros.replace(",", "."))

  const idsSinVaciar = state.equiposSeleccionIds.map((id) => id.trim()).filter(Boolean)
  if (idsSinVaciar.length !== new Set(idsSinVaciar).size) {
    return "No repita el mismo equipo en la jornada."
  }

  if (!state.fecha || ids.length === 0 || nombres.length !== ids.length) {
    return "Complete fecha y al menos un equipo de la jornada."
  }

  if (!Number.isFinite(metrosNum) || metrosNum < 0) {
    return "Indique metros desazolvados válidos."
  }

  const horasNum = state.horas.trim() ? Number(state.horas.replace(",", ".")) : null
  if (horasNum != null && (!Number.isFinite(horasNum) || horasNum < 0)) {
    return "Las horas de trabajo no son válidas."
  }

  return null
}

export function jornadaInputDesdeFormState(
  state: RegistrarJornadaFormState,
  equipos: ProyectoEquipoMaquinaria[]
): TramoRegistroMaquinariaInput | null {
  const error = validarJornadaFormState(state, equipos)
  if (error) return null

  const metrosNum = Number(state.metros.replace(",", "."))
  const horasNum = state.horas.trim() ? Number(state.horas.replace(",", ".")) : null
  const ids = equiposIdsEfectivosJornada(state)
  const nombres = resolverNombresEquiposJornada(state, equipos)
  const equipoTexto = nombres.join(SEPARADOR_EQUIPOS_JORNADA)

  const equipoId = ids.length === 1 && ids[0] !== EQUIPO_OTRO_VALUE ? ids[0]! : null

  return {
    fecha: state.fecha,
    metros_desasolados: metrosNum,
    equipo: equipoTexto,
    equipo_id: equipoId,
    duracion_horas: horasNum,
    observaciones: state.observaciones.trim() || null,
  }
}

function fechaIsoDesdeCreatedAt(createdAt: string): string {
  return createdAt.slice(0, 10)
}

function nombresDesdeTextoEquipo(equipo: string): string[] {
  return equipo
    .split(",")
    .map((parte) => parte.trim())
    .filter(Boolean)
}

function idsDesdeRegistroEquipo(
  registro: TramoRegistroMaquinaria,
  equipos: ProyectoEquipoMaquinaria[]
): { ids: string[]; equipoOtroTexto: string } {
  if (registro.equipo_id && equipos.some((e) => e.id === registro.equipo_id)) {
    const nombres = nombresDesdeTextoEquipo(registro.equipo)
    if (nombres.length <= 1) {
      return { ids: [registro.equipo_id], equipoOtroTexto: "" }
    }
  }

  const nombres = nombresDesdeTextoEquipo(registro.equipo)
  if (nombres.length === 0) {
    return { ids: [""], equipoOtroTexto: "" }
  }

  const ids: string[] = []
  let equipoOtroTexto = ""
  let usoOtro = false

  for (const nombre of nombres) {
    const porNombre = equipos.find(
      (e) => e.nombre.trim().toLowerCase() === nombre.toLowerCase()
    )
    if (porNombre) {
      ids.push(porNombre.id)
    } else if (!usoOtro && nombres.length === 1) {
      ids.push(EQUIPO_OTRO_VALUE)
      equipoOtroTexto = registro.equipo
      usoOtro = true
    } else {
      ids.push(EQUIPO_OTRO_VALUE)
      equipoOtroTexto = nombre
      usoOtro = true
    }
  }

  return { ids: ids.length > 0 ? ids : [""], equipoOtroTexto }
}

export function jornadaFormDesdeRegistro(
  registro: TramoRegistroMaquinaria,
  equipos: ProyectoEquipoMaquinaria[]
): RegistrarJornadaFormState {
  const { ids, equipoOtroTexto } = idsDesdeRegistroEquipo(registro, equipos)

  return {
    fecha: registro.fecha,
    metros: String(registro.metros_desasolados),
    equiposSeleccionIds: ids,
    equipoOtroTexto,
    horas: registro.duracion_horas != null ? String(registro.duracion_horas) : "",
    observaciones: registro.observaciones ?? "",
  }
}

function registroCoincideLegacy(
  registro: TramoRegistroMaquinaria,
  puntoFin: TramoPuntoAvance,
  longitudMinitramo_m: number
): boolean {
  if (registro.punto_avance_id) {
    return registro.punto_avance_id === puntoFin.id
  }

  if (longitudMinitramo_m <= 0) return false
  const tolerancia = Math.max(1, longitudMinitramo_m * 0.05)
  const metrosCoinciden =
    Math.abs(registro.metros_desasolados - longitudMinitramo_m) <= tolerancia
  if (!metrosCoinciden) return false

  const fechaPunto = fechaIsoDesdeCreatedAt(puntoFin.created_at)
  return registro.fecha === fechaPunto
}

/** Busca jornada antigua sin punto_avance_id vinculado a este punto final. */
export function buscarRegistroJornadaLegacyParaPunto(
  _tramo: Pick<CanalTramo, "id">,
  puntoFin: TramoPuntoAvance,
  registrosTramo: TramoRegistroMaquinaria[],
  longitudMinitramo_m: number,
  options?: { excluirRegistroIds?: ReadonlySet<string> }
): TramoRegistroMaquinaria | null {
  const excluir = options?.excluirRegistroIds
  const candidatos = registrosTramo.filter(
    (r) =>
      !(excluir?.has(r.id) ?? false) &&
      !r.punto_avance_id &&
      registroCoincideLegacy(r, puntoFin, longitudMinitramo_m)
  )

  if (candidatos.length === 1) return candidatos[0]!
  return null
}