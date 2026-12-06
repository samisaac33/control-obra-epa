import type { SupabaseClient } from "@supabase/supabase-js"

import type { ProyectoEquipoMaquinaria } from "@/src/lib/proyecto-equipos-maquinaria"

/** Etiqueta fija en `equipo` para filas con `es_incidencia`. */
export const EQUIPO_LABEL_INCIDENCIA = "Incidencia (hecho extraordinario)"

export type TramoRegistroMaquinaria = {
  id: string
  tramo_id: string
  fecha: string
  metros_desasolados: number
  equipo: string
  equipo_id: string | null
  punto_avance_id: string | null
  duracion_horas: number | null
  observaciones: string | null
  es_incidencia: boolean
  created_at: string
  updated_at: string
}

export type TramoRegistroMaquinariaInput = {
  fecha: string
  metros_desasolados: number
  equipo: string
  equipo_id?: string | null
  duracion_horas?: number | null
  observaciones?: string | null
  es_incidencia?: boolean
}

export type CrearIncidenciaTramoInput = {
  fecha: string
  notas: string
}

/** Datos de jornada resumidos para tooltip de minitramo en mapa visitante. */
export type JornadaMinitramoMapa = {
  fecha: string
  metros_desasolados: number
  equipoNombre: string
  duracion_horas: number | null
}

export function normalizarRegistroMaquinaria(row: Record<string, unknown>): TramoRegistroMaquinaria {
  return {
    id: String(row.id),
    tramo_id: String(row.tramo_id),
    fecha: String(row.fecha),
    metros_desasolados: Number(row.metros_desasolados),
    equipo: String(row.equipo),
    equipo_id: row.equipo_id != null ? String(row.equipo_id) : null,
    punto_avance_id: row.punto_avance_id != null ? String(row.punto_avance_id) : null,
    duracion_horas: row.duracion_horas != null ? Number(row.duracion_horas) : null,
    observaciones: row.observaciones ? String(row.observaciones) : null,
    es_incidencia: row.es_incidencia === true || row.es_incidencia === "true",
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
  }
}

function normalizar(row: Record<string, unknown>): TramoRegistroMaquinaria {
  return normalizarRegistroMaquinaria(row)
}

export function mapaEquiposPorId(
  equipos: ProyectoEquipoMaquinaria[]
): Map<string, ProyectoEquipoMaquinaria> {
  return new Map(equipos.map((e) => [e.id, e]))
}

export function nombreEquipoParaMostrar(
  registro: Pick<TramoRegistroMaquinaria, "equipo" | "equipo_id">,
  equiposPorId: Map<string, ProyectoEquipoMaquinaria>
): string {
  if (registro.equipo_id) {
    const catalogo = equiposPorId.get(registro.equipo_id)
    if (catalogo?.nombre.trim()) return catalogo.nombre.trim()
  }
  return registro.equipo
}

export async function cargarRegistrosMaquinariaTramo(
  supabase: SupabaseClient,
  tramoId: string
): Promise<TramoRegistroMaquinaria[]> {
  const { data, error } = await supabase
    .from("tramo_registros_maquinaria")
    .select("*")
    .eq("tramo_id", tramoId)
    .order("fecha", { ascending: false })
    .order("created_at", { ascending: false })

  if (error) throw new Error(error.message)
  return (data ?? []).map((row) => normalizar(row as Record<string, unknown>))
}

export async function cargarRegistrosMaquinariaPorPuntoAvance(
  supabase: SupabaseClient,
  puntoAvanceId: string
): Promise<TramoRegistroMaquinaria[]> {
  const { data, error } = await supabase
    .from("tramo_registros_maquinaria")
    .select("*")
    .eq("punto_avance_id", puntoAvanceId)
    .order("created_at", { ascending: true })

  if (error) throw new Error(error.message)
  return (data ?? []).map((row) => normalizar(row as Record<string, unknown>))
}

export async function cargarRegistroMaquinariaPorPuntoAvance(
  supabase: SupabaseClient,
  puntoAvanceId: string
): Promise<TramoRegistroMaquinaria | null> {
  const registros = await cargarRegistrosMaquinariaPorPuntoAvance(supabase, puntoAvanceId)
  return registros[0] ?? null
}

export async function eliminarRegistrosMaquinariaPorPuntoAvance(
  supabase: SupabaseClient,
  puntoAvanceId: string
): Promise<void> {
  const { error } = await supabase
    .from("tramo_registros_maquinaria")
    .delete()
    .eq("punto_avance_id", puntoAvanceId)

  if (error) throw new Error(error.message)
}

export async function crearRegistroMaquinariaTramo(
  supabase: SupabaseClient,
  tramoId: string,
  input: TramoRegistroMaquinariaInput,
  options?: { punto_avance_id?: string | null }
): Promise<void> {
  const { error } = await supabase.from("tramo_registros_maquinaria").insert({
    tramo_id: tramoId,
    fecha: input.fecha,
    metros_desasolados: input.metros_desasolados,
    equipo: input.equipo.trim(),
    equipo_id: input.equipo_id ?? null,
    punto_avance_id: options?.punto_avance_id ?? null,
    duracion_horas: input.duracion_horas ?? null,
    observaciones: input.observaciones?.trim() || null,
    es_incidencia: input.es_incidencia ?? false,
    updated_at: new Date().toISOString(),
  })

  if (error) throw new Error(error.message)
}

export async function crearIncidenciaTramo(
  supabase: SupabaseClient,
  tramoId: string,
  input: CrearIncidenciaTramoInput
): Promise<void> {
  const notas = input.notas.trim()
  if (notas.length < 3) {
    throw new Error("Las notas deben tener al menos 3 caracteres.")
  }
  await crearRegistroMaquinariaTramo(supabase, tramoId, {
    fecha: input.fecha,
    metros_desasolados: 0,
    equipo: EQUIPO_LABEL_INCIDENCIA,
    observaciones: notas,
    es_incidencia: true,
  })
}

export async function actualizarRegistroMaquinariaTramo(
  supabase: SupabaseClient,
  registroId: string,
  input: TramoRegistroMaquinariaInput,
  options?: { punto_avance_id?: string | null }
): Promise<void> {
  const payload: Record<string, unknown> = {
    fecha: input.fecha,
    metros_desasolados: input.metros_desasolados,
    equipo: input.equipo.trim(),
    equipo_id: input.equipo_id ?? null,
    duracion_horas: input.duracion_horas ?? null,
    observaciones: input.observaciones?.trim() || null,
    updated_at: new Date().toISOString(),
  }

  if (options?.punto_avance_id !== undefined) {
    payload.punto_avance_id = options.punto_avance_id
  }

  const { error } = await supabase
    .from("tramo_registros_maquinaria")
    .update(payload)
    .eq("id", registroId)

  if (error) throw new Error(error.message)
}

export async function guardarJornadasMinitramo(
  supabase: SupabaseClient,
  tramoId: string,
  puntoAvanceId: string,
  inputs: TramoRegistroMaquinariaInput[]
): Promise<void> {
  if (inputs.length === 0) {
    await eliminarRegistrosMaquinariaPorPuntoAvance(supabase, puntoAvanceId)
    return
  }

  const existentes = await cargarRegistrosMaquinariaPorPuntoAvance(supabase, puntoAvanceId)

  for (let i = 0; i < inputs.length; i++) {
    const input = inputs[i]!
    const existente = existentes[i]
    if (existente) {
      await actualizarRegistroMaquinariaTramo(supabase, existente.id, input, {
        punto_avance_id: puntoAvanceId,
      })
    } else {
      await crearRegistroMaquinariaTramo(supabase, tramoId, input, {
        punto_avance_id: puntoAvanceId,
      })
    }
  }

  for (let i = inputs.length; i < existentes.length; i++) {
    await eliminarRegistroMaquinariaTramo(supabase, existentes[i]!.id)
  }
}

export async function guardarJornadaMinitramo(
  supabase: SupabaseClient,
  tramoId: string,
  puntoAvanceId: string,
  input: TramoRegistroMaquinariaInput,
  _registroExistenteId?: string | null
): Promise<void> {
  await guardarJornadasMinitramo(supabase, tramoId, puntoAvanceId, [input])
}

export async function propagarRenombreEquipoEnHistorialTramo(
  supabase: SupabaseClient,
  params: {
    equipoId: string
    proyectoId: string
    nombreAnterior: string
    nombreNuevo: string
  }
): Promise<void> {
  const { equipoId, proyectoId, nombreAnterior, nombreNuevo } = params
  const ahora = new Date().toISOString()

  const { error: errorPorId } = await supabase
    .from("tramo_registros_maquinaria")
    .update({ equipo: nombreNuevo, updated_at: ahora })
    .eq("equipo_id", equipoId)

  if (errorPorId) throw new Error(errorPorId.message)

  const { data: tramos, error: errorTramos } = await supabase
    .from("canal_tramos")
    .select("id")
    .eq("proyecto_id", proyectoId)

  if (errorTramos) throw new Error(errorTramos.message)

  const tramoIds = (tramos ?? []).map((t) => String(t.id))
  if (tramoIds.length === 0) return

  const nombreAnteriorNorm = nombreAnterior.trim().toLowerCase()

  const { data: legacyRows, error: errorLegacySelect } = await supabase
    .from("tramo_registros_maquinaria")
    .select("id, equipo")
    .in("tramo_id", tramoIds)
    .is("equipo_id", null)

  if (errorLegacySelect) throw new Error(errorLegacySelect.message)

  const legacyIds = (legacyRows ?? [])
    .filter((row) => String(row.equipo).trim().toLowerCase() === nombreAnteriorNorm)
    .map((row) => String(row.id))

  if (legacyIds.length === 0) return

  const { error: errorLegacyUpdate } = await supabase
    .from("tramo_registros_maquinaria")
    .update({
      equipo: nombreNuevo,
      equipo_id: equipoId,
      updated_at: ahora,
    })
    .in("id", legacyIds)

  if (errorLegacyUpdate) throw new Error(errorLegacyUpdate.message)
}

export async function eliminarRegistroMaquinariaTramo(
  supabase: SupabaseClient,
  registroId: string
): Promise<void> {
  const { error } = await supabase.from("tramo_registros_maquinaria").delete().eq("id", registroId)
  if (error) throw new Error(error.message)
}

export function formatearMetrosDesasolados(metros: number): string {
  if (metros >= 1000) return `${(metros / 1000).toFixed(2)} km`
  return `${metros.toFixed(0)} m`
}

export function formatearFechaRegistro(fechaIso: string): string {
  const iso = fechaIso.trim()
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(iso)) return iso
  const [y, m, d] = iso.split("-")
  if (!y || !m || !d) return fechaIso
  return `${d}/${m}/${y}`
}

/** Convierte fecha ISO (`YYYY-MM-DD`) o display (`DD/MM/YYYY`) a ms UTC medianoche. */
export function fechaRegistroAMs(fecha: string): number | null {
  const t = fecha.trim()
  if (!t) return null

  if (/^\d{4}-\d{2}-\d{2}/.test(t)) {
    const ms = Date.parse(`${t.slice(0, 10)}T00:00:00.000Z`)
    return Number.isFinite(ms) ? ms : null
  }

  const display = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(t)
  if (display) {
    const dia = Number(display[1])
    const mes = Number(display[2])
    const anio = Number(display[3])
    const ms = Date.UTC(anio, mes - 1, dia)
    return Number.isFinite(ms) ? ms : null
  }

  return null
}
