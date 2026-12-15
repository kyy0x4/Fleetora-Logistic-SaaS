-- Fleetora: view & RPC untuk dashboard Eco Driving + Leadtime.
-- Tujuan: frontend Vercel membaca Supabase langsung dengan anon key tanpa membuka tabel dasar.
-- Tabel eco_driving_violations tetap RLS untuk authenticated saja; view/function di bawah
-- dimiliki postgres (bypass RLS) dan hanya mengekspos output yang didefinisikan di sini.
-- Jalankan di Supabase SQL Editor atau via psql dengan DATABASE_URL.

-- ---------------------------------------------------------------------------
-- View ter-parse: tanggal teks campuran ('06 Okt 2026' & '01-Apr-26') -> date,
-- kategori & severity dihitung di SQL.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE VIEW public.fleetora_eco_parsed AS
WITH parsed AS (
  SELECT
    v.id,
    v.driver_id,
    coalesce(v."Latitude", '') AS lat_raw,
    coalesce(v."Longitude", '') AS lng_raw,
    v."Plat Nomor" AS plate,
    v."Pengemudi" AS driver,
    v."Jenis Peringatan" AS jenis,
    coalesce(nullif(v."Tingkat Urgensi", ''), '-') AS urgensi,
    coalesce(v."Detail", '') AS detail,
    coalesce(v."Lokasi", '') AS lokasi,
    coalesce(v."Waktu", '') AS waktu,
    coalesce(v."Customer", '') AS customer,
    coalesce(v."Area", '') AS area,
    CASE
      WHEN v."Tanggal" ~ '^[0-9]{2}-[A-Za-z]{3}-[0-9]{2}$' THEN
        CASE WHEN mon1 IS NULL THEN NULL
          ELSE make_date(2000 + split_part(v."Tanggal", '-', 3)::int, mon1, split_part(v."Tanggal", '-', 1)::int) END
      WHEN v."Tanggal" ~ '^[0-9]{1,2} [A-Za-z]{3} [0-9]{4}$' THEN
        CASE WHEN mon2 IS NULL THEN NULL
          ELSE make_date(split_part(v."Tanggal", ' ', 3)::int, mon2, split_part(v."Tanggal", ' ', 1)::int) END
      ELSE NULL
    END AS d
  FROM public.eco_driving_violations v
  CROSS JOIN LATERAL (SELECT CASE split_part(v."Tanggal", '-', 2)
      WHEN 'Jan' THEN 1 WHEN 'Feb' THEN 2 WHEN 'Mar' THEN 3 WHEN 'Apr' THEN 4
      WHEN 'Mei' THEN 5 WHEN 'May' THEN 5 WHEN 'Jun' THEN 6 WHEN 'Jul' THEN 7
      WHEN 'Agu' THEN 8 WHEN 'Aug' THEN 8 WHEN 'Sep' THEN 9
      WHEN 'Okt' THEN 10 WHEN 'Oct' THEN 10 WHEN 'Nov' THEN 11
      WHEN 'Des' THEN 12 WHEN 'Dec' THEN 12 END AS mon1) m1
  CROSS JOIN LATERAL (SELECT CASE split_part(v."Tanggal", ' ', 2)
      WHEN 'Jan' THEN 1 WHEN 'Feb' THEN 2 WHEN 'Mar' THEN 3 WHEN 'Apr' THEN 4
      WHEN 'Mei' THEN 5 WHEN 'May' THEN 5 WHEN 'Jun' THEN 6 WHEN 'Jul' THEN 7
      WHEN 'Agu' THEN 8 WHEN 'Aug' THEN 8 WHEN 'Sep' THEN 9
      WHEN 'Okt' THEN 10 WHEN 'Oct' THEN 10 WHEN 'Nov' THEN 11
      WHEN 'Des' THEN 12 WHEN 'Dec' THEN 12 END AS mon2) m2
)
SELECT
  id, driver_id, lat_raw, lng_raw, plate, driver, jenis, urgensi, detail, lokasi, waktu, customer, area, d,
  CASE jenis
    WHEN 'Perlambatan Mendadak' THEN 'pengereman'
    WHEN 'Kecepatan Melebihi Batas Aman' THEN 'overspeed'
    WHEN 'Akselerasi Mendadak' THEN 'akselerasi'
    ELSE 'tikungan'
  END AS category,
  CASE
    WHEN urgensi = 'Penting' THEN 'KRITIS'
    WHEN jenis = 'Kecepatan Melebihi Batas Aman' AND detail ~ '^[0-9]+(\.[0-9]+)?$' AND detail::numeric >= 90 THEN 'KRITIS'
    WHEN jenis = 'Kecepatan Melebihi Batas Aman' AND detail ~ '^[0-9]+(\.[0-9]+)?$' AND detail::numeric >= 75 THEN 'PERINGATAN'
    WHEN jenis = 'Kecepatan Melebihi Batas Aman' AND detail ~ '^[0-9]+(\.[0-9]+)?$' THEN 'RINGAN'
    ELSE 'PERINGATAN'
  END AS severity
FROM parsed;

CREATE OR REPLACE VIEW public.fleetora_eco_customers AS
SELECT "Customer" AS value, count(*)::int AS count
FROM public.eco_driving_violations
WHERE coalesce("Customer", '') <> ''
GROUP BY 1;

CREATE OR REPLACE VIEW public.fleetora_eco_areas AS
SELECT "Area" AS value, count(*)::int AS count
FROM public.eco_driving_violations
WHERE coalesce("Area", '') <> ''
GROUP BY 1;

-- ---------------------------------------------------------------------------
-- RPC: tren pelanggaran per hari (stacked per kategori)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.fleetora_eco_trend(
  p_start date DEFAULT NULL,
  p_end date DEFAULT NULL,
  p_days int DEFAULT 14,
  p_customer text DEFAULT NULL,
  p_area text DEFAULT NULL
)
RETURNS TABLE(bucket date, total int, overspeed int, pengereman int, akselerasi int, tikungan int)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  WITH mx AS (SELECT max(d) AS m FROM public.fleetora_eco_parsed),
  bounds1 AS (
    SELECT coalesce(p_start, mx.m - (greatest(coalesce(nullif(p_days, 0), 14), 1) - 1)) AS rs,
           coalesce(p_end, mx.m) AS re
    FROM mx
  ),
  bounds AS (
    SELECT LEAST(rs, re) AS s, LEAST(GREATEST(rs, re), LEAST(rs, re) + 91) AS e FROM bounds1
  ),
  days AS (SELECT generate_series(bounds.s, bounds.e, INTERVAL '1 day')::date AS d FROM bounds)
  SELECT
    days.d AS bucket,
    count(p.jenis)::int AS total,
    count(*) FILTER (WHERE p.jenis = 'Kecepatan Melebihi Batas Aman')::int AS overspeed,
    count(*) FILTER (WHERE p.jenis = 'Perlambatan Mendadak')::int AS pengereman,
    count(*) FILTER (WHERE p.jenis = 'Akselerasi Mendadak')::int AS akselerasi,
    count(*) FILTER (WHERE p.jenis = 'Tikungan Tajam')::int AS tikungan
  FROM days
  LEFT JOIN public.fleetora_eco_parsed p ON p.d = days.d
    AND (p_customer IS NULL OR p.customer = p_customer)
    AND (p_area IS NULL OR p.area = p_area)
  GROUP BY days.d
  ORDER BY days.d;
$$;

-- ---------------------------------------------------------------------------
-- RPC: tren leadtime (7hari | 30hari | kuartal)
-- Ontime = Evaluasi Kedatangan CC in ('OnTime','Advance','On Time'); Delay terpisah.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.fleetora_leadtime_trend(p_range text DEFAULT '7hari')
RETURNS TABLE(bucket date, ontime_count int, delay_count int, trips int)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF p_range = '30hari' THEN
    RETURN QUERY
    WITH mx AS (SELECT max(tanggal) AS m FROM public.leadtimes WHERE tanggal >= DATE '2020-01-01'),
    buckets AS (
      SELECT g AS idx, (mx.m - g * 4 - 3)::date AS s, (mx.m - g * 4)::date AS e
      FROM mx, generate_series(0, 7) AS g
    )
    SELECT b.s,
      count(*) FILTER (WHERE l.status_info->>'Evaluasi Kedatangan CC' IN ('OnTime', 'Advance', 'On Time'))::int,
      count(*) FILTER (WHERE l.status_info->>'Evaluasi Kedatangan CC' = 'Delay')::int,
      count(*) FILTER (WHERE l.status_info->>'Evaluasi Kedatangan CC' IS NOT NULL)::int
    FROM buckets b
    LEFT JOIN public.leadtimes l ON l.tanggal BETWEEN b.s AND b.e
      AND l.status_info->>'Evaluasi Kedatangan CC' IS NOT NULL
    GROUP BY b.s, b.idx
    ORDER BY b.idx DESC;
  ELSIF p_range = 'kuartal' THEN
    RETURN QUERY
    WITH mx AS (SELECT max(tanggal) AS m FROM public.leadtimes WHERE tanggal >= DATE '2020-01-01'),
    months AS (
      SELECT generate_series(
        date_trunc('month', mx.m) - INTERVAL '2 months',
        date_trunc('month', mx.m),
        INTERVAL '1 month'
      )::date AS mth
      FROM mx
    )
    SELECT months.mth,
      count(*) FILTER (WHERE l.status_info->>'Evaluasi Kedatangan CC' IN ('OnTime', 'Advance', 'On Time'))::int,
      count(*) FILTER (WHERE l.status_info->>'Evaluasi Kedatangan CC' = 'Delay')::int,
      count(*) FILTER (WHERE l.status_info->>'Evaluasi Kedatangan CC' IS NOT NULL)::int
    FROM months
    LEFT JOIN public.leadtimes l ON date_trunc('month', l.tanggal) = months.mth
      AND l.status_info->>'Evaluasi Kedatangan CC' IS NOT NULL
    GROUP BY months.mth
    ORDER BY months.mth;
  ELSE
    RETURN QUERY
    WITH mx AS (SELECT max(tanggal) AS m FROM public.leadtimes WHERE tanggal >= DATE '2020-01-01'),
    days AS (SELECT generate_series(mx.m - 6, mx.m, INTERVAL '1 day')::date AS d FROM mx)
    SELECT days.d,
      count(*) FILTER (WHERE l.status_info->>'Evaluasi Kedatangan CC' IN ('OnTime', 'Advance', 'On Time'))::int,
      count(*) FILTER (WHERE l.status_info->>'Evaluasi Kedatangan CC' = 'Delay')::int,
      count(*) FILTER (WHERE l.status_info->>'Evaluasi Kedatangan CC' IS NOT NULL)::int
    FROM days
    LEFT JOIN public.leadtimes l ON l.tanggal = days.d
      AND l.status_info->>'Evaluasi Kedatangan CC' IS NOT NULL
    GROUP BY days.d
    ORDER BY days.d;
  END IF;
END;
$$;

-- ---------------------------------------------------------------------------
-- RPC: ranking driver (violators terbanyak | safest nol pelanggaran)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.fleetora_eco_top_drivers(
  p_mode text DEFAULT 'violators',
  p_start date DEFAULT NULL,
  p_end date DEFAULT NULL,
  p_days int DEFAULT 30,
  p_customer text DEFAULT NULL,
  p_area text DEFAULT NULL,
  p_category text DEFAULT 'semua',
  p_limit int DEFAULT 10
)
RETURNS TABLE(driver text, plate text, violations int, kritis int, score int)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_start date;
  v_end date;
  v_jenis text;
  tmp date;
BEGIN
  SELECT max(d) INTO v_end FROM public.fleetora_eco_parsed;
  v_start := coalesce(p_start, v_end - (greatest(coalesce(nullif(p_days, 0), 30), 1) - 1));
  v_end := coalesce(p_end, v_end);
  IF v_start > v_end THEN
    tmp := v_start;
    v_start := v_end;
    v_end := tmp;
  END IF;
  v_jenis := CASE p_category
    WHEN 'pengereman' THEN 'Perlambatan Mendadak'
    WHEN 'overspeed' THEN 'Kecepatan Melebihi Batas Aman'
    WHEN 'akselerasi' THEN 'Akselerasi Mendadak'
    WHEN 'tikungan' THEN 'Tikungan Tajam'
    ELSE 'semua'
  END;

  IF p_mode = 'safest' THEN
    RETURN QUERY
    SELECT drv.name::text, coalesce(drv.no_polisi, '')::text, count(p.id)::int, 0, 0
    FROM public.drivers drv
    LEFT JOIN public.fleetora_eco_parsed p ON p.driver_id = drv.id
      AND p.d BETWEEN v_start AND v_end
      AND (p_customer IS NULL OR p.customer = p_customer)
      AND (p_area IS NULL OR p.area = p_area)
      AND (v_jenis = 'semua' OR p.jenis = v_jenis)
    GROUP BY drv.name, drv.no_polisi
    ORDER BY count(p.id) ASC, drv.name ASC
    LIMIT greatest(coalesce(p_limit, 10), 1);
  ELSE
    RETURN QUERY
    WITH scored AS (
      SELECT *,
        (CASE jenis
           WHEN 'Kecepatan Melebihi Batas Aman' THEN 3
           WHEN 'Perlambatan Mendadak' THEN 2
           WHEN 'Tikungan Tajam' THEN 2
           ELSE 1
         END) AS score_base
      FROM public.fleetora_eco_parsed
    )
    SELECT s.driver::text,
      mode() WITHIN GROUP (ORDER BY s.plate)::text,
      count(*)::int,
      count(*) FILTER (WHERE s.severity = 'KRITIS')::int,
      sum(s.score_base + (CASE WHEN s.severity = 'KRITIS' THEN 1 ELSE 0 END))::int
    FROM scored s
    WHERE s.d BETWEEN v_start AND v_end AND s.driver <> ''
      AND (p_customer IS NULL OR s.customer = p_customer)
      AND (p_area IS NULL OR s.area = p_area)
      AND (v_jenis = 'semua' OR s.jenis = v_jenis)
    GROUP BY s.driver
    ORDER BY count(*) DESC, count(*) FILTER (WHERE s.severity = 'KRITIS') DESC, s.driver ASC
    LIMIT greatest(coalesce(p_limit, 10), 1);
  END IF;
END;
$$;

-- ---------------------------------------------------------------------------
-- RPC: titik peta pelanggaran (koordinat valid saja)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.fleetora_eco_map_points(
  p_start date DEFAULT NULL,
  p_end date DEFAULT NULL,
  p_days int DEFAULT 30,
  p_customer text DEFAULT NULL,
  p_area text DEFAULT NULL,
  p_category text DEFAULT 'semua',
  p_limit int DEFAULT 250
)
RETURNS TABLE(lat double precision, lng double precision, category text, severity text,
              driver text, plate text, location text, detail text, waktu text, d date)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_start date;
  v_end date;
  v_max date;
  tmp date;
BEGIN
  IF p_start IS NOT NULL AND p_end IS NOT NULL THEN
    v_start := LEAST(p_start, p_end);
    v_end := GREATEST(p_start, p_end);
  ELSE
    SELECT max(d) INTO v_max FROM public.fleetora_eco_parsed;
    v_start := coalesce(p_start, v_max - (greatest(coalesce(nullif(p_days, 0), 30), 1) - 1));
    v_end := coalesce(p_end, v_max);
    IF v_start > v_end THEN
      tmp := v_start;
      v_start := v_end;
      v_end := tmp;
    END IF;
  END IF;

  RETURN QUERY
  SELECT
    p.lat_raw::double precision,
    p.lng_raw::double precision,
    p.category,
    p.severity,
    p.driver,
    p.plate,
    p.lokasi,
    p.detail,
    p.waktu,
    p.d
  FROM public.fleetora_eco_parsed p
  WHERE p.d BETWEEN v_start AND v_end
    AND (p_customer IS NULL OR p.customer = p_customer)
    AND (p_area IS NULL OR p.area = p_area)
    AND (coalesce(p_category, 'semua') = 'semua' OR p.category = p_category)
    AND p.lat_raw ~ '^-?[0-9]+(\.[0-9]+)?$'
    AND p.lng_raw ~ '^-?[0-9]+(\.[0-9]+)?$'
    AND p.lat_raw::double precision BETWEEN -11 AND 6
    AND p.lng_raw::double precision BETWEEN 95 AND 141
  ORDER BY p.d DESC, p.waktu DESC, p.id DESC
  LIMIT greatest(coalesce(p_limit, 250), 1);
END;
$$;

-- ---------------------------------------------------------------------------
-- Grants: anon hanya bisa membaca view/function di atas (bukan tabel dasar)
-- ---------------------------------------------------------------------------
GRANT SELECT ON public.fleetora_eco_parsed, public.fleetora_eco_customers, public.fleetora_eco_areas
  TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.fleetora_eco_trend(date, date, int, text, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.fleetora_leadtime_trend(text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.fleetora_eco_top_drivers(text, date, date, int, text, text, text, int) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.fleetora_eco_map_points(date, date, int, text, text, text, int) TO anon, authenticated;

-- ===========================================================================
-- Planning Operasional (mulai di sini)
-- Sumber: public.trips (tanggal, no_polisi, driver_id, ritase_no, pdc_bongkar,
-- plan_dccp, actual_outpool, shift, area). On-time departure = actual_outpool
-- tidak lebih dari 15 menit setelah plan_dccp (datang awal dihitung ontime).
-- ===========================================================================

CREATE OR REPLACE VIEW public.fleetora_planning_armada AS
SELECT id, nopol,
  coalesce(nullif(no_lambung_baru, ''), coalesce(no_lambung_lama, '')) AS lambung,
  coalesce(model, '') AS model, coalesce(divisi, '') AS divisi, coalesce(pool, '') AS pool
FROM public.armada
WHERE coalesce(nopol, '') <> '';

CREATE OR REPLACE VIEW public.fleetora_planning_drivers AS
SELECT id, name, coalesce(area, '') AS area, coalesce(no_polisi, '') AS no_polisi
FROM public.drivers
WHERE coalesce(name, '') <> '';

CREATE OR REPLACE VIEW public.fleetora_planning_tujuan AS
SELECT pdc_bongkar AS value, count(*)::int AS count
FROM public.trips
WHERE coalesce(pdc_bongkar, '') <> ''
GROUP BY 1;

CREATE OR REPLACE VIEW public.fleetora_planning_ritase_options AS
SELECT ritase_no AS value, count(*)::int AS count
FROM public.trips
WHERE coalesce(ritase_no, '') <> ''
GROUP BY 1;

GRANT SELECT ON public.fleetora_planning_armada, public.fleetora_planning_drivers,
  public.fleetora_planning_tujuan, public.fleetora_planning_ritase_options TO anon, authenticated;

-- Cross-filter chart (p_status ONTIME/LATE, p_jam 0-23): fungsi planning
-- dibuat ulang dengan parameter tambahan — drop signature lama lebih dulu
-- agar tidak ada overload ambigu untuk PostgREST.
DROP FUNCTION IF EXISTS public.fleetora_planning_trend(date, date, int, text, uuid, text, text);
DROP FUNCTION IF EXISTS public.fleetora_planning_kpi(date, date, int, text, uuid, text, text);
DROP FUNCTION IF EXISTS public.fleetora_planning_tujuan_breakdown(date, date, int, text, uuid, text, text);
DROP FUNCTION IF EXISTS public.fleetora_planning_ritase_stats(date, date, int, text, uuid, text, text);
DROP FUNCTION IF EXISTS public.fleetora_planning_hourly(date, date, int, text, uuid, text, text);
DROP FUNCTION IF EXISTS public.fleetora_planning_top_armada(date, date, int, text, uuid, text, text, int);
DROP FUNCTION IF EXISTS public.fleetora_planning_top_drivers(date, date, int, text, uuid, text, text, int);
DROP FUNCTION IF EXISTS public.fleetora_planning_trips(date, date, int, text, uuid, text, text, int, int);

-- RPC: tren ritase per hari + KPI harian
CREATE OR REPLACE FUNCTION public.fleetora_planning_trend(
  p_start date DEFAULT NULL, p_end date DEFAULT NULL, p_days int DEFAULT 30,
  p_armada text DEFAULT NULL, p_driver uuid DEFAULT NULL, p_tujuan text DEFAULT NULL, p_ritase text DEFAULT NULL, p_status text DEFAULT NULL, p_jam int DEFAULT NULL
)
RETURNS TABLE(bucket date, total int, planned int, actual_out int, ontime_departure int,
              late_departure int, armada_aktif int, driver_bertugas int)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_start date; v_end date; v_max date; tmp date;
BEGIN
  IF p_start IS NOT NULL AND p_end IS NOT NULL THEN
    v_start := LEAST(p_start, p_end); v_end := GREATEST(p_start, p_end);
  ELSE
    SELECT max(tanggal) INTO v_max FROM public.trips;
    v_start := coalesce(p_start, v_max - (greatest(coalesce(nullif(p_days, 0), 30), 1) - 1));
    v_end := coalesce(p_end, v_max);
    IF v_start > v_end THEN tmp := v_start; v_start := v_end; v_end := tmp; END IF;
  END IF;
  v_end := LEAST(v_end, v_start + 91);

  RETURN QUERY
  WITH days AS (SELECT generate_series(v_start, v_end, INTERVAL '1 day')::date AS d)
  SELECT days.d,
    count(t.id)::int,
    count(t.id) FILTER (WHERE t.plan_dccp IS NOT NULL)::int,
    count(t.id) FILTER (WHERE t.actual_outpool IS NOT NULL)::int,
    count(*) FILTER (WHERE t.plan_dccp IS NOT NULL AND t.actual_outpool IS NOT NULL
      AND extract(epoch FROM (t.actual_outpool - t.plan_dccp)) / 60 <= 15)::int,
    count(*) FILTER (WHERE t.plan_dccp IS NOT NULL AND t.actual_outpool IS NOT NULL
      AND extract(epoch FROM (t.actual_outpool - t.plan_dccp)) / 60 > 15)::int,
    count(DISTINCT t.no_polisi)::int,
    count(DISTINCT t.driver_id)::int
  FROM days
  LEFT JOIN public.trips t ON t.tanggal = days.d
    AND (p_armada IS NULL OR t.no_polisi = p_armada)
    AND (p_driver IS NULL OR t.driver_id = p_driver)
    AND (p_tujuan IS NULL OR t.pdc_bongkar = p_tujuan)
    AND (p_ritase IS NULL OR t.ritase_no = p_ritase)
    AND (p_status IS NULL
      OR (p_status = 'ONTIME' AND t.plan_dccp IS NOT NULL AND t.actual_outpool IS NOT NULL AND extract(epoch FROM (t.actual_outpool - t.plan_dccp)) / 60 <= 15)
      OR (p_status = 'LATE' AND t.plan_dccp IS NOT NULL AND t.actual_outpool IS NOT NULL AND extract(epoch FROM (t.actual_outpool - t.plan_dccp)) / 60 > 15))
    AND (p_jam IS NULL OR extract(hour FROM t.actual_outpool)::int = p_jam)
  GROUP BY days.d
  ORDER BY days.d;
END;
$$;

-- RPC: KPI ringkasan planning
CREATE OR REPLACE FUNCTION public.fleetora_planning_kpi(
  p_start date DEFAULT NULL, p_end date DEFAULT NULL, p_days int DEFAULT 30,
  p_armada text DEFAULT NULL, p_driver uuid DEFAULT NULL, p_tujuan text DEFAULT NULL, p_ritase text DEFAULT NULL, p_status text DEFAULT NULL, p_jam int DEFAULT NULL
)
RETURNS TABLE(total_ritase int, armada_beroperasi int, driver_bertugas int,
              ontime_pct numeric, late_count int, avg_late_minutes numeric, avg_deviation numeric)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_start date; v_end date; v_max date; tmp date;
BEGIN
  IF p_start IS NOT NULL AND p_end IS NOT NULL THEN
    v_start := LEAST(p_start, p_end); v_end := GREATEST(p_start, p_end);
  ELSE
    SELECT max(tanggal) INTO v_max FROM public.trips;
    v_start := coalesce(p_start, v_max - (greatest(coalesce(nullif(p_days, 0), 30), 1) - 1));
    v_end := coalesce(p_end, v_max);
    IF v_start > v_end THEN tmp := v_start; v_start := v_end; v_end := tmp; END IF;
  END IF;

  RETURN QUERY
  SELECT
    count(*)::int,
    count(DISTINCT t.no_polisi)::int,
    count(DISTINCT t.driver_id)::int,
    CASE WHEN count(*) FILTER (WHERE t.plan_dccp IS NOT NULL AND t.actual_outpool IS NOT NULL) = 0 THEN 0
         ELSE round((count(*) FILTER (WHERE t.plan_dccp IS NOT NULL AND t.actual_outpool IS NOT NULL
           AND extract(epoch FROM (t.actual_outpool - t.plan_dccp)) / 60 <= 15)::numeric
           / count(*) FILTER (WHERE t.plan_dccp IS NOT NULL AND t.actual_outpool IS NOT NULL)) * 100, 1)
    END,
    count(*) FILTER (WHERE t.plan_dccp IS NOT NULL AND t.actual_outpool IS NOT NULL
      AND extract(epoch FROM (t.actual_outpool - t.plan_dccp)) / 60 > 15)::int,
    round(avg(extract(epoch FROM (t.actual_outpool - t.plan_dccp)) / 60)
      FILTER (WHERE extract(epoch FROM (t.actual_outpool - t.plan_dccp)) / 60 > 15
        AND extract(epoch FROM (t.actual_outpool - t.plan_dccp)) / 60 <= 360)::numeric, 1),
    round(avg(extract(epoch FROM (t.actual_outpool - t.plan_dccp)) / 60)::numeric, 1)
  FROM public.trips t
  WHERE t.tanggal BETWEEN v_start AND v_end
    AND (p_armada IS NULL OR t.no_polisi = p_armada)
    AND (p_driver IS NULL OR t.driver_id = p_driver)
    AND (p_tujuan IS NULL OR t.pdc_bongkar = p_tujuan)
    AND (p_ritase IS NULL OR t.ritase_no = p_ritase)
    AND (p_status IS NULL
      OR (p_status = 'ONTIME' AND t.plan_dccp IS NOT NULL AND t.actual_outpool IS NOT NULL AND extract(epoch FROM (t.actual_outpool - t.plan_dccp)) / 60 <= 15)
      OR (p_status = 'LATE' AND t.plan_dccp IS NOT NULL AND t.actual_outpool IS NOT NULL AND extract(epoch FROM (t.actual_outpool - t.plan_dccp)) / 60 > 15))
    AND (p_jam IS NULL OR extract(hour FROM t.actual_outpool)::int = p_jam);
END;
$$;

-- RPC: distribusi tujuan (top)
CREATE OR REPLACE FUNCTION public.fleetora_planning_tujuan_breakdown(
  p_start date DEFAULT NULL, p_end date DEFAULT NULL, p_days int DEFAULT 30,
  p_armada text DEFAULT NULL, p_driver uuid DEFAULT NULL, p_tujuan text DEFAULT NULL, p_ritase text DEFAULT NULL, p_status text DEFAULT NULL, p_jam int DEFAULT NULL
)
RETURNS TABLE(tujuan text, total int)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_start date; v_end date; v_max date; tmp date;
BEGIN
  IF p_start IS NOT NULL AND p_end IS NOT NULL THEN
    v_start := LEAST(p_start, p_end); v_end := GREATEST(p_start, p_end);
  ELSE
    SELECT max(tanggal) INTO v_max FROM public.trips;
    v_start := coalesce(p_start, v_max - (greatest(coalesce(nullif(p_days, 0), 30), 1) - 1));
    v_end := coalesce(p_end, v_max);
    IF v_start > v_end THEN tmp := v_start; v_start := v_end; v_end := tmp; END IF;
  END IF;

  RETURN QUERY
  SELECT coalesce(nullif(t.pdc_bongkar, ''), '(tanpa tujuan)')::text, count(*)::int
  FROM public.trips t
  WHERE t.tanggal BETWEEN v_start AND v_end
    AND (p_armada IS NULL OR t.no_polisi = p_armada)
    AND (p_driver IS NULL OR t.driver_id = p_driver)
    AND (p_tujuan IS NULL OR t.pdc_bongkar = p_tujuan)
    AND (p_ritase IS NULL OR t.ritase_no = p_ritase)
    AND (p_status IS NULL
      OR (p_status = 'ONTIME' AND t.plan_dccp IS NOT NULL AND t.actual_outpool IS NOT NULL AND extract(epoch FROM (t.actual_outpool - t.plan_dccp)) / 60 <= 15)
      OR (p_status = 'LATE' AND t.plan_dccp IS NOT NULL AND t.actual_outpool IS NOT NULL AND extract(epoch FROM (t.actual_outpool - t.plan_dccp)) / 60 > 15))
    AND (p_jam IS NULL OR extract(hour FROM t.actual_outpool)::int = p_jam)
  GROUP BY 1
  ORDER BY 2 DESC
  LIMIT 8;
END;
$$;

-- RPC: distribusi ritase ke-N
CREATE OR REPLACE FUNCTION public.fleetora_planning_ritase_stats(
  p_start date DEFAULT NULL, p_end date DEFAULT NULL, p_days int DEFAULT 30,
  p_armada text DEFAULT NULL, p_driver uuid DEFAULT NULL, p_tujuan text DEFAULT NULL, p_ritase text DEFAULT NULL, p_status text DEFAULT NULL, p_jam int DEFAULT NULL
)
RETURNS TABLE(ritase text, total int)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_start date; v_end date; v_max date; tmp date;
BEGIN
  IF p_start IS NOT NULL AND p_end IS NOT NULL THEN
    v_start := LEAST(p_start, p_end); v_end := GREATEST(p_start, p_end);
  ELSE
    SELECT max(tanggal) INTO v_max FROM public.trips;
    v_start := coalesce(p_start, v_max - (greatest(coalesce(nullif(p_days, 0), 30), 1) - 1));
    v_end := coalesce(p_end, v_max);
    IF v_start > v_end THEN tmp := v_start; v_start := v_end; v_end := tmp; END IF;
  END IF;

  RETURN QUERY
  SELECT coalesce(nullif(t.ritase_no, ''), '(tanpa ritase)')::text, count(*)::int
  FROM public.trips t
  WHERE t.tanggal BETWEEN v_start AND v_end
    AND (p_armada IS NULL OR t.no_polisi = p_armada)
    AND (p_driver IS NULL OR t.driver_id = p_driver)
    AND (p_tujuan IS NULL OR t.pdc_bongkar = p_tujuan)
    AND (p_ritase IS NULL OR t.ritase_no = p_ritase)
    AND (p_status IS NULL
      OR (p_status = 'ONTIME' AND t.plan_dccp IS NOT NULL AND t.actual_outpool IS NOT NULL AND extract(epoch FROM (t.actual_outpool - t.plan_dccp)) / 60 <= 15)
      OR (p_status = 'LATE' AND t.plan_dccp IS NOT NULL AND t.actual_outpool IS NOT NULL AND extract(epoch FROM (t.actual_outpool - t.plan_dccp)) / 60 > 15))
    AND (p_jam IS NULL OR extract(hour FROM t.actual_outpool)::int = p_jam)
  GROUP BY 1
  ORDER BY 2 DESC;
END;
$$;

-- RPC: distribusi jam keberangkatan aktual (00-23)
CREATE OR REPLACE FUNCTION public.fleetora_planning_hourly(
  p_start date DEFAULT NULL, p_end date DEFAULT NULL, p_days int DEFAULT 30,
  p_armada text DEFAULT NULL, p_driver uuid DEFAULT NULL, p_tujuan text DEFAULT NULL, p_ritase text DEFAULT NULL, p_status text DEFAULT NULL, p_jam int DEFAULT NULL
)
RETURNS TABLE(jam int, total int)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_start date; v_end date; v_max date; tmp date;
BEGIN
  IF p_start IS NOT NULL AND p_end IS NOT NULL THEN
    v_start := LEAST(p_start, p_end); v_end := GREATEST(p_start, p_end);
  ELSE
    SELECT max(tanggal) INTO v_max FROM public.trips;
    v_start := coalesce(p_start, v_max - (greatest(coalesce(nullif(p_days, 0), 30), 1) - 1));
    v_end := coalesce(p_end, v_max);
    IF v_start > v_end THEN tmp := v_start; v_start := v_end; v_end := tmp; END IF;
  END IF;

  RETURN QUERY
  WITH hours AS (SELECT generate_series(0, 23) AS h)
  SELECT hours.h, count(t.id)::int
  FROM hours
  LEFT JOIN public.trips t ON extract(hour FROM t.actual_outpool)::int = hours.h
    AND t.tanggal BETWEEN v_start AND v_end
    AND t.actual_outpool IS NOT NULL
    AND (p_armada IS NULL OR t.no_polisi = p_armada)
    AND (p_driver IS NULL OR t.driver_id = p_driver)
    AND (p_tujuan IS NULL OR t.pdc_bongkar = p_tujuan)
    AND (p_ritase IS NULL OR t.ritase_no = p_ritase)
    AND (p_status IS NULL
      OR (p_status = 'ONTIME' AND t.plan_dccp IS NOT NULL AND t.actual_outpool IS NOT NULL AND extract(epoch FROM (t.actual_outpool - t.plan_dccp)) / 60 <= 15)
      OR (p_status = 'LATE' AND t.plan_dccp IS NOT NULL AND t.actual_outpool IS NOT NULL AND extract(epoch FROM (t.actual_outpool - t.plan_dccp)) / 60 > 15))
    AND (p_jam IS NULL OR extract(hour FROM t.actual_outpool)::int = p_jam)
  GROUP BY hours.h
  ORDER BY hours.h;
END;
$$;

-- RPC: top armada & top driver
CREATE OR REPLACE FUNCTION public.fleetora_planning_top_armada(
  p_start date DEFAULT NULL, p_end date DEFAULT NULL, p_days int DEFAULT 30,
  p_armada text DEFAULT NULL, p_driver uuid DEFAULT NULL, p_tujuan text DEFAULT NULL, p_ritase text DEFAULT NULL, p_status text DEFAULT NULL, p_jam int DEFAULT NULL,
  p_limit int DEFAULT 10
)
RETURNS TABLE(nopol text, total int, drivers int, ontime_pct numeric)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_start date; v_end date; v_max date; tmp date;
BEGIN
  IF p_start IS NOT NULL AND p_end IS NOT NULL THEN
    v_start := LEAST(p_start, p_end); v_end := GREATEST(p_start, p_end);
  ELSE
    SELECT max(tanggal) INTO v_max FROM public.trips;
    v_start := coalesce(p_start, v_max - (greatest(coalesce(nullif(p_days, 0), 30), 1) - 1));
    v_end := coalesce(p_end, v_max);
    IF v_start > v_end THEN tmp := v_start; v_start := v_end; v_end := tmp; END IF;
  END IF;

  RETURN QUERY
  SELECT t.no_polisi::text, count(*)::int, count(DISTINCT t.driver_id)::int,
    CASE WHEN count(*) FILTER (WHERE t.plan_dccp IS NOT NULL AND t.actual_outpool IS NOT NULL) = 0 THEN 0
         ELSE round((count(*) FILTER (WHERE t.plan_dccp IS NOT NULL AND t.actual_outpool IS NOT NULL
           AND extract(epoch FROM (t.actual_outpool - t.plan_dccp)) / 60 <= 15)::numeric
           / count(*) FILTER (WHERE t.plan_dccp IS NOT NULL AND t.actual_outpool IS NOT NULL)) * 100, 1)
    END
  FROM public.trips t
  WHERE t.tanggal BETWEEN v_start AND v_end AND coalesce(t.no_polisi, '') <> ''
    AND (p_armada IS NULL OR t.no_polisi = p_armada)
    AND (p_driver IS NULL OR t.driver_id = p_driver)
    AND (p_tujuan IS NULL OR t.pdc_bongkar = p_tujuan)
    AND (p_ritase IS NULL OR t.ritase_no = p_ritase)
    AND (p_status IS NULL
      OR (p_status = 'ONTIME' AND t.plan_dccp IS NOT NULL AND t.actual_outpool IS NOT NULL AND extract(epoch FROM (t.actual_outpool - t.plan_dccp)) / 60 <= 15)
      OR (p_status = 'LATE' AND t.plan_dccp IS NOT NULL AND t.actual_outpool IS NOT NULL AND extract(epoch FROM (t.actual_outpool - t.plan_dccp)) / 60 > 15))
    AND (p_jam IS NULL OR extract(hour FROM t.actual_outpool)::int = p_jam)
  GROUP BY t.no_polisi
  ORDER BY count(*) DESC, t.no_polisi ASC
  LIMIT greatest(coalesce(p_limit, 10), 1);
END;
$$;

CREATE OR REPLACE FUNCTION public.fleetora_planning_top_drivers(
  p_start date DEFAULT NULL, p_end date DEFAULT NULL, p_days int DEFAULT 30,
  p_armada text DEFAULT NULL, p_driver uuid DEFAULT NULL, p_tujuan text DEFAULT NULL, p_ritase text DEFAULT NULL, p_status text DEFAULT NULL, p_jam int DEFAULT NULL,
  p_limit int DEFAULT 10
)
RETURNS TABLE(driver_id uuid, driver text, total int, ontime_pct numeric)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_start date; v_end date; v_max date; tmp date;
BEGIN
  IF p_start IS NOT NULL AND p_end IS NOT NULL THEN
    v_start := LEAST(p_start, p_end); v_end := GREATEST(p_start, p_end);
  ELSE
    SELECT max(tanggal) INTO v_max FROM public.trips;
    v_start := coalesce(p_start, v_max - (greatest(coalesce(nullif(p_days, 0), 30), 1) - 1));
    v_end := coalesce(p_end, v_max);
    IF v_start > v_end THEN tmp := v_start; v_start := v_end; v_end := tmp; END IF;
  END IF;

  RETURN QUERY
  SELECT t.driver_id, coalesce(d.name, '(tanpa driver)')::text, count(*)::int,
    CASE WHEN count(*) FILTER (WHERE t.plan_dccp IS NOT NULL AND t.actual_outpool IS NOT NULL) = 0 THEN 0
         ELSE round((count(*) FILTER (WHERE t.plan_dccp IS NOT NULL AND t.actual_outpool IS NOT NULL
           AND extract(epoch FROM (t.actual_outpool - t.plan_dccp)) / 60 <= 15)::numeric
           / count(*) FILTER (WHERE t.plan_dccp IS NOT NULL AND t.actual_outpool IS NOT NULL)) * 100, 1)
    END
  FROM public.trips t
  LEFT JOIN public.drivers d ON d.id = t.driver_id
  WHERE t.tanggal BETWEEN v_start AND v_end
    AND (p_armada IS NULL OR t.no_polisi = p_armada)
    AND (p_driver IS NULL OR t.driver_id = p_driver)
    AND (p_tujuan IS NULL OR t.pdc_bongkar = p_tujuan)
    AND (p_ritase IS NULL OR t.ritase_no = p_ritase)
    AND (p_status IS NULL
      OR (p_status = 'ONTIME' AND t.plan_dccp IS NOT NULL AND t.actual_outpool IS NOT NULL AND extract(epoch FROM (t.actual_outpool - t.plan_dccp)) / 60 <= 15)
      OR (p_status = 'LATE' AND t.plan_dccp IS NOT NULL AND t.actual_outpool IS NOT NULL AND extract(epoch FROM (t.actual_outpool - t.plan_dccp)) / 60 > 15))
    AND (p_jam IS NULL OR extract(hour FROM t.actual_outpool)::int = p_jam)
  GROUP BY t.driver_id, d.name
  ORDER BY count(*) DESC, d.name ASC
  LIMIT greatest(coalesce(p_limit, 10), 1);
END;
$$;

-- RPC: daftar rencana perjalanan (tabel planning) + total terfilter
CREATE OR REPLACE FUNCTION public.fleetora_planning_trips(
  p_start date DEFAULT NULL, p_end date DEFAULT NULL, p_days int DEFAULT 30,
  p_armada text DEFAULT NULL, p_driver uuid DEFAULT NULL, p_tujuan text DEFAULT NULL, p_ritase text DEFAULT NULL, p_status text DEFAULT NULL, p_jam int DEFAULT NULL,
  p_limit int DEFAULT 10, p_offset int DEFAULT 0
)
RETURNS TABLE(id text, tanggal date, nopol text, driver text, shift text, ritase text, tujuan text,
              pdc_muat text, area text, plan_dccp time, actual_outpool time, deviasi_menit int,
              status text, total_count bigint)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_start date; v_end date; v_max date; tmp date;
BEGIN
  IF p_start IS NOT NULL AND p_end IS NOT NULL THEN
    v_start := LEAST(p_start, p_end); v_end := GREATEST(p_start, p_end);
  ELSE
    SELECT max(t.tanggal) INTO v_max FROM public.trips AS t;
    v_start := coalesce(p_start, v_max - (greatest(coalesce(nullif(p_days, 0), 30), 1) - 1));
    v_end := coalesce(p_end, v_max);
    IF v_start > v_end THEN tmp := v_start; v_start := v_end; v_end := tmp; END IF;
  END IF;

  RETURN QUERY
  SELECT
    t.id::text,
    t.tanggal,
    coalesce(t.no_polisi, '')::text,
    coalesce(d.name, '')::text,
    coalesce(t.shift, '')::text,
    coalesce(t.ritase_no, '')::text,
    coalesce(t.pdc_bongkar, '')::text,
    coalesce(t.pdc_muat, '')::text,
    coalesce(t.area, '')::text,
    t.plan_dccp,
    t.actual_outpool,
    CASE WHEN t.plan_dccp IS NOT NULL AND t.actual_outpool IS NOT NULL
         THEN round(extract(epoch FROM (t.actual_outpool - t.plan_dccp)) / 60)::int END,
    CASE
      WHEN t.actual_outpool IS NULL THEN 'MENUNGGU'
      WHEN t.plan_dccp IS NULL THEN 'BERANGKAT'
      WHEN extract(epoch FROM (t.actual_outpool - t.plan_dccp)) / 60 <= 15 THEN 'ONTIME'
      ELSE 'LATE'
    END,
    count(*) OVER()::bigint
  FROM public.trips t
  LEFT JOIN public.drivers d ON d.id = t.driver_id
  WHERE t.tanggal BETWEEN v_start AND v_end
    AND (p_armada IS NULL OR t.no_polisi = p_armada)
    AND (p_driver IS NULL OR t.driver_id = p_driver)
    AND (p_tujuan IS NULL OR t.pdc_bongkar = p_tujuan)
    AND (p_ritase IS NULL OR t.ritase_no = p_ritase)
    AND (p_status IS NULL
      OR (p_status = 'ONTIME' AND t.plan_dccp IS NOT NULL AND t.actual_outpool IS NOT NULL AND extract(epoch FROM (t.actual_outpool - t.plan_dccp)) / 60 <= 15)
      OR (p_status = 'LATE' AND t.plan_dccp IS NOT NULL AND t.actual_outpool IS NOT NULL AND extract(epoch FROM (t.actual_outpool - t.plan_dccp)) / 60 > 15))
    AND (p_jam IS NULL OR extract(hour FROM t.actual_outpool)::int = p_jam)
  ORDER BY t.tanggal DESC, t.plan_dccp ASC NULLS LAST, t.no_polisi ASC
  LIMIT greatest(coalesce(p_limit, 10), 1)
  OFFSET greatest(coalesce(p_offset, 0), 0);
END;
$$;

GRANT EXECUTE ON FUNCTION public.fleetora_planning_trend(date, date, int, text, uuid, text, text, text, int) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.fleetora_planning_kpi(date, date, int, text, uuid, text, text, text, int) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.fleetora_planning_tujuan_breakdown(date, date, int, text, uuid, text, text, text, int) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.fleetora_planning_ritase_stats(date, date, int, text, uuid, text, text, text, int) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.fleetora_planning_hourly(date, date, int, text, uuid, text, text, text, int) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.fleetora_planning_top_armada(date, date, int, text, uuid, text, text, text, int, int) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.fleetora_planning_top_drivers(date, date, int, text, uuid, text, text, text, int, int) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.fleetora_planning_trips(date, date, int, text, uuid, text, text, text, int, int, int) TO anon, authenticated;
