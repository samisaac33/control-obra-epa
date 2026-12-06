"use client"

import Link from "next/link"
import { useEffect, useMemo, useState } from "react"
import { Plus, X } from "lucide-react"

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
  type FilaEquipoJornadaForm,
  type RegistrarJornadaFormState,
} from "@/src/components/mapa/registrar-jornada-tramo-utils"
import { useEsViewportMovil } from "@/src/hooks/useEsViewportMovil"
import {
  cargarEquiposMaquinariaProyecto,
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
  selectContentZIndexClass?: string
  required?: boolean
  equiposCatalogo?: ProyectoEquipoMaquinaria[]
  onEquiposCatalogoChange?: (equipos: ProyectoEquipoMaquinaria[]) => void
}

type FilaEquipoProps = {
  idPrefix: string
  index: number
  totalFilas: number
  fila: FilaEquipoJornadaForm
  equiposCatalogo: ProyectoEquipoMaquinaria[]
  cargandoEquipos: boolean
  disabled: boolean
  required: boolean
  usarSelectNativo: boolean
  selectContentZIndexClass: string
  idsElegidosEnOtrasFilas: Set<string>
  onChangeFila: (patch: Partial<FilaEquipoJornadaForm>) => void
  onQuitar: () => void
}

function FilaEquipoSelect({
  idPrefix,
  index,
  totalFilas,
  fila,
  equiposCatalogo,
  cargandoEquipos,
  disabled,
  required,
  usarSelectNativo,
  selectContentZIndexClass,
  idsElegidosEnOtrasFilas,
  onChangeFila,
  onQuitar,
}: FilaEquipoProps) {
  const selectId = `${idPrefix}-equipo-${index}`
  const horasId = `${idPrefix}-horas-${index}`
  const etiquetaFila =
    totalFilas > 1 ? `Equipo / maquinaria ${index + 1}` : "Equipo / maquinaria"

  const opciones = equiposCatalogo.filter(
    (item) => item.id === fila.equipoSeleccionId || !idsElegidosEnOtrasFilas.has(item.id)
  )

  return (
    <div className="flex items-start gap-2">
      <div className="min-w-0 flex-1 space-y-2">
        <div className="space-y-1.5">
          <Label htmlFor={selectId} className={cn(index > 0 && totalFilas > 1 && "sr-only")}>
            {index === 0 ? etiquetaFila : `Equipo ${index + 1}`}
          </Label>
        {usarSelectNativo ? (
          <select
            id={selectId}
            required={required && index === 0}
            disabled={disabled}
            value={fila.equipoSeleccionId}
            onChange={(event) => onChangeFila({ equipoSeleccionId: event.target.value })}
            className={cn(
              "h-10 w-full rounded-lg border border-input bg-transparent px-2.5 py-1 text-base transition-colors outline-none",
              "focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50",
              "disabled:cursor-not-allowed disabled:opacity-50 md:text-sm dark:bg-input/30"
            )}
          >
            <option value="" disabled={fila.equipoSeleccionId !== ""}>
              {cargandoEquipos ? "Cargando equipos…" : "Seleccione un equipo"}
            </option>
            {opciones.map((item) => (
              <option key={item.id} value={item.id}>
                {item.nombre}
              </option>
            ))}
            {fila.equipoSeleccionId === EQUIPO_OTRO_VALUE ? (
              <option value={EQUIPO_OTRO_VALUE}>Otro (texto libre)…</option>
            ) : null}
          </select>
        ) : (
          <Select
            value={fila.equipoSeleccionId || undefined}
            onValueChange={(value) => onChangeFila({ equipoSeleccionId: value })}
            disabled={disabled}
          >
            <SelectTrigger id={selectId} className="h-10 w-full">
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
              {opciones.map((item) => (
                <SelectItem key={item.id} value={item.id}>
                  {item.nombre}
                </SelectItem>
              ))}
              {fila.equipoSeleccionId === EQUIPO_OTRO_VALUE ? (
                <SelectItem value={EQUIPO_OTRO_VALUE}>Otro (texto libre)…</SelectItem>
              ) : null}
            </SelectContent>
          </Select>
        )}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={horasId}>Horas de trabajo (opcional)</Label>
          <Input
            id={horasId}
            type="number"
            min={0}
            step={0.5}
            disabled={disabled}
            value={fila.horas}
            onChange={(e) => onChangeFila({ horas: e.target.value })}
          />
        </div>
      </div>
      {totalFilas > 1 ? (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="mt-1 shrink-0 self-center text-muted-foreground"
          disabled={disabled}
          onClick={onQuitar}
          aria-label={`Quitar equipo ${index + 1}`}
        >
          <X className="size-4" />
        </Button>
      ) : null}
    </div>
  )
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
}: RegistrarJornadaTramoFieldsProps) {
  const supabase = useMemo(() => createClient(), [])
  const esViewportMovil = useEsViewportMovil()
  const usarSelectNativoEquipo = esViewportMovil

  const [equiposCatalogoLocal, setEquiposCatalogoLocal] = useState<ProyectoEquipoMaquinaria[] | null>(
    null
  )

  const equiposCatalogo = equiposCatalogoProp ?? equiposCatalogoLocal ?? []
  const cargandoEquipos =
    equiposCatalogoProp == null && equiposCatalogoLocal === null && Boolean(proyectoId)

  useEffect(() => {
    if (equiposCatalogoProp != null || !proyectoId) return
    let cancelado = false
    void cargarEquiposMaquinariaProyecto(supabase, proyectoId, { soloActivos: true })
      .then((data) => {
        if (!cancelado) {
          setEquiposCatalogoLocal(data)
          onEquiposCatalogoChange?.(data)
        }
      })
      .catch(() => {
        if (!cancelado) setEquiposCatalogoLocal([])
      })
    return () => {
      cancelado = true
    }
  }, [equiposCatalogoProp, proyectoId, supabase, onEquiposCatalogoChange])

  const filas =
    values.filasEquipo.length > 0
      ? values.filasEquipo
      : [{ equipoSeleccionId: "", horas: "" }]
  const mostrarEquipoOtro = filas.some((f) => f.equipoSeleccionId === EQUIPO_OTRO_VALUE)
  const camposDeshabilitados = disabled || cargandoEquipos

  const idsCatalogoElegidos = new Set(
    filas.map((f) => f.equipoSeleccionId.trim()).filter((id) => id && id !== EQUIPO_OTRO_VALUE)
  )
  const puedeAnadirOtraFila = equiposCatalogo.some((e) => !idsCatalogoElegidos.has(e.id))

  function actualizarFila(index: number, patch: Partial<FilaEquipoJornadaForm>) {
    const siguientes = filas.map((fila, i) => (i === index ? { ...fila, ...patch } : fila))
    const limpiarOtro =
      patch.equipoSeleccionId != null && patch.equipoSeleccionId !== EQUIPO_OTRO_VALUE
    onChange({
      filasEquipo: siguientes,
      ...(limpiarOtro ? { equipoOtroTexto: "" } : {}),
    })
  }

  function quitarFila(index: number) {
    const siguientes = filas.filter((_, i) => i !== index)
    onChange({
      filasEquipo:
        siguientes.length > 0 ? siguientes : [{ equipoSeleccionId: "", horas: "" }],
    })
  }

  function anadirFilaEquipo() {
    onChange({ filasEquipo: [...filas, { equipoSeleccionId: "", horas: "" }] })
  }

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

      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm font-medium leading-none">Equipo / maquinaria</span>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-8 gap-1 px-2 text-primary"
            disabled={camposDeshabilitados || !puedeAnadirOtraFila}
            onClick={anadirFilaEquipo}
          >
            <Plus className="size-4" aria-hidden />
            Otro equipo
          </Button>
        </div>

        <div className="space-y-2">
          {filas.map((fila, index) => {
            const idsEnOtrasFilas = new Set(
              filas
                .filter((f, i) => i !== index && f.equipoSeleccionId && f.equipoSeleccionId !== EQUIPO_OTRO_VALUE)
                .map((f) => f.equipoSeleccionId)
            )
            return (
              <FilaEquipoSelect
                key={`${idPrefix}-equipo-row-${index}`}
                idPrefix={idPrefix}
                index={index}
                totalFilas={filas.length}
                fila={fila}
                equiposCatalogo={equiposCatalogo}
                cargandoEquipos={cargandoEquipos}
                disabled={camposDeshabilitados}
                required={required}
                usarSelectNativo={usarSelectNativoEquipo}
                selectContentZIndexClass={selectContentZIndexClass}
                idsElegidosEnOtrasFilas={idsEnOtrasFilas}
                onChangeFila={(patch) => actualizarFila(index, patch)}
                onQuitar={() => quitarFila(index)}
              />
            )
          })}
        </div>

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
          <Input
            id={`${idPrefix}-equipo-otro`}
            required={required}
            disabled={camposDeshabilitados}
            placeholder="Nombre del equipo (registro antiguo)"
            value={values.equipoOtroTexto}
            onChange={(e) => onChange({ equipoOtroTexto: e.target.value })}
            aria-label="Equipo en texto libre"
          />
        ) : null}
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