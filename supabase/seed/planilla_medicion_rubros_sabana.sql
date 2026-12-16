-- Mediciones SABANA (planilla 2 final) — proyecto desasolve-canales
-- Ejecutar tras migration 20251024_planilla_medicion_rubros.sql

insert into public.planilla_medicion_rubros (
  proyecto_id,
  planilla_numero,
  rubro_id,
  cantidad_periodo,
  cantidad_acumulada_anterior,
  observaciones
) values
  -- Planilla 1 (período 26-oct – 24-nov-2026)
  ('desasolve-canales', 1, 1, 36.38, 0, 'SABANA P2: acum. anterior rub. 1'),
  ('desasolve-canales', 1, 2, 447697.52, 0, 'SABANA P2: acum. anterior rub. 2'),
  ('desasolve-canales', 1, 3, 40118.15, 0, 'SABANA P2: acum. anterior rub. 3'),
  ('desasolve-canales', 1, 4, 40118.15, 0, 'SABANA P2: acum. anterior rub. 4'),
  ('desasolve-canales', 1, 5, 1.14, 0, 'SABANA P2: acum. anterior rub. 5'),
  ('desasolve-canales', 1, 6, 54554.9, 0, 'SABANA P2: acum. anterior rub. 6'),
  ('desasolve-canales', 1, 7, 0, 0, 'SABANA'),
  ('desasolve-canales', 1, 8, 0, 0, 'SABANA'),
  -- Planilla 2 (período 26-nov – 25-dic-2026)
  ('desasolve-canales', 2, 1, 34.48, 36.38, 'SABANA planilla 2 final'),
  ('desasolve-canales', 2, 2, 315657, 447697.52, 'SABANA planilla 2 final'),
  ('desasolve-canales', 2, 3, 30040, 40118.15, 'SABANA planilla 2 final'),
  ('desasolve-canales', 2, 4, 30040, 40118.15, 'SABANA planilla 2 final'),
  ('desasolve-canales', 2, 5, 0.36, 1.14, 'SABANA planilla 2 final'),
  ('desasolve-canales', 2, 6, 17136, 54554.9, 'SABANA planilla 2 final'),
  ('desasolve-canales', 2, 7, 0, 0, 'SABANA planilla 2 final'),
  ('desasolve-canales', 2, 8, 0, 0, 'SABANA planilla 2 final'),
  ('desasolve-canales', 2, 9, 1, 0, 'SABANA planilla 2 final — Severino'),
  ('desasolve-canales', 2, 10, 1, 0, 'SABANA planilla 2 final — Severino'),
  ('desasolve-canales', 2, 11, 1, 0, 'SABANA planilla 2 final — Severino'),
  ('desasolve-canales', 2, 12, 1, 0, 'SABANA planilla 2 final — Severino'),
  ('desasolve-canales', 2, 13, 1, 0, 'SABANA planilla 2 final — Severino'),
  ('desasolve-canales', 2, 14, 1, 0, 'SABANA planilla 2 final — Severino'),
  ('desasolve-canales', 2, 15, 1, 0, 'SABANA planilla 2 final — Severino'),
  ('desasolve-canales', 2, 16, 1, 0, 'SABANA planilla 2 final — Severino'),
  ('desasolve-canales', 2, 17, 1, 0, 'SABANA planilla 2 final — Severino'),
  ('desasolve-canales', 2, 18, 1, 0, 'SABANA planilla 2 final — Severino')
on conflict (proyecto_id, planilla_numero, rubro_id) do update set
  cantidad_periodo = excluded.cantidad_periodo,
  cantidad_acumulada_anterior = excluded.cantidad_acumulada_anterior,
  observaciones = excluded.observaciones,
  updated_at = now();