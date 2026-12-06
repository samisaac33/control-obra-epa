-- Varias filas de maquinaria (un equipo + horas cada una) por el mismo minitramo (punto_avance_id).

drop index if exists public.tramo_registros_maquinaria_punto_avance_id_idx;

create index if not exists tramo_registros_maquinaria_punto_avance_id_idx
  on public.tramo_registros_maquinaria (punto_avance_id)
  where punto_avance_id is not null;