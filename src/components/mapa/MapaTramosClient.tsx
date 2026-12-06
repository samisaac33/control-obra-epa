"use client"

import dynamic from "next/dynamic"
import { Map as MapIcon } from "lucide-react"
import { useCallback, useEffect, useMemo, useState } from "react"

import { cn } from "@/lib/utils"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import {
  ConfirmarPuntoMinitramoModal,
  type ConfirmarPuntoPayload,
} from "@/src/components/mapa/ConfirmarPuntoMinitramoModal"
import {
  MapaTramosFiltroTramo,
  MapaTramosFiltros,
  type FiltrosTramos,
} from "@/src/components/mapa/MapaTramosFiltros"
import { MapaSegmentoInfoModal } from "@/src/components/mapa/MapaSegmentoInfoModal"
import { MapaTramoPreviewMovil } from "@/src/components/mapa/MapaTramoPreviewMovil"
import { MapaTramosFiltrosSheet } from "@/src/components/mapa/MapaTramosFiltrosSheet"
import { MapaOpcionesCapasMapa } from "@/src/components/mapa/MapaOpcionesCapasMapa"
import { MapaAsistenteChat } from "@/src/components/mapa/MapaAsistenteChat"
import { MapaBuscarCoordenadasResidente } from "@/src/components/mapa/MapaBuscarCoordenadasResidente"
import { MapaResidenteControlesPantallaCompleta } from "@/src/components/mapa/MapaResidenteControlesPantallaCompleta"
import {
  MapaUbicacionResidenteBarra,
  MapaUbicacionResidentePanel,
  MapaUbicacionResidenteProvider,
  type RequiereOrigenDesdeMapaPayload,
} from "@/src/components/mapa/MapaUbicacionResidenteBlock"
import { RegistrarPuntoOrigenDialog } from "@/src/components/mapa/RegistrarPuntoOrigenDialog"
import {
  ReportarIncidenciaTramoModal,
  type ReportarIncidenciaPayload,
} from "@/src/components/mapa/ReportarIncidenciaTramoModal"
import type { UbicacionUsuario } from "@/src/components/mapa/UbicacionUsuarioEnMapa"
import { MapaTramosKpis } from "@/src/components/mapa/MapaTramosKpis"
import { MapaTramosKpisBar } from "@/src/components/mapa/MapaTramosKpisBar"
import { MapaTramosMapaConBarra } from "@/src/components/mapa/MapaTramosMapaConBarra"
import { MapaTramosLeyenda } from "@/src/components/mapa/MapaTramosLeyenda"
import { useEsViewportMovil } from "@/src/hooks/useEsViewportMovil"
import {
  TramoDetallePanel,
  type SolicitarConfirmacionAvanceOptions,
} from "@/src/components/mapa/TramoDetallePanel"
import type { TramoFormValues } from "@/src/components/mapa/TramoEditorForm"
import { ProyectoModuloGuard } from "@/src/components/ProyectoModuloGuard"
import { useProyecto } from "@/src/contexts/ProyectoContext"
import { PROYECTO_DESASOLVE_CANALES } from "@/src/data/proyectos/catalog"
import { MapaMaquinariaReportesAcciones } from "@/src/components/mapa/MapaMaquinariaReportesAcciones"
import type { CanalTramo, EstadoTramo, OrigenExtremoTramo } from "@/src/data/tramos/types"
import { cargarTramosMapaProyecto } from "@/src/lib/cargar-tramos-mapa-proyecto"
import {
  actualizarFrenteParpadeoPunto,
  idsPuntosFrenteParpadeo,
} from "@/src/lib/tramo-frente-mapa"
import { createClient } from "@/src/lib/supabase/client"
import {
  actualizarEstadoPuntoAvance,
  cargarPuntosAvancePorProyecto,
  confirmarPuntoMinitramo,
  renumerarRolesPuntosTramo,
  corregirPuntoMinitramo,
  eliminarMinitramo,
  eliminarPuntoHuérfano,
  guardarOrigenTramoEInicio,
  recalcularAvanceTramoDesdePuntos,
  reiniciarOrigenTramoYPuntos,
} from "@/src/lib/tramo-avance-coordenadas"
import type {
  PropuestaPuntoMinitramo,
  SegmentoVisualTramo,
  TramoPuntoAvance,
} from "@/src/lib/tramo-geometria"
import { contextoEditarMinitramo, evaluarPropuestaPuntoConAutoEnlace } from "@/src/lib/tramo-geometria"
import {
  cargarRegistrosMaquinariaPorTramoIds,
  indiceJornadaMinitramoPorPuntoFin,
  type JornadaMinitramoMapa,
} from "@/src/lib/mapa-jornada-minitramo"
import { cargarEquiposMaquinariaProyecto } from "@/src/lib/proyecto-equipos-maquinaria"
import {
  crearIncidenciaTramo,
  eliminarRegistrosMaquinariaPorPuntoAvance,
  eliminarRegistroMaquinariaTramo,
  guardarJornadasMinitramo,
} from "@/src/lib/tramo-maquinaria-historial"
import { rutaObra } from "@/src/lib/rutas-proyecto"
import { proyectoTieneModulo } from "@/src/data/proyectos/catalog"
import type { CanalAbscisa, ProyectoBotadero } from "@/src/data/auditoria/types"
import { cargarCanalAbscisasProyecto } from "@/src/lib/cargar-canal-abscisas"
import { cargarProyectoBotaderos } from "@/src/lib/cargar-proyecto-botaderos"
import { AbscisaDetalleSheet } from "@/src/components/mapa/AbscisaDetalleSheet"
import { tramosMapaDesasolveSinExcluidos } from "@/src/data/tramos/tramos-excluidos"
import {
  calcularKpisTramos,
  filtrarTramos,
  filtrarTramosPorRangoNumerico,
  semanasProgramadasUnicas,
} from "@/src/lib/tramos-avance"

const MapaTramosLeaflet = dynamic(
  () =>
    import("@/src/components/mapa/MapaTramosLeaflet").then((mod) => mod.MapaTramosLeaflet),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[min(65vh,560px)] items-center justify-center rounded-xl border border-dashed border-foreground/15 bg-muted/20 text-sm text-muted-foreground">
        Cargando mapa...
      </div>
    ),
  }
)

function trimOrNull(value: string): string | null {
  const trimmed = value.trim()
  return trimmed || null
}

function coordsPuntoSinCambio(
  puntoActual: TramoPuntoAvance | undefined,
  propuesto: { lat: number; lng: number; abscisa_m: number }
): boolean {
  if (!puntoActual) return false
  const tolCoord = 1e-5
  return (
    Math.abs(puntoActual.lat - propuesto.lat) < tolCoord &&
    Math.abs(puntoActual.lng - propuesto.lng) < tolCoord &&
    Math.abs(puntoActual.abscisa_m - propuesto.abscisa_m) < 0.05
  )
}

export function MapaTramosClient() {
  const { proyectoId } = useProyecto()
  const supabase = useMemo(() => createClient(), [])
  const residentEmail = process.env.NEXT_PUBLIC_RESIDENTE_EMAIL?.trim().toLowerCase()

  const [tramos, setTramos] = useState<CanalTramo[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [guardandoOrigen, setGuardandoOrigen] = useState(false)
  const [reiniciandoOrigen, setReiniciandoOrigen] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isResident, setIsResident] = useState(false)
  const [mapaPantallaCompleta, setMapaPantallaCompleta] = useState(false)
  const [tramoSeleccionado, setTramoSeleccionado] = useState<CanalTramo | null>(null)
  const [panelAbierto, setPanelAbierto] = useState(false)
  const [filtros, setFiltros] = useState<FiltrosTramos>({
    estado: "todos",
    tramoId: "todos",
    semanaProgramada: "todos",
  })
  const [puntosAvance, setPuntosAvance] = useState<TramoPuntoAvance[]>([])
  const [puntosRefreshKey, setPuntosRefreshKey] = useState(0)
  const [confirmModalAbierto, setConfirmModalAbierto] = useState(false)
  const [propuestaConfirm, setPropuestaConfirm] = useState<PropuestaPuntoMinitramo | null>(null)
  const [confirmModo, setConfirmModo] = useState<"nuevo" | "corregir" | "editar_minitramo">("nuevo")
  const [confirmPuntoId, setConfirmPuntoId] = useState<string | undefined>()
  const [editarEtiquetaMinitramo, setEditarEtiquetaMinitramo] = useState<string | undefined>()
  const [editarEstadoInicial, setEditarEstadoInicial] = useState<EstadoTramo | undefined>()
  const [confirmRegistroFotoId, setConfirmRegistroFotoId] = useState<string | null>(null)
  const [confirmandoAvance, setConfirmandoAvance] = useState(false)
  const [confirmLoadingDetalle, setConfirmLoadingDetalle] = useState<string | null>(null)
  const [errorConfirmacion, setErrorConfirmacion] = useState<string | null>(null)
  const [eliminandoId, setEliminandoId] = useState<string | null>(null)
  const [guardandoEstadoMinitramoId, setGuardandoEstadoMinitramoId] = useState<string | null>(null)
  const [guardandoFrenteParpadeoPuntoId, setGuardandoFrenteParpadeoPuntoId] = useState<
    string | null
  >(null)
  const [panelError, setPanelError] = useState<string | null>(null)
  const [incidenciaModalAbierto, setIncidenciaModalAbierto] = useState(false)
  const [guardandoIncidencia, setGuardandoIncidencia] = useState(false)
  const [errorIncidencia, setErrorIncidencia] = useState<string | null>(null)
  const [incidenciaExito, setIncidenciaExito] = useState(false)
  const [tramoVisitanteModal, setTramoVisitanteModal] = useState<{
    tramo: CanalTramo
    segmentoDestacado: SegmentoVisualTramo
  } | null>(null)
  const [segmentoDestacadoMovil, setSegmentoDestacadoMovil] =
    useState<SegmentoVisualTramo | null>(null)
  const [encuadrarSeleccionToken, setEncuadrarSeleccionToken] = useState(0)
  const esViewportMovil = useEsViewportMovil()
  const [vistaSoloTramos1a24, setVistaSoloTramos1a24] = useState(false)
  const [mostrarNumerosTramo, setMostrarNumerosTramo] = useState(false)
  const [mostrarPuntosAvance, setMostrarPuntosAvance] = useState(false)
  const [ocultarMinitramosTerminados, setOcultarMinitramosTerminados] = useState(false)
  const [mapaConsolidado, setMapaConsolidado] = useState(true)
  const blindajeMapa = proyectoTieneModulo(proyectoId, "auditoriaAntiglosa")
  const capaEscombreras = proyectoTieneModulo(proyectoId, "desalojo")
  const [mostrarAbscisas, setMostrarAbscisas] = useState(false)
  const [mostrarEscombreras, setMostrarEscombreras] = useState(true)
  const [abscisas, setAbscisas] = useState<CanalAbscisa[]>([])
  const [escombreras, setEscombreras] = useState<ProyectoBotadero[]>([])
  const [abscisaSheet, setAbscisaSheet] = useState<CanalAbscisa | null>(null)
  const [abscisaSheetAbierta, setAbscisaSheetAbierta] = useState(false)
  const [ubicacionResidente, setUbicacionResidente] = useState<UbicacionUsuario | null>(null)
  const [seguirUbicacionResidente, setSeguirUbicacionResidente] = useState(false)
  const [origenDesdeMapa, setOrigenDesdeMapa] = useState<RequiereOrigenDesdeMapaPayload | null>(
    null
  )
  const [gpsPendienteTrasOrigen, setGpsPendienteTrasOrigen] = useState<{
    lat: number
    lng: number
  } | null>(null)
  const [centrarUbicacionKey, setCentrarUbicacionKey] = useState(0)
  const [jornadaPorPuntoFin, setJornadaPorPuntoFin] = useState(
    () => new Map<string, JornadaMinitramoMapa>()
  )
  const cargarAbscisas = useCallback(async () => {
    if (!blindajeMapa) return
    try {
      const rows = await cargarCanalAbscisasProyecto(supabase, proyectoId)
      setAbscisas(rows)
    } catch {
      setAbscisas([])
    }
  }, [blindajeMapa, proyectoId, supabase])

  const cargarEscombreras = useCallback(async () => {
    if (!capaEscombreras) return
    try {
      const rows = await cargarProyectoBotaderos(supabase, proyectoId, true)
      setEscombreras(rows.filter((b) => b.geom_geojson != null))
    } catch {
      setEscombreras([])
    }
  }, [capaEscombreras, proyectoId, supabase])

  const cargarDatos = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const { tramos: tramosNormalizados, puntosAvance: puntos } = await cargarTramosMapaProyecto(
        supabase,
        proyectoId
      )
      setTramos(tramosNormalizados)
      setPuntosAvance(puntos)
      await cargarAbscisas()
      await cargarEscombreras()
      setPuntosRefreshKey((k) => k + 1)
      setTramoSeleccionado((prev) => {
        if (!prev) return prev
        const actualizado = tramosNormalizados.find((t) => t.id === prev.id)
        return actualizado ?? prev
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudieron cargar los tramos.")
      setTramos([])
      setPuntosAvance([])
    } finally {
      setLoading(false)
    }
  }, [cargarAbscisas, cargarEscombreras, proyectoId, supabase])

  useEffect(() => {
    void cargarDatos()
  }, [cargarDatos])

  useEffect(() => {
    if (!confirmandoAvance || confirmModo !== "editar_minitramo") {
      setConfirmLoadingDetalle(null)
      return
    }
    const timer = window.setTimeout(() => {
      setConfirmLoadingDetalle("Renumerando puntos del tramo…")
    }, 1000)
    return () => window.clearTimeout(timer)
  }, [confirmandoAvance, confirmModo])

  useEffect(() => {
    if (tramos.length === 0) {
      setJornadaPorPuntoFin(new Map())
      return
    }

    let cancelado = false

    async function cargarJornadasMapa() {
      try {
        const tramoIds = tramos.map((t) => t.id)
        const [registros, equipos] = await Promise.all([
          cargarRegistrosMaquinariaPorTramoIds(supabase, tramoIds),
          cargarEquiposMaquinariaProyecto(supabase, proyectoId, { soloActivos: false }),
        ])
        if (cancelado) return
        setJornadaPorPuntoFin(
          indiceJornadaMinitramoPorPuntoFin(tramos, puntosAvance, registros, equipos)
        )
      } catch {
        if (!cancelado) setJornadaPorPuntoFin(new Map())
      }
    }

    void cargarJornadasMapa()
    return () => {
      cancelado = true
    }
  }, [tramos, puntosAvance, proyectoId, supabase])

  useEffect(() => {
    async function checkResident() {
      const {
        data: { user },
      } = await supabase.auth.getUser()
      setIsResident(Boolean(user?.email && user.email.toLowerCase() === residentEmail))
    }
    void checkResident()
  }, [supabase, residentEmail])

  const tramosParaVista = useMemo(() => {
    if (vistaSoloTramos1a24) {
      return filtrarTramosPorRangoNumerico(tramos, 1, 24)
    }
    return tramosMapaDesasolveSinExcluidos(tramos)
  }, [tramos, vistaSoloTramos1a24])

  const tramosFiltrados = useMemo(
    () => filtrarTramos(tramosParaVista, filtros, puntosAvance),
    [tramosParaVista, filtros, puntosAvance]
  )

  const kpis = useMemo(
    () => calcularKpisTramos(tramosFiltrados, puntosAvance),
    [tramosFiltrados, puntosAvance]
  )

  const tramoSeleccionadoId = tramoSeleccionado?.id ?? null

  function solicitarEncuadreTramoEnMapa() {
    setEncuadrarSeleccionToken((n) => n + 1)
  }

  function handleTramoClick(tramo: CanalTramo) {
    setTramoSeleccionado(tramo)
    setPanelError(null)
    setIncidenciaExito(false)
    setSegmentoDestacadoMovil(null)
    if (esViewportMovil) {
      setPanelAbierto(false)
      setTramoVisitanteModal(null)
      solicitarEncuadreTramoEnMapa()
    } else {
      setPanelAbierto(true)
    }
  }

  function cerrarPreviewTramoMovil() {
    setTramoSeleccionado(null)
    setSegmentoDestacadoMovil(null)
    setPanelAbierto(false)
  }

  function handleAbrirReportarIncidencia() {
    setErrorIncidencia(null)
    setIncidenciaExito(false)
    setIncidenciaModalAbierto(true)
  }

  async function handleGuardarIncidencia(payload: ReportarIncidenciaPayload) {
    if (!tramoSeleccionado) return
    setGuardandoIncidencia(true)
    setErrorIncidencia(null)
    try {
      await crearIncidenciaTramo(supabase, tramoSeleccionado.id, payload)
      setIncidenciaModalAbierto(false)
      setIncidenciaExito(true)
      setPuntosRefreshKey((k) => k + 1)
    } catch (err) {
      setErrorIncidencia(err instanceof Error ? err.message : "No se pudo registrar la incidencia.")
    } finally {
      setGuardandoIncidencia(false)
    }
  }

  async function handleSubmitTramo(tramoId: string, values: TramoFormValues) {
    setSaving(true)
    setPanelError(null)
    try {
      const { error: updateError } = await supabase
        .from("canal_tramos")
        .update({
          estado: values.estado,
          avance_pct: values.avance_pct,
          metros_ejecutados: values.metros_ejecutados,
          fecha_inicio: trimOrNull(values.fecha_inicio),
          fecha_fin: trimOrNull(values.fecha_fin),
          semana_programada: trimOrNull(values.semana_programada),
          maquinaria_asignada: trimOrNull(values.maquinaria_asignada),
          observaciones: trimOrNull(values.observaciones),
          updated_at: new Date().toISOString(),
        })
        .eq("id", tramoId)

      if (updateError) throw new Error(updateError.message)

      await cargarDatos()
      setTramoSeleccionado((prev) =>
        prev?.id === tramoId
          ? {
              ...prev,
              ...values,
              fecha_inicio: trimOrNull(values.fecha_inicio),
              fecha_fin: trimOrNull(values.fecha_fin),
              semana_programada: trimOrNull(values.semana_programada),
              maquinaria_asignada: trimOrNull(values.maquinaria_asignada),
              observaciones: trimOrNull(values.observaciones),
            }
          : prev
      )
    } catch (err) {
      setPanelError(err instanceof Error ? err.message : "No se pudo guardar el tramo.")
    } finally {
      setSaving(false)
    }
  }

  function handleSolicitarConfirmacion(
    propuesta: PropuestaPuntoMinitramo,
    opciones?: SolicitarConfirmacionAvanceOptions
  ) {
    setPropuestaConfirm(propuesta)
    setConfirmModo(opciones?.modo ?? "nuevo")
    setConfirmPuntoId(opciones?.puntoId)
    setConfirmRegistroFotoId(opciones?.registroFotoId ?? null)
    setConfirmModalAbierto(true)
    setPanelError(null)
    setErrorConfirmacion(null)
  }

  function cerrarConfirmacion() {
    setConfirmModalAbierto(false)
    setPropuestaConfirm(null)
    setConfirmPuntoId(undefined)
    setConfirmRegistroFotoId(null)
    setConfirmModo("nuevo")
    setEditarEtiquetaMinitramo(undefined)
    setEditarEstadoInicial(undefined)
    setErrorConfirmacion(null)
    setConfirmLoadingDetalle(null)
  }

  function handleSolicitarEditarMinitramo(puntoFinId: string) {
    if (!tramoSeleccionado) return
    const puntos = puntosAvance.filter(
      (p) => p.tramo_id === tramoSeleccionado.id && p.confirmado
    )
    const ctx = contextoEditarMinitramo(tramoSeleccionado, puntos, puntoFinId)
    if (!ctx) {
      setPanelError("No se pudo abrir la edición de este minitramo.")
      return
    }
    setPropuestaConfirm(ctx.propuestaInicial)
    setConfirmModo("editar_minitramo")
    setConfirmPuntoId(ctx.puntoFinId)
    setEditarEtiquetaMinitramo(ctx.etiquetaMinitramo)
    setEditarEstadoInicial(ctx.estadoActual)
    setConfirmRegistroFotoId(null)
    setConfirmModalAbierto(true)
    setPanelError(null)
    setErrorConfirmacion(null)
  }

  async function handleConfirmarPunto(payload: ConfirmarPuntoPayload) {
    setConfirmandoAvance(true)
    setPanelError(null)
    setErrorConfirmacion(null)
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (!user) {
        const msg = "Sesión no válida."
        setPanelError(msg)
        setErrorConfirmacion(msg)
        return
      }

      let nuevoPuntoIdConfirmado: string | undefined

      if (
        (payload.modo === "corregir" || payload.modo === "editar_minitramo") &&
        payload.puntoId
      ) {
        const puntoActual = puntosAvance.find((p) => p.id === payload.puntoId)
        const omitirRenumerarRoles =
          payload.modo === "editar_minitramo" &&
          coordsPuntoSinCambio(puntoActual, payload.punto)

        await corregirPuntoMinitramo(supabase, {
          tramo: payload.tramo,
          puntoId: payload.puntoId,
          punto: payload.punto,
          estado: payload.estado,
          omitirRenumerarRoles,
        })
      } else {
        nuevoPuntoIdConfirmado = await confirmarPuntoMinitramo(supabase, {
          tramo: payload.tramo,
          punto: payload.punto,
          rol: payload.rol,
          orden: payload.orden,
          estado: payload.estado,
          registro_foto_id: payload.registro_foto_id,
          userId: user.id,
          punto_enlace_id: payload.puntoEnlaceId ?? null,
        })
      }

      const puntoJornada =
        payload.puntoAvanceIdJornada ??
        payload.puntoId ??
        nuevoPuntoIdConfirmado ??
        null

      if (payload.eliminarJornadaPuntoAvanceId) {
        try {
          await eliminarRegistrosMaquinariaPorPuntoAvance(
            supabase,
            payload.eliminarJornadaPuntoAvanceId
          )
        } catch (jornadaErr) {
          await cargarDatos()
          const prefijoGuardado =
            payload.modo === "editar_minitramo"
              ? "Cambios guardados, pero la jornada no se eliminó"
              : "Punto guardado, pero la jornada no se eliminó"
          const msg =
            jornadaErr instanceof Error
              ? `${prefijoGuardado}: ${jornadaErr.message}`
              : payload.modo === "editar_minitramo"
                ? "Cambios guardados, pero no se pudo eliminar la jornada."
                : "Punto guardado, pero no se pudo eliminar la jornada."
          setPanelError(msg)
          setErrorConfirmacion(msg)
          cerrarConfirmacion()
          setPuntosRefreshKey((k) => k + 1)
          return
        }
      } else if (payload.jornadas?.length && puntoJornada) {
        try {
          await guardarJornadasMinitramo(
            supabase,
            payload.tramo.id,
            puntoJornada,
            payload.jornadas
          )
        } catch (jornadaErr) {
          await cargarDatos()
          const prefijoGuardado =
            payload.modo === "editar_minitramo"
              ? "Cambios guardados, pero la jornada no se registró"
              : "Punto guardado, pero la jornada no se registró"
          const msg =
            jornadaErr instanceof Error
              ? `${prefijoGuardado}: ${jornadaErr.message}`
              : payload.modo === "editar_minitramo"
                ? "Cambios guardados, pero no se pudo registrar la jornada."
                : "Punto guardado, pero no se pudo registrar la jornada."
          setPanelError(msg)
          setErrorConfirmacion(msg)
          cerrarConfirmacion()
          setPuntosRefreshKey((k) => k + 1)
          return
        }
      }

      await cargarDatos()
      cerrarConfirmacion()
      setPuntosRefreshKey((k) => k + 1)
    } catch (err) {
      const msg = err instanceof Error ? err.message : "No se pudo confirmar el punto."
      setPanelError(msg)
      setErrorConfirmacion(msg)
    } finally {
      setConfirmandoAvance(false)
      setConfirmLoadingDetalle(null)
    }
  }

  async function handleReiniciarOrigenTramo() {
    if (!tramoSeleccionado) return
    setReiniciandoOrigen(true)
    setPanelError(null)
    try {
      await reiniciarOrigenTramoYPuntos(supabase, tramoSeleccionado)
      await cargarDatos()
    } catch (err) {
      setPanelError(err instanceof Error ? err.message : "No se pudo reiniciar el tramo.")
      throw err
    } finally {
      setReiniciandoOrigen(false)
    }
  }

  async function handleGuardarOrigenInicio(
    origen: OrigenExtremoTramo,
    opciones?: { marcarEnEjecucion?: boolean },
    tramoOverride?: CanalTramo
  ) {
    const tramo = tramoOverride ?? tramoSeleccionado
    if (!tramo) return
    setGuardandoOrigen(true)
    setPanelError(null)
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (!user) {
        setPanelError("Sesión no válida.")
        return
      }

      await guardarOrigenTramoEInicio(supabase, {
        tramo,
        origen_extremo: origen,
        userId: user.id,
        marcarEnEjecucion: opciones?.marcarEnEjecucion,
      })

      await cargarDatos()
      setTramoSeleccionado((prev) => {
        if (prev?.id === tramo.id) {
          return { ...prev, origen_extremo: origen }
        }
        return prev ?? { ...tramo, origen_extremo: origen }
      })
      setPuntosRefreshKey((k) => k + 1)
    } catch (err) {
      setPanelError(err instanceof Error ? err.message : "No se pudo configurar el inicio.")
      throw err
    } finally {
      setGuardandoOrigen(false)
    }
  }

  const handleUbicacionResidenteChange = useCallback(
    (ubicacion: UbicacionUsuario | null, seguir: boolean) => {
      setUbicacionResidente(ubicacion)
      setSeguirUbicacionResidente(seguir)
    },
    []
  )

  const handleTramoDetectadoDesdeGps = useCallback((tramo: CanalTramo | null) => {
    if (tramo) {
      setTramoSeleccionado(tramo)
    }
  }, [])

  const handleCentrarMapaEnUbicacion = useCallback(() => {
    setCentrarUbicacionKey((k) => k + 1)
  }, [])

  function abrirConfirmacionDesdeGps(
    tramo: CanalTramo,
    lat: number,
    lng: number,
    puntosFuente: TramoPuntoAvance[] = puntosAvance
  ) {
    const puntosDelTramo = puntosFuente.filter((p) => p.tramo_id === tramo.id && p.confirmado)
    const { propuesta, motivoBloqueo } = evaluarPropuestaPuntoConAutoEnlace(
      tramo,
      puntosDelTramo,
      lat,
      lng
    )
    if (!propuesta) {
      setPanelError(motivoBloqueo ?? "No se pudo calcular el punto en este tramo.")
      return
    }
    handleSolicitarConfirmacion(propuesta)
  }

  function handleRequiereConfigurarOrigenDesdeMapa(payload: RequiereOrigenDesdeMapaPayload) {
    setTramoSeleccionado(payload.tramo)
    setGpsPendienteTrasOrigen({ lat: payload.lat, lng: payload.lng })
    setOrigenDesdeMapa(payload)
    setPanelError(null)
  }

  async function handleConfirmarOrigenDesdeMapa(
    origen: OrigenExtremoTramo,
    opciones?: { marcarEnEjecucion?: boolean }
  ) {
    if (!origenDesdeMapa) return
    const coords = gpsPendienteTrasOrigen ?? {
      lat: origenDesdeMapa.lat,
      lng: origenDesdeMapa.lng,
    }
    const tramoBase = origenDesdeMapa.tramo
    await handleGuardarOrigenInicio(origen, opciones, tramoBase)
    setOrigenDesdeMapa(null)
    setGpsPendienteTrasOrigen(null)

    const puntosFresh = await cargarPuntosAvancePorProyecto(supabase, proyectoId)
    setPuntosAvance(puntosFresh)
    const tramoActualizado = { ...tramoBase, origen_extremo: origen }
    abrirConfirmacionDesdeGps(tramoActualizado, coords.lat, coords.lng, puntosFresh)
  }

  async function handleEstadoPuntoChange(puntoId: string, estado: EstadoTramo | null) {
    if (!tramoSeleccionado) return
    setGuardandoEstadoMinitramoId(puntoId)
    setPanelError(null)
    try {
      await actualizarEstadoPuntoAvance(supabase, tramoSeleccionado.id, puntoId, estado)
      await recalcularAvanceTramoDesdePuntos(supabase, tramoSeleccionado)
      await cargarDatos()
      setPuntosRefreshKey((k) => k + 1)
    } catch (err) {
      setPanelError(
        err instanceof Error ? err.message : "No se pudo guardar el estado del punto."
      )
    } finally {
      setGuardandoEstadoMinitramoId(null)
    }
  }

  async function handleEstadoMinitramoChange(puntoFinId: string, estado: EstadoTramo) {
    await handleEstadoPuntoChange(puntoFinId, estado)
  }

  const puntoIdsParpadeoFrente = useMemo(
    () => idsPuntosFrenteParpadeo(tramos, puntosAvance),
    [tramos, puntosAvance]
  )

  const handleFrenteTrabajoParpadeo = useCallback(
    async (tramoId: string, puntoId: string) => {
      const tramo = tramos.find((t) => t.id === tramoId)
      if (!tramo) return

      const activo = puntoIdsParpadeoFrente.has(puntoId)
      const nextFrente = !activo

      setGuardandoFrenteParpadeoPuntoId(puntoId)
      setPanelError(null)
      const puntosSnapshot = puntosAvance

      setPuntosAvance((prev) =>
        prev.map((p) => (p.id === puntoId ? { ...p, frente_mapa: nextFrente } : p))
      )

      try {
        await actualizarFrenteParpadeoPunto(supabase, tramoId, puntoId, nextFrente)
      } catch (err) {
        setPuntosAvance(puntosSnapshot)
        setPanelError(
          err instanceof Error ? err.message : "No se pudo guardar el frente en el mapa."
        )
      } finally {
        setGuardandoFrenteParpadeoPuntoId(null)
      }
    },
    [tramos, puntosAvance, puntoIdsParpadeoFrente, supabase]
  )

  async function handleRenumerarPuntosTramo() {
    if (!tramoSeleccionado) return
    if (
      !window.confirm(
        "¿Renumerar A, B, C… según la posición de cada punto en el canal? Corrige minitramos y avance cuando hubo enlaces ramificados."
      )
    ) {
      return
    }
    setPanelError(null)
    try {
      await renumerarRolesPuntosTramo(supabase, tramoSeleccionado)
      await cargarDatos()
    } catch (err) {
      setPanelError(err instanceof Error ? err.message : "No se pudo renumerar los puntos.")
    }
  }

  async function handleEliminarMinitramo(segmentoPuntoFinId: string) {
    if (!tramoSeleccionado) return
    if (!window.confirm("¿Eliminar este minitramo (punto final)?")) return
    setEliminandoId(segmentoPuntoFinId)
    setPanelError(null)
    try {
      await eliminarMinitramo(supabase, segmentoPuntoFinId, tramoSeleccionado)
      await cargarDatos()
    } catch (err) {
      setPanelError(err instanceof Error ? err.message : "No se pudo eliminar.")
    } finally {
      setEliminandoId(null)
    }
  }

  async function handleEliminarPuntoHuérfano(puntoId: string) {
    if (!tramoSeleccionado) return
    setEliminandoId(puntoId)
    setPanelError(null)
    try {
      await eliminarPuntoHuérfano(supabase, puntoId, tramoSeleccionado)
      await cargarDatos()
    } catch (err) {
      setPanelError(err instanceof Error ? err.message : "No se pudo eliminar el punto.")
    } finally {
      setEliminandoId(null)
    }
  }

  const puntosPreviosConfirm = useMemo(() => {
    if (!propuestaConfirm) return []
    return puntosAvance.filter((p) => p.tramo_id === propuestaConfirm.tramo.id)
  }, [puntosAvance, propuestaConfirm])

  const visitante = !isResident
  const visitanteMovil = visitante && esViewportMovil
  const accionesReportesMaquinaria =
    proyectoId === PROYECTO_DESASOLVE_CANALES ? <MapaMaquinariaReportesAcciones /> : undefined
  const previewTramoMovilVisible =
    esViewportMovil && tramoSeleccionado !== null && !panelAbierto
  const atenuarTramosNoSeleccionadosEnMapa =
    esViewportMovil && tramoSeleccionadoId !== null && !panelAbierto

  const ubicacionResidenteProps = useMemo(
    () => ({
      tramos,
      puntosAvance,
      onUbicacionChange: handleUbicacionResidenteChange,
      onTramoDetectado: handleTramoDetectadoDesdeGps,
      onSolicitarConfirmacion: handleSolicitarConfirmacion,
      onRequiereConfigurarOrigen: handleRequiereConfigurarOrigenDesdeMapa,
      onCentrarMapaEnUbicacion: handleCentrarMapaEnUbicacion,
    }),
    [
      tramos,
      puntosAvance,
      handleUbicacionResidenteChange,
      handleTramoDetectadoDesdeGps,
      handleRequiereConfigurarOrigenDesdeMapa,
      handleCentrarMapaEnUbicacion,
    ]
  )

  const previewTramoMovil =
    previewTramoMovilVisible && tramoSeleccionado ? (
      <MapaTramoPreviewMovil
        tramo={tramoSeleccionado}
        puntosAvance={puntosAvance}
        segmentoDestacado={segmentoDestacadoMovil}
        className={isResident || visitanteMovil ? "bottom-14" : undefined}
        onVerMas={() => setPanelAbierto(true)}
        onCerrar={cerrarPreviewTramoMovil}
      />
    ) : null

  const filtrosVisitanteMovil =
    visitanteMovil && !previewTramoMovilVisible ? (
      <MapaTramosFiltrosSheet
        variant="visitanteTramoCapas"
        anclajeMapa
        triggerLabel="Filtros y leyenda"
        filtros={filtros}
        tramos={tramosParaVista}
        semanas={semanasProgramadasUnicas(tramos)}
        onChange={setFiltros}
        capas={{
          vistaSoloTramos1a24,
          onVistaSoloTramos1a24Change: setVistaSoloTramos1a24,
          mostrarNumerosTramo,
          onMostrarNumerosTramoChange: setMostrarNumerosTramo,
          mostrarPuntosAvance,
          onMostrarPuntosAvanceChange: setMostrarPuntosAvance,
          ocultarMinitramosTerminados,
          onOcultarMinitramosTerminadosChange: setOcultarMinitramosTerminados,
          mapaConsolidado,
          onMapaConsolidadoChange: setMapaConsolidado,
          idPrefix: "visitante-movil",
          habilitarCapaAbscisas: blindajeMapa,
          mostrarAbscisas,
          onMostrarAbscisasChange: setMostrarAbscisas,
          habilitarCapaEscombreras: capaEscombreras,
          mostrarEscombreras,
          onMostrarEscombrerasChange: setMostrarEscombreras,
        }}
      />
    ) : null

  const mapaLeaflet = (
    <MapaTramosLeaflet
      tramos={tramosFiltrados}
      tramoSeleccionadoId={tramoSeleccionadoId}
      puntosAvance={puntosAvance}
      isResident={isResident}
      esViewportMovil={esViewportMovil}
      modoMapaVisitanteMovil={visitanteMovil}
      alturaResponsiveResidente={isResident}
      marcadoresCompactos={visitanteMovil}
      mostrarEtiquetasTramo={mostrarNumerosTramo}
      mostrarPuntosAvance={mostrarPuntosAvance}
      mostrarMinitramosTerminados={!ocultarMinitramosTerminados}
      mapaConsolidado={mapaConsolidado}
      onTramoClick={handleTramoClick}
      onSegmentoVisitanteClick={
        isResident
          ? undefined
          : (segmento) => {
              if (esViewportMovil) {
                setTramoSeleccionado(segmento.tramo)
                setSegmentoDestacadoMovil(segmento)
                setPanelAbierto(false)
                setTramoVisitanteModal(null)
                solicitarEncuadreTramoEnMapa()
                return
              }
              setTramoVisitanteModal({
                tramo: segmento.tramo,
                segmentoDestacado: segmento,
              })
            }
      }
      atenuarTramosNoSeleccionados={atenuarTramosNoSeleccionadosEnMapa}
      encuadrarSeleccionToken={previewTramoMovilVisible ? encuadrarSeleccionToken : 0}
      encuadrarGeometria={segmentoDestacadoMovil?.geometria ?? null}
      encuadrarPaddingInferior={previewTramoMovilVisible ? (isResident ? 168 : 140) : 0}
      ubicacionUsuario={isResident ? ubicacionResidente : null}
      seguirUbicacionUsuario={isResident ? seguirUbicacionResidente : false}
      centrarUbicacionVersion={isResident ? centrarUbicacionKey : 0}
      puntoIdsParpadeoFrente={puntoIdsParpadeoFrente}
      jornadaPorPuntoFin={jornadaPorPuntoFin}
      controlesPantallaCompleta={
        isResident ? <MapaResidenteControlesPantallaCompleta /> : undefined
      }
      onPantallaCompletaChange={isResident ? setMapaPantallaCompleta : undefined}
      barraInferiorMapa={filtrosVisitanteMovil}
      abscisas={abscisas}
      mostrarAbscisas={mostrarAbscisas}
      abscisaSeleccionadaId={abscisaSheet?.id ?? null}
      onAbscisaClick={(a) => {
        setAbscisaSheet(a)
        setAbscisaSheetAbierta(true)
      }}
      escombreras={escombreras}
      mostrarEscombreras={capaEscombreras && mostrarEscombreras}
    />
  )

  return (
    <ProyectoModuloGuard modulo="mapaTramos">
      <div className="p-3 sm:p-6">
        <div className="mx-auto max-w-6xl space-y-4 sm:space-y-6">
          <Card className="border-foreground/10">
            {isResident ? (
              <CardHeader className="max-md:hidden pb-2">
                <div className="flex items-start gap-3">
                  <div className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg border border-foreground/10 bg-muted/80">
                    <MapIcon className="size-4" aria-hidden />
                  </div>
                  <div>
                    <CardTitle>Mapa interactivo</CardTitle>
                    <CardDescription className="hidden md:block">
                      Haga clic en un tramo para ver detalle y registrar avance (residente). Los
                      colores indican el estado de desasolve.
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
            ) : null}
            <CardContent
              className={cn(
                isResident ? "max-md:space-y-3 max-md:pt-3 space-y-4" : "space-y-4",
                visitante && "pt-4"
              )}
            >
              {error ? (
                <p className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                  {error}
                </p>
              ) : null}

              {visitante ? (
                <>
                  <MapaTramosKpisBar
                    kpis={kpis}
                    modo="stack"
                    chipsCarrusel={visitanteMovil}
                    accionesSuperiores={accionesReportesMaquinaria}
                  />
                  {visitanteMovil ? null : (
                    <p className="text-sm text-muted-foreground">
                      Pase el cursor sobre un tramo para ver avance del tramo; active «Mostrar puntos
                      A, B, C…» para consultar jornada y maquinaria por minitramo. Clic abre el
                      resumen.
                    </p>
                  )}
                  {visitanteMovil ? null : <MapaTramosLeyenda compact={visitanteMovil} />}
                  <div className="hidden md:block">
                    <MapaAsistenteChat
                      proyectoId={proyectoId}
                      tramos={tramos}
                      puntosAvance={puntosAvance}
                      perfil="visitante"
                      variant="inline"
                    />
                  </div>
                  {visitanteMovil ? null : (
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                      <div className="min-w-0 sm:flex-1">
                        <MapaTramosFiltroTramo
                          filtros={filtros}
                          tramos={tramosParaVista}
                          onChange={setFiltros}
                          selectId="filtro-tramo-visitante-inline"
                        />
                      </div>
                      <MapaOpcionesCapasMapa
                        vistaSoloTramos1a24={vistaSoloTramos1a24}
                        onVistaSoloTramos1a24Change={setVistaSoloTramos1a24}
                        mostrarNumerosTramo={mostrarNumerosTramo}
                        onMostrarNumerosTramoChange={setMostrarNumerosTramo}
                        mostrarPuntosAvance={mostrarPuntosAvance}
                        onMostrarPuntosAvanceChange={setMostrarPuntosAvance}
                        ocultarMinitramosTerminados={ocultarMinitramosTerminados}
                        onOcultarMinitramosTerminadosChange={setOcultarMinitramosTerminados}
                      mapaConsolidado={mapaConsolidado}
                      onMapaConsolidadoChange={setMapaConsolidado}
                      idPrefix="visitante"
                      perfil="visitante"
                      className="sm:max-w-md sm:flex-1"
                      habilitarCapaAbscisas={blindajeMapa}
                      mostrarAbscisas={mostrarAbscisas}
                      onMostrarAbscisasChange={setMostrarAbscisas}
                      habilitarCapaEscombreras={capaEscombreras}
                      mostrarEscombreras={mostrarEscombreras}
                      onMostrarEscombrerasChange={setMostrarEscombreras}
                    />
                    </div>
                  )}
                  <MapaTramosMapaConBarra>
                    {mapaLeaflet}
                    {previewTramoMovil}
                  </MapaTramosMapaConBarra>
                  <MapaAsistenteChat
                    proyectoId={proyectoId}
                    tramos={tramos}
                    puntosAvance={puntosAvance}
                    perfil="visitante"
                    variant="sheet"
                  />
                </>
              ) : (
                <MapaUbicacionResidenteProvider {...ubicacionResidenteProps}>
                  <div className="md:hidden">
                    <MapaTramosKpisBar
                      kpis={kpis}
                      modo="stack"
                      chipsCarrusel
                      compact
                      accionesSuperiores={accionesReportesMaquinaria}
                    />
                  </div>
                  <div className="hidden space-y-4 md:block">
                    <MapaOpcionesCapasMapa
                      vistaSoloTramos1a24={vistaSoloTramos1a24}
                      onVistaSoloTramos1a24Change={setVistaSoloTramos1a24}
                      mostrarNumerosTramo={mostrarNumerosTramo}
                      onMostrarNumerosTramoChange={setMostrarNumerosTramo}
                      mostrarPuntosAvance={mostrarPuntosAvance}
                      onMostrarPuntosAvanceChange={setMostrarPuntosAvance}
                      ocultarMinitramosTerminados={ocultarMinitramosTerminados}
                      onOcultarMinitramosTerminadosChange={setOcultarMinitramosTerminados}
                      mapaConsolidado={mapaConsolidado}
                      onMapaConsolidadoChange={setMapaConsolidado}
                      idPrefix="residente"
                      habilitarCapaAbscisas={blindajeMapa}
                      mostrarAbscisas={mostrarAbscisas}
                      onMostrarAbscisasChange={setMostrarAbscisas}
                      habilitarCapaEscombreras={capaEscombreras}
                      mostrarEscombreras={mostrarEscombreras}
                      onMostrarEscombrerasChange={setMostrarEscombreras}
                    />
                    <MapaUbicacionResidentePanel />
                    <MapaBuscarCoordenadasResidente />
                    <MapaAsistenteChat
                      proyectoId={proyectoId}
                      tramos={tramos}
                      puntosAvance={puntosAvance}
                      variant="inline"
                    />
                    <MapaTramosKpis kpis={kpis} />
                    <MapaTramosFiltros
                      filtros={filtros}
                      tramos={tramosParaVista}
                      semanas={semanasProgramadasUnicas(tramos)}
                      onChange={setFiltros}
                    />
                    <MapaTramosLeyenda />
                  </div>
                  <MapaTramosMapaConBarra
                    barraInferior={
                      mapaPantallaCompleta ? null : (
                        <div className="md:hidden">
                          <MapaUbicacionResidenteBarra />
                        </div>
                      )
                    }
                  >
                    {mapaLeaflet}
                    {previewTramoMovil}
                  </MapaTramosMapaConBarra>
                  {!mapaPantallaCompleta ? (
                    <div className="md:hidden">
                      <MapaBuscarCoordenadasResidente conBotonUbicacion />
                    </div>
                  ) : null}
                  <MapaAsistenteChat
                    proyectoId={proyectoId}
                    tramos={tramos}
                    puntosAvance={puntosAvance}
                    variant="sheet"
                  />
                  <div className="md:hidden">
                    <MapaTramosFiltrosSheet
                      filtros={filtros}
                      tramos={tramosParaVista}
                      semanas={semanasProgramadasUnicas(tramos)}
                      onChange={setFiltros}
                      triggerLabel="Filtros y capas"
                      camposFiltro={["estado", "tramo", "semana"]}
                      leyendaCompact
                      capas={{
                        vistaSoloTramos1a24,
                        onVistaSoloTramos1a24Change: setVistaSoloTramos1a24,
                        mostrarNumerosTramo,
                        onMostrarNumerosTramoChange: setMostrarNumerosTramo,
                        mostrarPuntosAvance,
                        onMostrarPuntosAvanceChange: setMostrarPuntosAvance,
                        ocultarMinitramosTerminados,
                        onOcultarMinitramosTerminadosChange: setOcultarMinitramosTerminados,
                        mapaConsolidado,
                        onMapaConsolidadoChange: setMapaConsolidado,
                        idPrefix: "residente-movil",
                        habilitarCapaAbscisas: blindajeMapa,
                        mostrarAbscisas,
                        onMostrarAbscisasChange: setMostrarAbscisas,
                        habilitarCapaEscombreras: capaEscombreras,
                        mostrarEscombreras,
                        onMostrarEscombrerasChange: setMostrarEscombreras,
                      }}
                    />
                  </div>
                </MapaUbicacionResidenteProvider>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <TramoDetallePanel
        tramo={tramoSeleccionado}
        open={panelAbierto}
        onOpenChange={setPanelAbierto}
        detalleEnBottomSheet={esViewportMovil}
        segmentoDestacado={segmentoDestacadoMovil}
        isResident={isResident}
        loading={saving}
        proyectoId={proyectoId}
        puntosAvance={puntosAvance}
        jornadaPorPuntoFin={jornadaPorPuntoFin}
        puntosRefreshKey={puntosRefreshKey}
        eliminandoId={eliminandoId}
        panelError={panelError}
        onClearPanelError={() => setPanelError(null)}
        onSubmit={handleSubmitTramo}
        onSolicitarConfirmacionAvance={handleSolicitarConfirmacion}
        onEliminarMinitramo={isResident ? handleEliminarMinitramo : undefined}
        onEditarMinitramo={isResident ? handleSolicitarEditarMinitramo : undefined}
        onEliminarPuntoHuérfano={isResident ? handleEliminarPuntoHuérfano : undefined}
        onEstadoMinitramoChange={isResident ? handleEstadoMinitramoChange : undefined}
        onEstadoPuntoChange={isResident ? handleEstadoPuntoChange : undefined}
        puntoIdsFrenteParpadeo={puntoIdsParpadeoFrente}
        onFrenteTrabajoParpadeo={
          isResident && tramoSeleccionado
            ? (puntoId) => void handleFrenteTrabajoParpadeo(tramoSeleccionado.id, puntoId)
            : undefined
        }
        guardandoEstadoMinitramoId={guardandoEstadoMinitramoId ?? guardandoFrenteParpadeoPuntoId}
        onEvidenciaSubida={() => void cargarDatos()}
        onGuardarOrigenInicio={isResident ? handleGuardarOrigenInicio : undefined}
        guardandoOrigen={guardandoOrigen}
        onReiniciarOrigenTramo={isResident ? handleReiniciarOrigenTramo : undefined}
        reiniciandoOrigen={reiniciandoOrigen}
        onRenumerarPuntosTramo={isResident ? handleRenumerarPuntosTramo : undefined}
        onAbrirReportarIncidencia={isResident ? handleAbrirReportarIncidencia : undefined}
        incidenciaExito={incidenciaExito}
        rutaMaquinaria={rutaObra(proyectoId, "maquinaria")}
      />

      <ReportarIncidenciaTramoModal
        open={incidenciaModalAbierto}
        tramo={tramoSeleccionado}
        loading={guardandoIncidencia}
        errorExterno={errorIncidencia}
        onGuardar={handleGuardarIncidencia}
        onCancel={() => {
          if (guardandoIncidencia) return
          setIncidenciaModalAbierto(false)
          setErrorIncidencia(null)
        }}
      />

      {visitante ? (
        <MapaSegmentoInfoModal
          open={tramoVisitanteModal !== null && !esViewportMovil}
          tramo={tramoVisitanteModal?.tramo ?? null}
          puntosAvance={puntosAvance}
          jornadaPorPuntoFin={jornadaPorPuntoFin}
          segmentoDestacado={tramoVisitanteModal?.segmentoDestacado ?? null}
          onClose={() => setTramoVisitanteModal(null)}
          onVerDetalleTramo={(tramo) => {
            setTramoVisitanteModal(null)
            handleTramoClick(tramo)
          }}
        />
      ) : null}

      <RegistrarPuntoOrigenDialog
        open={origenDesdeMapa !== null}
        tramo={origenDesdeMapa?.tramo ?? null}
        loading={guardandoOrigen}
        onConfirmar={handleConfirmarOrigenDesdeMapa}
        onCancel={() => {
          setOrigenDesdeMapa(null)
          setGpsPendienteTrasOrigen(null)
        }}
      />

      <AbscisaDetalleSheet
        abscisa={abscisaSheet}
        open={abscisaSheetAbierta}
        onOpenChange={setAbscisaSheetAbierta}
        onActualizada={(a) => {
          setAbscisas((prev) => prev.map((x) => (x.id === a.id ? a : x)))
          setAbscisaSheet(a)
        }}
      />

      <ConfirmarPuntoMinitramoModal
        open={confirmModalAbierto}
        propuestaInicial={propuestaConfirm}
        puntosPrevios={puntosPreviosConfirm}
        registroFotoId={confirmRegistroFotoId}
        modo={confirmModo}
        puntoId={confirmPuntoId}
        etiquetaMinitramo={editarEtiquetaMinitramo}
        estadoInicialMinitramo={editarEstadoInicial}
        loading={confirmandoAvance}
        loadingDetalle={confirmLoadingDetalle}
        errorExterno={errorConfirmacion}
        mostrarRegistrarJornada={isResident}
        onConfirm={handleConfirmarPunto}
        onCancel={cerrarConfirmacion}
      />
    </ProyectoModuloGuard>
  )
}
