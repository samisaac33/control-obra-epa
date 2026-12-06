import type { CanalTramo } from "@/src/data/tramos/types"
import type { TramoRegistroMaquinaria, TramoRegistroMaquinariaInput } from "@/src/lib/tramo-maquinaria-historial"
import type { ProyectoEquipoMaquinaria } from "@/src/lib/proyecto-equipos-maquinaria"
import type { TramoPuntoAvance } from "@/src/lib/tramo-geometria"

export const EQUIPO_OTRO_VALUE = "__otro__"

export const SEPARADOR_EQUIPOS_JORNADA = ", "

export type FilaEquipoJornadaForm = {
  equipoSeleccionId: string
  horas: string
}

export type RegistrarJornadaFormState = {
  fecha: string
  metros: string
  filasEquipo: FilaEquipoJornadaForm[]
  equipoOtroTexto: string
  observaciones: string
}

export function estadoInicialJornada(fechaIso?: string): RegistrarJornadaFormState {
  const hoy = fechaIso ?? new Date().toISOString().slice(0, 10)
  return {
    fecha: hoy,
    metros: "",
    filasEquipo: [{ equipoSeleccionId: "", horas: "" }],
    equipoOtroTexto: "",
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

function parsearHorasFila(horas: string): number | null {
  const trimmed = horas.trim()
  if (!trimmed) return null
  const num = Number(trimmed.replace(",", "."))
  if (!Number.isFinite(num) || num < 0) return null
  return num
}

/** Filas con equipo elegido (sin duplicados de catálogo). */
export function filasEquipoEfectivasJornada(
  state: RegistrarJornadaFormState
): FilaEquipoJornadaForm[] {
  const vistos = new Set<string>()
  const filas: FilaEquipoJornadaForm[] = []
  for (const fila of state.filasEquipo) {
    const id = fila.equipoSeleccionId.trim()
    if (!id || (id !== EQUIPO_OTRO_VALUE && vistos.has(id))) continue
    if (id !== EQUIPO_OTRO_VALUE) vistos.add(id)
    filas.push(fila)
  }
  return filas
}

export function equiposIdsEfectivosJornada(state: RegistrarJornadaFormState): string[] {
  return filasEquipoEfectivasJornada(state).map((f) => f.equipoSeleccionId.trim())
}

export function validarJornadaFormState(
  state: RegistrarJornadaFormState,
  equipos: ProyectoEquipoMaquinaria[]
): string | null {
  const filas = filasEquipoEfectivasJornada(state)
  const idsSinVaciar = state.filasEquipo
    .map((f) => f.equipoSeleccionId.trim())
    .filter(Boolean)
  if (idsSinVaciar.length !== new Set(idsSinVaciar).size) {
    return "No repita el mismo equipo en la jornada."
  }

  const metrosNum = Number(state.metros.replace(",", "."))
  if (!state.fecha || filas.length === 0) {
    return "Complete fecha y al menos un equipo de la jornada."
  }

  for (const fila of filas) {
    const nombre = resolverNombreFilaEquipo(
      fila.equipoSeleccionId,
      state.equipoOtroTexto,
      equipos
    )
    if (!nombre) {
      return "Complete todos los equipos de la jornada."
    }
    if (fila.horas.trim() && parsearHorasFila(fila.horas) == null) {
      return "Las horas de trabajo no son válidas en algún equipo."
    }
  }

  if (!Number.isFinite(metrosNum) || metrosNum < 0) {
    return "Indique metros desazolvados válidos."
  }

  return null
}

export function jornadasInputDesdeFormState(
  state: RegistrarJornadaFormState,
  equipos: ProyectoEquipoMaquinaria[]
): TramoRegistroMaquinariaInput[] | null {
  const error = validarJornadaFormState(state, equipos)
  if (error) return null

  const metrosNum = Number(state.metros.replace(",", "."))
  const filas = filasEquipoEfectivasJornada(state)
  const observaciones = state.observaciones.trim() || null

  return filas.map((fila, index) => {
    const equipo = resolverNombreFilaEquipo(
      fila.equipoSeleccionId,
      state.equipoOtroTexto,
      equipos
    )
    const equipoId =
      fila.equipoSeleccionId === EQUIPO_OTRO_VALUE ? null : fila.equipoSeleccionId

    return {
      fecha: state.fecha,
      metros_desasolados: index === 0 ? metrosNum : 0,
      equipo,
      equipo_id: equipoId,
      duracion_horas: parsearHorasFila(fila.horas),
      observaciones: index === 0 ? observaciones : null,
    }
  })
}

/** @deprecated Use jornadasInputDesdeFormState */
export function jornadaInputDesdeFormState(
  state: RegistrarJornadaFormState,
  equipos: ProyectoEquipoMaquinaria[]
): TramoRegistroMaquinariaInput | null {
  const lista = jornadasInputDesdeFormState(state, equipos)
  return lista?.[0] ?? null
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

function idEquipoDesdeNombre(
  nombre: string,
  equipos: ProyectoEquipoMaquinaria[]
): { id: string; otroTexto: string } {
  const porNombre = equipos.find(
    (e) => e.nombre.trim().toLowerCase() === nombre.toLowerCase()
  )
  if (porNombre) return { id: porNombre.id, otroTexto: "" }
  return { id: EQUIPO_OTRO_VALUE, otroTexto: nombre }
}

function filasEquipoDesdeRegistroUnico(
  registro: TramoRegistroMaquinaria,
  equipos: ProyectoEquipoMaquinaria[]
): { filas: FilaEquipoJornadaForm[]; equipoOtroTexto: string } {
  const horasStr =
    registro.duracion_horas != null ? String(registro.duracion_horas) : ""

  if (registro.equipo_id && equipos.some((e) => e.id === registro.equipo_id)) {
    const nombres = nombresDesdeTextoEquipo(registro.equipo)
    if (nombres.length <= 1) {
      return {
        filas: [{ equipoSeleccionId: registro.equipo_id, horas: horasStr }],
        equipoOtroTexto: "",
      }
    }
  }

  const nombres = nombresDesdeTextoEquipo(registro.equipo)
  if (nombres.length === 0) {
    return { filas: [{ equipoSeleccionId: "", horas: horasStr }], equipoOtroTexto: "" }
  }

  let equipoOtroTexto = ""
  const filas: FilaEquipoJornadaForm[] = nombres.map((nombre, index) => {
    const { id, otroTexto } = idEquipoDesdeNombre(nombre, equipos)
    if (id === EQUIPO_OTRO_VALUE && nombres.length === 1) {
      equipoOtroTexto = registro.equipo
    } else if (id === EQUIPO_OTRO_VALUE) {
      equipoOtroTexto = otroTexto
    }
    return {
      equipoSeleccionId: id,
      horas: index === 0 ? horasStr : "",
    }
  })

  return { filas, equipoOtroTexto }
}

export function jornadaFormDesdeRegistro(
  registro: TramoRegistroMaquinaria,
  equipos: ProyectoEquipoMaquinaria[]
): RegistrarJornadaFormState {
  const { filas, equipoOtroTexto } = filasEquipoDesdeRegistroUnico(registro, equipos)
  return {
    fecha: registro.fecha,
    metros: String(registro.metros_desasolados),
    filasEquipo: filas,
    equipoOtroTexto,
    observaciones: registro.observaciones ?? "",
  }
}

export function jornadaFormDesdeRegistros(
  registros: TramoRegistroMaquinaria[],
  equipos: ProyectoEquipoMaquinaria[]
): RegistrarJornadaFormState {
  if (registros.length === 0) return estadoInicialJornada()
  if (registros.length === 1) {
    return jornadaFormDesdeRegistro(registros[0]!, equipos)
  }

  const ordenados = [...registros].sort((a, b) => a.created_at.localeCompare(b.created_at))
  const filas: FilaEquipoJornadaForm[] = ordenados.map((r) => {
    const { filas: filaUnica, equipoOtroTexto } = filasEquipoDesdeRegistroUnico(r, equipos)
    return {
      equipoSeleccionId: filaUnica[0]?.equipoSeleccionId ?? "",
      horas:
        r.duracion_horas != null
          ? String(r.duracion_horas)
          : (filaUnica[0]?.horas ?? ""),
    }
  })

  const conMetros = ordenados.find((r) => r.metros_desasolados > 0) ?? ordenados[0]!

  return {
    fecha: ordenados[0]!.fecha,
    metros: String(conMetros.metros_desasolados),
    filasEquipo: filas.length > 0 ? filas : [{ equipoSeleccionId: "", horas: "" }],
    equipoOtroTexto: "",
    observaciones: ordenados.find((r) => r.observaciones)?.observaciones ?? "",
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