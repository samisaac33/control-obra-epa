"use client"

import Link from "next/link"
import { useEffect, useMemo, useState } from "react"
import { Plus } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import {
  EQUIPO_OTRO_VALUE,
  type RegistrarJornadaFormState,
} from "@/src/components/mapa/registrar-jornada-tramo-utils"
import { useEsViewportMovil } from "@/src/hooks/useEsViewportMovil"
import {
  cargarEquiposMaquinariaProyecto,
  crearEquipoMaquinaria,
  type ProyectoEquipoMaquinaria,
} from "@/src/lib/proyecto-equipos-maquinaria"
import { createClient } from "@/src/lib/supabase/client"
import { rutaObra } from "@/src/lib/rutas-proyecto"

type RegistrarJornadaTramoFieldsProps = {
  proyectoId: string
  idPrefix: string
  values: RegistrarJornadaFormState
  onChange: (patch: Partial<RegistrarJornadaFormState>) => void
  disabled?: boolean
  /** z-index del Select Radix (p. ej. 90 dentro del modal confirmar punto). */
  selectContentZIndexClass?: string
  required?: boolean
  /** Catálogo controlado por el padre (p. ej. modal confirmar punto). */
  equiposCatalogo?: ProyectoEquipoMaquinaria[]
  onEquiposCatalogoChange?: (equipos: ProyectoEquipoMaquinaria[]) => void
  permitirAgregarEquipoCatalogo?: boolean
}

export function RegistrarJornadaTramoFields({
  proyectoId,
  idPrefix,
  values,
  onChange,
  disabled = false,
  selectContentZIndexClass = "z-[100]",
  required = true,
  equiposCatalogo: equiposCatalogoProp,
  onEquiposCatalogoChange,
  permitirAgregarEquipoCatalogo = true,
}: RegistrarJornadaTramoFieldsProps) {
  const supabase = useMemo(() => createClient(), [])
  const esViewportMovil = useEsViewportMovil()
  const usarSelectNativoEquipo = esViewportMovil

  const [equiposCatalogoLocal, setEquiposCatalogoLocal] = useState<ProyectoEquipoMaquinaria[] | null>(
    null
  )
  const [cargandoEquiposLocal, setCargandoEquiposLocal] = useState(false)

  const equiposCatalogo = equiposCatalogoProp ?? equiposCatalogoLocal ?? []
  const cargandoEquipos =
    equiposCatalogoProp == null && equiposCatalogoLocal === null && Boolean(proyectoId)

  const [agregarEquipoAbierto, setAgregarEquipoAbierto] = useState(false)
  const [nombreNuevoEquipo, setNombreNuevoEquipo] = useState("")
  const [guardandoNuevoEquipo, setGuardandoNuevoEquipo] = useState(false)
  const [errorNuevoEquipo, setErrorNuevoEquipo] = useState<string | null>(null)

  function actualizarCatalogo(equipos: ProyectoEquipoMaquinaria[]) {
    if (equiposCatalogoProp != null && onEquiposCatalogoChange) {
      onEquiposCatalogoChange(equipos)
    } else {
      setEquiposCatalogoLocal(equipos)
    }
  }

  useEffect(() => {
    if (equiposCatalogoProp != null || !proyectoId) return
    let cancelado = false
    setCargandoEquiposLocal(true)
    void cargarEquiposMaquinariaProyecto(supabase, proyectoId, { soloActivos: true })
      .then((data) => {
        if (!cancelado) setEquiposCatalogoLocal(data)
      })
      .catch(() => {
        if (!cancelado) setEquiposCatalogoLocal([])
      })
      .finally(() => {
        if (!cancelado) setCargandoEquiposLocal(false)
      })
    return () => {
      cancelado = true
    }
  }, [equiposCatalogoProp, proyectoId, supabase])

  async function handleAgregarEquipoCatalogo() {
    const nombre = nombreNuevoEquipo.trim()
    if (!nombre || !proyectoId) return
    setGuardandoNuevoEquipo(true)
    setErrorNuevoEquipo(null)
    try {
      const existente = equiposCatalogo.find(
        (e) => e.nombre.trim().toLowerCase() === nombre.toLowerCase()
      )
      if (existente) {
        onChange({ equipoSeleccionId: existente.id, equipoOtroTexto: "" })
        setAgregarEquipoAbierto(false)
        setNombreNuevoEquipo("")
        return
      }
      const creado = await crearEquipoMaquinaria(supabase, proyectoId, nombre)
      const actualizados = [...equiposCatalogo, creado].sort((a, b) =>
        a.nombre.localeCompare(b.nombre, "es")
      )
      actualizarCatalogo(actualizados)
      onChange({ equipoSeleccionId: creado.id, equipoOtroTexto: "" })
      setAgregarEquipoAbierto(false)
      setNombreNuevoEquipo("")
    } catch (err) {
      setErrorNuevoEquipo(
        err instanceof Error ? err.message : "No se pudo agregar el equipo al catálogo."
      )
    } finally {
      setGuardandoNuevoEquipo(false)
    }
  }

  const mostrarEquipoOtro = values.equipoSeleccionId === EQUIPO_OTRO_VALUE
  const camposDeshabilitados = disabled || cargandoEquipos || guardandoNuevoEquipo

  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor={`${idPrefix}-fecha`}>Fecha</Label>
          <Input
            id={`${idPrefix}-fecha`}
            type="date"
            required={required}
            disabled={camposDeshabilitados}
            value={values.fecha}
            onChange={(e) => onChange({ fecha: e.target.value })}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={`${idPrefix}-metros`}>Metros desazolvados</Label>
          <Input
            id={`${idPrefix}-metros`}
            type="number"
            min={0}
            step={0.1}
            required={required}
            disabled={camposDeshabilitados}
            placeholder="Ej. 120"
            value={values.metros}
            onChange={(e) => onChange({ metros: e.target.value })}
          />
        </div>
      </div>
      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Label htmlFor={`${idPrefix}-equipo`}>Equipo / maquinaria</Label>
          {permitirAgregarEquipoCatalogo ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-8 gap-1 px-2 text-primary"
              disabled={disabled || cargandoEquipos}
              onClick={() => {
                setAgregarEquipoAbierto((prev) => !prev)
                setErrorNuevoEquipo(null)
              }}
            >
              <Plus className="size-4" aria-hidden />
              Nuevo equipo
            </Button>
          ) : null}
        </div>
        {agregarEquipoAbierto && permitirAgregarEquipoCatalogo ? (
          <div className="space-y-2 rounded-lg border border-dashed border-primary/30 bg-primary/5 p-3">
            <Label htmlFor={`${idPrefix}-equipo-nuevo`} className="text-xs text-muted-foreground">
              Nombre del equipo (se guarda en el catálogo del proyecto)
            </Label>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <Input
                id={`${idPrefix}-equipo-nuevo`}
                value={nombreNuevoEquipo}
                disabled={guardandoNuevoEquipo}
                placeholder="Ej. Brazo largo"
                onChange={(e) => setNombreNuevoEquipo(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault()
                    void handleAgregarEquipoCatalogo()
                  }
                }}
              />
              <Button
                type="button"
                size="sm"
                disabled={guardandoNuevoEquipo || !nombreNuevoEquipo.trim()}
                onClick={() => void handleAgregarEquipoCatalogo()}
              >
                {guardandoNuevoEquipo ? "Guardando…" : "Agregar"}
              </Button>
            </div>
            {errorNuevoEquipo ? (
              <p className="text-xs text-destructive" role="alert">
                {errorNuevoEquipo}
              </p>
            ) : null}
          </div>
        ) : null}
        {usarSelectNativoEquipo ? (
          <select
            id={`${idPrefix}-equipo`}
            required={required}
            disabled={camposDeshabilitados}
            value={values.equipoSeleccionId}
            onChange={(event) => {
              const value = event.target.value
              onChange({
                equipoSeleccionId: value,
                equipoOtroTexto: value === EQUIPO_OTRO_VALUE ? values.equipoOtroTexto : "",
              })
            }}
            className={cn(
              "h-10 w-full rounded-lg border border-input bg-transparent px-2.5 py-1 text-base transition-colors outline-none",
              "focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50",
              "disabled:cursor-not-allowed disabled:opacity-50 md:text-sm dark:bg-input/30"
            )}
          >
            <option value="" disabled={values.equipoSeleccionId !== ""}>
              {cargandoEquipos ? "Cargando equipos…" : "Seleccione un equipo"}
            </option>
            {equiposCatalogo.map((item) => (
              <option key={item.id} value={item.id}>
                {item.nombre}
              </option>
            ))}
            <option value={EQUIPO_OTRO_VALUE}>Nuevo equipo (escribir aquí)…</option>
          </select>
        ) : (
          <Select
            value={values.equipoSeleccionId || undefined}
            onValueChange={(value) => {
              onChange({
                equipoSeleccionId: value,
                equipoOtroTexto: value === EQUIPO_OTRO_VALUE ? values.equipoOtroTexto : "",
              })
            }}
            disabled={camposDeshabilitados}
          >
            <SelectTrigger id={`${idPrefix}-equipo`} className="h-10 w-full">
              <SelectValue
                placeholder={cargandoEquipos ? "Cargando equipos…" : "Seleccione un equipo"}
              />
            </SelectTrigger>
            <SelectContent
              position="popper"
              side="bottom"
              className={cn(
                selectContentZIndexClass,
                "max-h-[min(16rem,50dvh)] w-(--radix-select-trigger-width)"
              )}
            >
              {equiposCatalogo.map((item) => (
                <SelectItem key={item.id} value={item.id}>
                  {item.nombre}
                </SelectItem>
              ))}
              <SelectItem value={EQUIPO_OTRO_VALUE}>Nuevo equipo (escribir aquí)…</SelectItem>
            </SelectContent>
          </Select>
        )}
        {equiposCatalogo.length === 0 && !cargandoEquipos ? (
          <p className="text-xs text-muted-foreground">
            No hay equipos en el catálogo.{" "}
            <Link
              href={rutaObra(proyectoId, "maquinaria")}
              className="font-medium text-primary underline-offset-4 hover:underline"
            >
              Regístrelos en Maquinaria
            </Link>
            .
          </p>
        ) : null}
        {mostrarEquipoOtro ? (
          <div className="mt-2 space-y-1">
            <Input
              id={`${idPrefix}-equipo-otro`}
              required={required}
              disabled={camposDeshabilitados}
              placeholder="Nombre del equipo"
              value={values.equipoOtroTexto}
              onChange={(e) => onChange({ equipoOtroTexto: e.target.value })}
              aria-label="Nombre del nuevo equipo"
            />
            <p className="text-xs text-muted-foreground">
              Se añadirá al catálogo al guardar los cambios del minitramo.
            </p>
          </div>
        ) : null}
      </div>
      <div className="space-y-1.5">
        <Label htmlFor={`${idPrefix}-horas`}>Horas de trabajo (opcional)</Label>
        <Input
          id={`${idPrefix}-horas`}
          type="number"
          min={0}
          step={0.5}
          disabled={camposDeshabilitados}
          value={values.horas}
          onChange={(e) => onChange({ horas: e.target.value })}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor={`${idPrefix}-obs`}>Observaciones (opcional)</Label>
        <Textarea
          id={`${idPrefix}-obs`}
          rows={2}
          disabled={camposDeshabilitados}
          value={values.observaciones}
          onChange={(e) => onChange({ observaciones: e.target.value })}
        />
      </div>
    </div>
  )
}
