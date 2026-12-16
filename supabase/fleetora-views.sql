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
DROP FUNCTION IF EXISTS public.fleetora_eco_top_drivers(text, date, date, int, text, text, text, int);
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
RETURNS TABLE(driver text, plate text, violations int, kritis int, score int, avatar_url text)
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
    SELECT drv.name::text, coalesce(drv.no_polisi, '')::text, count(p.id)::int, 0, 0, coalesce(drv.avatar_url, drv.coaching_photo_url)::text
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
      sum(s.score_base + (CASE WHEN s.severity = 'KRITIS' THEN 1 ELSE 0 END))::int,
      (SELECT coalesce(d2.avatar_url, d2.coaching_photo_url)::text FROM public.drivers d2 WHERE upper(d2.name) = upper(s.driver) LIMIT 1)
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
DROP FUNCTION IF EXISTS public.fleetora_planning_trips(date, date, int, text, uuid, text, text, text, int, int, int);
CREATE OR REPLACE FUNCTION public.fleetora_planning_trips(
  p_start date DEFAULT NULL, p_end date DEFAULT NULL, p_days int DEFAULT 30,
  p_armada text DEFAULT NULL, p_driver uuid DEFAULT NULL, p_tujuan text DEFAULT NULL, p_ritase text DEFAULT NULL, p_status text DEFAULT NULL, p_jam int DEFAULT NULL, p_search text DEFAULT NULL,
  p_limit int DEFAULT 10, p_offset int DEFAULT 0
)
RETURNS TABLE(id text, tanggal date, nopol text, driver text, driver_id uuid, shift text, ritase text, tujuan text,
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
    t.driver_id,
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
    AND (p_search IS NULL OR coalesce(t.no_polisi, '') ILIKE '%' || p_search || '%'
      OR coalesce(d.name, '') ILIKE '%' || p_search || '%'
      OR coalesce(t.pdc_bongkar, '') ILIKE '%' || p_search || '%'
      OR coalesce(t.pdc_muat, '') ILIKE '%' || p_search || '%'
      OR coalesce(t.ritase_no, '') ILIKE '%' || p_search || '%'
      OR coalesce(t.area, '') ILIKE '%' || p_search || '%'
      OR coalesce(t.shift, '') ILIKE '%' || p_search || '%'
      OR t.id ILIKE '%' || p_search || '%')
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
GRANT EXECUTE ON FUNCTION public.fleetora_planning_trips(date, date, int, text, uuid, text, text, text, int, text, int, int) TO anon, authenticated;

-- ===========================================================================
-- Leadtime page (tabel leadtimes: checkpoints/status_info JSONB ternormalisasi)
-- & Journal Trip (tabel trips)
-- ===========================================================================

-- Parser jam "HH:MM(:SS)" dari JSONB; teks lain -> NULL.
CREATE OR REPLACE FUNCTION public.fleetora_parse_time(p_text text)
RETURNS time LANGUAGE plpgsql IMMUTABLE AS $$
DECLARE v text := nullif(btrim(coalesce(p_text, '')), '');
BEGIN
  IF v IS NULL THEN RETURN NULL; END IF;
  -- Template sebagian area menyimpan datetime teks ("26/10/2026 09:57", "04 Des 2026 10:39"):
  -- leadtime hanya butuh jamnya, jadi ambil suffix HH:MM(:SS) di akhir teks.
  IF v !~ '^\d{1,2}:\d{2}(:\d{2})?$' THEN
    v := substring(v from '(\d{1,2}:\d{2}(:\d{2})?)$');
    IF v IS NULL OR v !~ '^\d{1,2}:\d{2}(:\d{2})?$' THEN RETURN NULL; END IF;
  END IF;
  BEGIN RETURN v::time; EXCEPTION WHEN OTHERS THEN RETURN NULL; END;
END;
$$;

-- Deviasi aktual-plan dalam menit dengan wrap tengah malam (rentang -720..719).
CREATE OR REPLACE FUNCTION public.fleetora_dev_minutes(p_plan time, p_actual time)
RETURNS int LANGUAGE plpgsql IMMUTABLE AS $$
DECLARE
  v_plan int; v_actual int; v_dev int;
BEGIN
  IF p_plan IS NULL OR p_actual IS NULL THEN RETURN NULL; END IF;
  v_plan := (extract(hour FROM p_plan) * 60 + extract(minute FROM p_plan))::int;
  v_actual := (extract(hour FROM p_actual) * 60 + extract(minute FROM p_actual))::int;
  v_dev := ((v_actual - v_plan + 1440) % 1440);
  IF v_dev >= 720 THEN v_dev := v_dev - 1440; END IF;
  RETURN v_dev;
END;
$$;

-- Normalisasi satu baris leadtimes -> kolom proses. Nama kunci JSON berbeda
-- per area/template, jadi setiap proses memakai COALESCE atas variannya.
-- Plan In PDC tidak ada sebagai kolom: diturunkan dari aktual - selisih.
CREATE OR REPLACE VIEW public.fleetora_lt_parsed AS
WITH base AS (
  SELECT
    l.id,
    l.tanggal,
    l.area,
    coalesce(l.no_polisi, '') AS nopol,
    coalesce(l.driver, '') AS driver,
    coalesce(l.shift, '') AS shift,
    coalesce(nullif(l.checkpoints->>'Ritase ke', ''), coalesce(l.ritase_ke, '')) AS ritase,
    coalesce(l.checkpoints->>'PDC Muat', '') AS pdc_muat,
    coalesce(l.checkpoints->>'PDC Bongkar', '') AS pdc_bongkar,
    public.fleetora_parse_time(coalesce(l.checkpoints->>'Plan DCCP', l.checkpoints->>'PLAN', l.checkpoints->>'Plan Keluar Pool')) AS outpool_plan,
    public.fleetora_parse_time(coalesce(l.checkpoints->>'Actual OutPool', l.checkpoints->>'Actual Exit Pool', l.checkpoints->>'Actual Keluar Pool', l.checkpoints->>'Actual')) AS outpool_actual,
    public.fleetora_parse_time(coalesce(l.checkpoints->>'In PDC', l.checkpoints->>'IN PDC', l.checkpoints->>'Actual Tiba PDC')) AS inpdc_actual,
    CASE WHEN nullif(btrim(coalesce(l.checkpoints->>'Selisih Waktu In PDC', '')), '') ~ '^-?\d+$'
              AND (l.checkpoints->>'Selisih Waktu In PDC')::int BETWEEN -720 AND 720
         THEN (l.checkpoints->>'Selisih Waktu In PDC')::int END AS inpdc_selisih,
    public.fleetora_parse_time(coalesce(l.checkpoints->>'Out PDC', l.checkpoints->>'Actual Out PDC')) AS outpdc_actual,
    public.fleetora_parse_time(l.checkpoints->>'Jam Loading') AS loading_actual,
    public.fleetora_parse_time(coalesce(l.checkpoints->>'Plan (Unloading)', l.checkpoints->>'Plan Unloading')) AS delivery_plan,
    public.fleetora_parse_time(coalesce(l.checkpoints->>'Actual (Unloading)', l.checkpoints->>'Actual Unloading', l.checkpoints->>'Actual In Unloading', l.checkpoints->>'Jam Unloading')) AS delivery_actual,
    public.fleetora_parse_time(coalesce(l.checkpoints->>'Plan (BackToPool)', l.checkpoints->>'Plan BackToPool')) AS btp_plan,
    public.fleetora_parse_time(coalesce(l.checkpoints->>'Actual (BackToPool)', l.checkpoints->>'Actual BackToPool', l.checkpoints->>'Actual (Back To Pool)')) AS btp_actual,
    coalesce(nullif(l.status_info->>'Evaluasi OutPool', ''), nullif(l.status_info->>'Evaluasi Keluar Pool', '')) AS eval_outpool,
    nullif(btrim(coalesce(l.status_info->>'Evaluasi Kedatangan CC', '')), '') AS eval_delivery,
    coalesce(nullif(l.status_info->>'STATUS LEADTIME BACK TO POOL', ''), nullif(l.status_info->>'Status Leadtime Back To Pool', ''), nullif(l.status_info->>'Status Leadtime BackToPool', ''), nullif(l.status_info->>'Status LeadTime BackToPool', '')) AS eval_btp,
    nullif(btrim(coalesce(l.status_info->>'Reason Delay OutPool', '')), '') AS rd_outpool,
    coalesce(nullif(btrim(coalesce(l.status_info->>'Reason Delay InPDC', '')), ''), nullif(btrim(coalesce(l.status_info->>'Reason Delay PDC', '')), '')) AS rd_inpdc,
    nullif(btrim(coalesce(l.status_info->>'Reason Delay Delivery', '')), '') AS rd_delivery,
    coalesce(nullif(btrim(coalesce(l.status_info->>'Reason Delay BackToPool', '')), ''), nullif(btrim(coalesce(l.status_info->>'Reason Delay Back To Pool', '')), '')) AS rd_btp,
    coalesce(l.keterangan_umum, '') AS keterangan
  FROM public.leadtimes l
  WHERE l.tanggal >= DATE '2020-01-01'
)
SELECT *,
  CASE WHEN inpdc_actual IS NOT NULL AND inpdc_selisih IS NOT NULL THEN
    make_time(
      ((((extract(hour FROM inpdc_actual) * 60 + extract(minute FROM inpdc_actual))::int - inpdc_selisih) % 1440 + 1440) % 1440) / 60,
      ((((extract(hour FROM inpdc_actual) * 60 + extract(minute FROM inpdc_actual))::int - inpdc_selisih) % 1440 + 1440) % 1440) % 60,
      0)
  END AS inpdc_plan
FROM base;

GRANT SELECT ON public.fleetora_lt_parsed TO anon, authenticated;

CREATE OR REPLACE VIEW public.fleetora_lt_areas AS
SELECT area AS value, count(*)::int AS count
FROM public.leadtimes
WHERE tanggal >= DATE '2020-01-01'
  AND area NOT IN ('PERF-TEST', 'RLS-TEST', 'RLS-TEST-X', 'X', 'ONTIME')
GROUP BY 1;

CREATE OR REPLACE VIEW public.fleetora_journal_areas AS
SELECT area AS value, count(*)::int AS count
FROM public.trips
WHERE coalesce(area, '') <> ''
GROUP BY 1;

CREATE OR REPLACE VIEW public.fleetora_journal_shifts AS
SELECT shift AS value, count(*)::int AS count
FROM public.trips
WHERE coalesce(shift, '') <> ''
GROUP BY 1;

GRANT SELECT ON public.fleetora_lt_areas, public.fleetora_journal_areas, public.fleetora_journal_shifts TO anon, authenticated;

-- RPC: agregat per proses (Outpool, In PDC, Delivery, BackToPool)
DROP FUNCTION IF EXISTS public.fleetora_lt_processes(date, date, text);
CREATE OR REPLACE FUNCTION public.fleetora_lt_processes(
  p_start date DEFAULT NULL, p_end date DEFAULT NULL, p_area text DEFAULT NULL
)
RETURNS TABLE(process text, planned int, actual_count int, evaluated int, ontime_count int, delay_count int, advance_count int,
              avg_deviation numeric, median_deviation numeric, avg_plan_min int, avg_actual_min int)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE v_start date; v_end date; v_max date;
BEGIN
  SELECT max(tanggal) INTO v_max FROM public.fleetora_lt_parsed;
  v_start := coalesce(p_start, v_max - 29);
  v_end := coalesce(p_end, v_max);
  IF v_start > v_end THEN v_start := v_end; END IF;
  v_end := LEAST(v_end, v_start + 366);

  RETURN QUERY
  WITH src AS (
    SELECT * FROM public.fleetora_lt_parsed p
    WHERE p.tanggal BETWEEN v_start AND v_end
      AND (p_area IS NULL OR p.area = p_area)
  ),
  u AS (
    SELECT 'OUTPOOL'::text AS process, outpool_plan AS plan_t, outpool_actual AS actual_t, eval_outpool AS eval FROM src
    UNION ALL SELECT 'IN_PDC', inpdc_plan, inpdc_actual, NULL FROM src
    UNION ALL SELECT 'DELIVERY', delivery_plan, delivery_actual, eval_delivery FROM src
    UNION ALL SELECT 'BACKTOPOOL', btp_plan, btp_actual, eval_btp FROM src
  )
  SELECT u.process,
    count(u.plan_t)::int,
    count(u.actual_t)::int,
    count(*) FILTER (WHERE u.plan_t IS NOT NULL AND u.actual_t IS NOT NULL)::int,
    count(*) FILTER (WHERE u.plan_t IS NOT NULL AND u.actual_t IS NOT NULL
      AND (u.eval IN ('OnTime', 'On Time')
        OR (u.eval IS NULL AND public.fleetora_dev_minutes(u.plan_t, u.actual_t) BETWEEN -15 AND 15)))::int,
    count(*) FILTER (WHERE u.plan_t IS NOT NULL AND u.actual_t IS NOT NULL
      AND (u.eval = 'Delay'
        OR (u.eval IS NULL AND public.fleetora_dev_minutes(u.plan_t, u.actual_t) > 15)))::int,
    count(*) FILTER (WHERE u.plan_t IS NOT NULL AND u.actual_t IS NOT NULL
      AND (u.eval = 'Advance'
        OR (u.eval IS NULL AND public.fleetora_dev_minutes(u.plan_t, u.actual_t) < -15)))::int,
    round(avg(public.fleetora_dev_minutes(u.plan_t, u.actual_t))::numeric, 1),
    round((percentile_cont(0.5) WITHIN GROUP (ORDER BY public.fleetora_dev_minutes(u.plan_t, u.actual_t)))::numeric, 1),
    round(avg(extract(hour FROM u.plan_t) * 60 + extract(minute FROM u.plan_t)))::int,
    round(avg(extract(hour FROM u.actual_t) * 60 + extract(minute FROM u.actual_t)))::int
  FROM u
  GROUP BY u.process;
END;
$$;

-- RPC: reason delay per proses (data long-format)
CREATE OR REPLACE FUNCTION public.fleetora_lt_reasons(
  p_start date DEFAULT NULL, p_end date DEFAULT NULL, p_area text DEFAULT NULL
)
RETURNS TABLE(process text, reason text, total int)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE v_start date; v_end date; v_max date;
BEGIN
  SELECT max(tanggal) INTO v_max FROM public.fleetora_lt_parsed;
  v_start := coalesce(p_start, v_max - 29);
  v_end := coalesce(p_end, v_max);
  IF v_start > v_end THEN v_start := v_end; END IF;
  v_end := LEAST(v_end, v_start + 366);

  RETURN QUERY
  WITH src AS (
    SELECT * FROM public.fleetora_lt_parsed p
    WHERE p.tanggal BETWEEN v_start AND v_end
      AND (p_area IS NULL OR p.area = p_area)
  ),
  u AS (
    SELECT 'OUTPOOL'::text AS process, rd_outpool AS reason FROM src
    UNION ALL SELECT 'IN_PDC', rd_inpdc FROM src
    UNION ALL SELECT 'DELIVERY', rd_delivery FROM src
    UNION ALL SELECT 'BACKTOPOOL', rd_btp FROM src
  )
  SELECT u.process, btrim(u.reason), count(*)::int
  FROM u
  WHERE coalesce(btrim(u.reason), '') <> ''
  GROUP BY 1, 2
  ORDER BY 1, 3 DESC;
END;
$$;

-- RPC: tren harian per status (advance/ontime/delay) lintas semua proses atau satu proses
DROP FUNCTION IF EXISTS public.fleetora_lt_trend(date, date, text);
CREATE OR REPLACE FUNCTION public.fleetora_lt_trend(
  p_start date DEFAULT NULL, p_end date DEFAULT NULL, p_area text DEFAULT NULL, p_process text DEFAULT NULL
)
RETURNS TABLE(bucket date, trips int, ontime_count int, advance_count int, delay_count int)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE v_start date; v_end date; v_max date;
BEGIN
  SELECT max(tanggal) INTO v_max FROM public.fleetora_lt_parsed;
  v_start := coalesce(p_start, v_max - 29);
  v_end := coalesce(p_end, v_max);
  IF v_start > v_end THEN v_start := v_end; END IF;
  v_end := LEAST(v_end, v_start + 366);

  RETURN QUERY
  WITH days AS (SELECT generate_series(v_start, v_end, INTERVAL '1 day')::date AS d),
  matched AS (
    SELECT p.* FROM public.fleetora_lt_parsed p
    WHERE p.tanggal BETWEEN v_start AND v_end
      AND (p_area IS NULL OR p.area = p_area)
  ),
  u AS (
    SELECT tanggal AS bucket,
      public.fleetora_dev_minutes(outpool_plan, outpool_actual) AS dev, eval_outpool AS eval FROM matched WHERE p_process IS NULL OR p_process = 'OUTPOOL'
    UNION ALL
    SELECT tanggal, public.fleetora_dev_minutes(inpdc_plan, inpdc_actual), NULL FROM matched WHERE p_process IS NULL OR p_process = 'IN_PDC'
    UNION ALL
    SELECT tanggal, public.fleetora_dev_minutes(delivery_plan, delivery_actual), eval_delivery FROM matched WHERE p_process IS NULL OR p_process = 'DELIVERY'
    UNION ALL
    SELECT tanggal, public.fleetora_dev_minutes(btp_plan, btp_actual), eval_btp FROM matched WHERE p_process IS NULL OR p_process = 'BACKTOPOOL'
  ),
  agg AS (
    SELECT u.bucket,
      count(*) FILTER (WHERE u.eval IN ('OnTime', 'On Time') OR (u.eval IS NULL AND u.dev BETWEEN -15 AND 15))::int AS ontime_c,
      count(*) FILTER (WHERE u.eval = 'Advance' OR (u.eval IS NULL AND u.dev < -15))::int AS advance_c,
      count(*) FILTER (WHERE u.eval = 'Delay' OR (u.eval IS NULL AND u.dev > 15))::int AS delay_c
    FROM u
    WHERE u.dev IS NOT NULL OR u.eval IS NOT NULL
    GROUP BY u.bucket
  ),
  trip_counts AS (SELECT tanggal AS bucket, count(*)::int AS trips FROM matched GROUP BY tanggal)
  SELECT days.d, coalesce(tc.trips, 0), coalesce(a.ontime_c, 0), coalesce(a.advance_c, 0), coalesce(a.delay_c, 0)
  FROM days
  LEFT JOIN agg a ON a.bucket = days.d
  LEFT JOIN trip_counts tc ON tc.bucket = days.d
  WHERE coalesce(tc.trips, 0) > 0
  ORDER BY days.d;
END;
$$;

-- RPC: tabel detail leadtime (pagination)
DROP FUNCTION IF EXISTS public.fleetora_lt_trips(date, date, text, int, int);
DROP FUNCTION IF EXISTS public.fleetora_lt_trips(date, date, text, text, int, int);
DROP FUNCTION IF EXISTS public.fleetora_lt_trips(date, date, text, text, text, int, int);
CREATE OR REPLACE FUNCTION public.fleetora_lt_trips(
  p_start date DEFAULT NULL, p_end date DEFAULT NULL, p_area text DEFAULT NULL, p_process text DEFAULT NULL, p_reason text DEFAULT NULL, p_search text DEFAULT NULL,
  p_limit int DEFAULT 10, p_offset int DEFAULT 0
)
RETURNS TABLE(id text, tanggal date, area text, nopol text, driver text, shift text, ritase text,
              pdc_muat text, pdc_bongkar text,
              outpool_plan time, outpool_actual time, dev_outpool int,
              inpdc_plan time, inpdc_actual time, dev_inpdc int,
              delivery_plan time, delivery_actual time, dev_delivery int,
              btp_plan time, btp_actual time, dev_btp int,
              eval_outpool text, eval_delivery text, eval_btp text,
              rd_outpool text, rd_inpdc text, rd_delivery text, rd_btp text,
              keterangan text, total_count bigint)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE v_start date; v_end date; v_max date;
BEGIN
  SELECT max(p.tanggal) INTO v_max FROM public.fleetora_lt_parsed p;
  v_start := coalesce(p_start, v_max - 29);
  v_end := coalesce(p_end, v_max);
  IF v_start > v_end THEN v_start := v_end; END IF;
  v_end := LEAST(v_end, v_start + 366);

  RETURN QUERY
  SELECT p.id::text, p.tanggal, p.area, p.nopol, p.driver, p.shift, p.ritase,
    p.pdc_muat, p.pdc_bongkar,
    p.outpool_plan, p.outpool_actual, public.fleetora_dev_minutes(p.outpool_plan, p.outpool_actual),
    p.inpdc_plan, p.inpdc_actual, public.fleetora_dev_minutes(p.inpdc_plan, p.inpdc_actual),
    p.delivery_plan, p.delivery_actual, public.fleetora_dev_minutes(p.delivery_plan, p.delivery_actual),
    p.btp_plan, p.btp_actual, public.fleetora_dev_minutes(p.btp_plan, p.btp_actual),
    p.eval_outpool, p.eval_delivery, p.eval_btp,
    p.rd_outpool, p.rd_inpdc, p.rd_delivery, p.rd_btp,
    p.keterangan,
    count(*) OVER()::bigint
  FROM public.fleetora_lt_parsed p
  WHERE p.tanggal BETWEEN v_start AND v_end
    AND (p_area IS NULL OR p.area = p_area)
    AND (p_search IS NULL
      OR coalesce(p.nopol, '') ILIKE '%' || p_search || '%'
      OR coalesce(p.driver, '') ILIKE '%' || p_search || '%'
      OR coalesce(p.pdc_muat, '') ILIKE '%' || p_search || '%'
      OR coalesce(p.pdc_bongkar, '') ILIKE '%' || p_search || '%'
      OR coalesce(p.ritase, '') ILIKE '%' || p_search || '%'
      OR coalesce(p.area, '') ILIKE '%' || p_search || '%'
      OR coalesce(p.shift, '') ILIKE '%' || p_search || '%'
      OR coalesce(p.keterangan, '') ILIKE '%' || p_search || '%'
      OR coalesce(p.rd_outpool, '') ILIKE '%' || p_search || '%'
      OR coalesce(p.rd_inpdc, '') ILIKE '%' || p_search || '%'
      OR coalesce(p.rd_delivery, '') ILIKE '%' || p_search || '%'
      OR coalesce(p.rd_btp, '') ILIKE '%' || p_search || '%')
    AND (p_process IS NULL
      OR (p_process = 'OUTPOOL' AND (p.eval_outpool = 'Delay' OR (p.eval_outpool IS NULL AND public.fleetora_dev_minutes(p.outpool_plan, p.outpool_actual) > 15)))
      OR (p_process = 'IN_PDC' AND public.fleetora_dev_minutes(p.inpdc_plan, p.inpdc_actual) > 15)
      OR (p_process = 'DELIVERY' AND (p.eval_delivery = 'Delay' OR (p.eval_delivery IS NULL AND public.fleetora_dev_minutes(p.delivery_plan, p.delivery_actual) > 15)))
      OR (p_process = 'BACKTOPOOL' AND (p.eval_btp = 'Delay' OR (p.eval_btp IS NULL AND public.fleetora_dev_minutes(p.btp_plan, p.btp_actual) > 15))))
    AND (p_reason IS NULL OR (CASE p_process
      WHEN 'OUTPOOL' THEN p.rd_outpool = p_reason
      WHEN 'IN_PDC' THEN p.rd_inpdc = p_reason
      WHEN 'DELIVERY' THEN p.rd_delivery = p_reason
      WHEN 'BACKTOPOOL' THEN p.rd_btp = p_reason
      ELSE p.rd_outpool = p_reason OR p.rd_inpdc = p_reason OR p.rd_delivery = p_reason OR p.rd_btp = p_reason
    END))
  ORDER BY p.tanggal DESC, p.outpool_plan ASC NULLS LAST, p.nopol ASC
  LIMIT greatest(coalesce(p_limit, 10), 1)
  OFFSET greatest(coalesce(p_offset, 0), 0);
END;
$$;

-- RPC: daftar trip untuk halaman Journal (tabel trips)
DROP FUNCTION IF EXISTS public.fleetora_journal_trips(date, date, text, text, text, int);
DROP FUNCTION IF EXISTS public.fleetora_journal_trips(date, date, text, text, text, text, uuid, int);
CREATE OR REPLACE FUNCTION public.fleetora_journal_trips(
  p_start date DEFAULT NULL, p_end date DEFAULT NULL,
  p_shift text DEFAULT NULL, p_area text DEFAULT NULL, p_ritase text DEFAULT NULL,
  p_armada text DEFAULT NULL, p_driver uuid DEFAULT NULL,
  p_limit int DEFAULT 200
)
RETURNS TABLE(id text, tanggal date, nopol text, driver text, driver_id uuid, shift text, ritase text, area text,
              pdc_muat text, pdc_bongkar text,
              plan_dccp time, actual_outpool time, dev_outpool int,
              actual_in_pdc time, actual_out_pdc time, loading_minutes int,
              plan_unloading time, actual_unloading time, dev_unloading int,
              status text, driver_avatar text, total_count bigint)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE v_start date; v_end date; v_max date; tmp date;
BEGIN
  IF p_start IS NOT NULL AND p_end IS NOT NULL THEN
    v_start := LEAST(p_start, p_end); v_end := GREATEST(p_start, p_end);
  ELSE
    SELECT max(tanggal) INTO v_max FROM public.trips;
    v_start := coalesce(p_start, v_max - 29);
    v_end := coalesce(p_end, v_max);
    IF v_start > v_end THEN tmp := v_start; v_start := v_end; v_end := tmp; END IF;
  END IF;
  v_end := LEAST(v_end, v_start + 366);

  RETURN QUERY
  SELECT
    t.id::text, t.tanggal,
    coalesce(t.no_polisi, '')::text,
    coalesce(d.name, '')::text,
    t.driver_id,
    coalesce(t.shift, '')::text,
    coalesce(t.ritase_no, '')::text,
    coalesce(t.area, '')::text,
    coalesce(t.pdc_muat, '')::text,
    coalesce(t.pdc_bongkar, '')::text,
    t.plan_dccp, t.actual_outpool, public.fleetora_dev_minutes(t.plan_dccp, t.actual_outpool),
    t.actual_in_pdc, t.actual_out_pdc, public.fleetora_dev_minutes(t.actual_in_pdc, t.actual_out_pdc),
    t.plan_unloading, t.actual_unloading, public.fleetora_dev_minutes(t.plan_unloading, t.actual_unloading),
    CASE
      WHEN t.actual_unloading IS NOT NULL THEN 'SELESAI'
      WHEN t.actual_out_pdc IS NOT NULL THEN 'DI_TUJUAN'
      WHEN t.actual_in_pdc IS NOT NULL THEN 'LOADING'
      WHEN t.actual_outpool IS NOT NULL THEN 'BERANGKAT'
      ELSE 'MENUNGGU'
    END,
    coalesce(d.avatar_url, d.coaching_photo_url)::text,
    count(*) OVER()::bigint
  FROM public.trips t
  LEFT JOIN public.drivers d ON d.id = t.driver_id
  WHERE t.tanggal BETWEEN v_start AND v_end
    AND (p_shift IS NULL OR t.shift = p_shift)
    AND (p_area IS NULL OR t.area = p_area)
    AND (p_ritase IS NULL OR t.ritase_no = p_ritase)
    AND (p_armada IS NULL OR t.no_polisi = p_armada)
    AND (p_driver IS NULL OR t.driver_id = p_driver)
  ORDER BY t.tanggal DESC, t.plan_dccp ASC NULLS LAST, t.no_polisi ASC
  LIMIT greatest(coalesce(p_limit, 200), 1);
END;
$$;

GRANT EXECUTE ON FUNCTION public.fleetora_lt_processes(date, date, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.fleetora_lt_reasons(date, date, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.fleetora_lt_trend(date, date, text, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.fleetora_lt_trips(date, date, text, text, text, text, int, int) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.fleetora_journal_trips(date, date, text, text, text, text, uuid, int) TO anon, authenticated;

-- RPC: Fleet Planning leadtime (plan vs aktual ritase yang sudah delivery, per area)
CREATE OR REPLACE FUNCTION public.fleetora_lt_fleet_planning(
  p_start date DEFAULT NULL, p_end date DEFAULT NULL, p_area text DEFAULT NULL
)
RETURNS TABLE(area text, planned int, delivered int)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE v_start date; v_end date; v_max date;
BEGIN
  SELECT max(tanggal) INTO v_max FROM public.fleetora_lt_parsed;
  v_start := coalesce(p_start, v_max - 29);
  v_end := coalesce(p_end, v_max);
  IF v_start > v_end THEN v_start := v_end; END IF;
  v_end := LEAST(v_end, v_start + 366);

  RETURN QUERY
  SELECT p.area,
    count(*) FILTER (WHERE p.delivery_plan IS NOT NULL)::int,
    count(*) FILTER (WHERE p.delivery_plan IS NOT NULL AND p.delivery_actual IS NOT NULL)::int
  FROM public.fleetora_lt_parsed p
  WHERE p.tanggal BETWEEN v_start AND v_end
    AND coalesce(p.area, '') <> ''
    AND (p_area IS NULL OR p.area = p_area)
  GROUP BY p.area
  HAVING count(*) FILTER (WHERE p.delivery_plan IS NOT NULL) > 0
  ORDER BY 2 DESC;
END;
$$;

-- RPC: daftar armada/driver untuk Journal (klik -> lihat ritase-nya)
DROP FUNCTION IF EXISTS public.fleetora_journal_vehicles(date, date, text, text, text);
CREATE OR REPLACE FUNCTION public.fleetora_journal_vehicles(
  p_start date DEFAULT NULL, p_end date DEFAULT NULL,
  p_shift text DEFAULT NULL, p_area text DEFAULT NULL, p_ritase text DEFAULT NULL
)
RETURNS TABLE(nopol text, driver_id uuid, driver text, trip_count int, last_tanggal date, last_status text, avatar_url text, total_trips bigint)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE v_start date; v_end date; v_max date; tmp date;
BEGIN
  IF p_start IS NOT NULL AND p_end IS NOT NULL THEN
    v_start := LEAST(p_start, p_end); v_end := GREATEST(p_start, p_end);
  ELSE
    SELECT max(tanggal) INTO v_max FROM public.trips;
    v_start := coalesce(p_start, v_max - 29);
    v_end := coalesce(p_end, v_max);
    IF v_start > v_end THEN tmp := v_start; v_start := v_end; v_end := tmp; END IF;
  END IF;
  v_end := LEAST(v_end, v_start + 366);

  RETURN QUERY
  WITH base AS (
    SELECT t.no_polisi, t.driver_id, coalesce(d.name, '') AS driver_name, coalesce(d.avatar_url, d.coaching_photo_url) AS avatar_url, t.tanggal,
      CASE
        WHEN t.actual_unloading IS NOT NULL THEN 'SELESAI'
        WHEN t.actual_out_pdc IS NOT NULL THEN 'DI_TUJUAN'
        WHEN t.actual_in_pdc IS NOT NULL THEN 'LOADING'
        WHEN t.actual_outpool IS NOT NULL THEN 'BERANGKAT'
        ELSE 'MENUNGGU'
      END AS status
    FROM public.trips t
    LEFT JOIN public.drivers d ON d.id = t.driver_id
    WHERE t.tanggal BETWEEN v_start AND v_end
      AND coalesce(t.no_polisi, '') <> ''
      AND (p_shift IS NULL OR t.shift = p_shift)
      AND (p_area IS NULL OR t.area = p_area)
      AND (p_ritase IS NULL OR t.ritase_no = p_ritase)
  )
  SELECT coalesce(b.no_polisi, '')::text, b.driver_id, max(b.driver_name)::text,
    count(*)::int, max(b.tanggal),
    (array_agg(b.status ORDER BY b.tanggal DESC))[1],
    max(b.avatar_url)::text,
    sum(count(*)) OVER()::bigint
  FROM base b
  GROUP BY b.no_polisi, b.driver_id
  ORDER BY count(*) DESC, b.no_polisi ASC
  LIMIT 200;
END;
$$;

GRANT EXECUTE ON FUNCTION public.fleetora_lt_fleet_planning(date, date, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.fleetora_journal_vehicles(date, date, text, text, text) TO anon, authenticated;

-- ===========================================================================
-- Dashboard (mulai di sini)
-- Sumber: public.trips, public.armada, public.tenko_checks.
-- Tanggal referensi = tanggal trip terakhir bila p_date kosong.
-- ===========================================================================

-- RPC: ringkasan dashboard pada tanggal referensi
CREATE OR REPLACE FUNCTION public.fleetora_dashboard_summary(p_date date DEFAULT NULL)
RETURNS TABLE(ref_date date, total_armada int, armada_beroperasi int, driver_bertugas int,
              trip_total int, trip_selesai int, trip_aktif int, trip_menunggu int, trip_late int,
              tenko_ready int, tenko_restricted int, tenko_total int)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE v_ref date;
BEGIN
  SELECT coalesce(p_date, max(tanggal)) INTO v_ref FROM public.trips;

  RETURN QUERY
  SELECT v_ref,
    (SELECT count(*)::int FROM public.armada WHERE coalesce(nopol, '') <> ''),
    count(DISTINCT nullif(t.no_polisi, ''))::int,
    count(DISTINCT t.driver_id)::int,
    count(*)::int,
    count(*) FILTER (WHERE t.actual_unloading IS NOT NULL)::int,
    count(*) FILTER (WHERE t.actual_outpool IS NOT NULL AND t.actual_unloading IS NULL)::int,
    count(*) FILTER (WHERE t.actual_outpool IS NULL)::int,
    count(*) FILTER (WHERE public.fleetora_dev_minutes(t.plan_dccp, t.actual_outpool) > 15)::int,
    (SELECT count(*)::int FROM public.tenko_checks tc WHERE tc.tanggal = v_ref AND tc.status = 'READY'),
    (SELECT count(*)::int FROM public.tenko_checks tc WHERE tc.tanggal = v_ref AND tc.status IN ('RESTRICTED', 'BLOCKED')),
    (SELECT count(*)::int FROM public.tenko_checks tc WHERE tc.tanggal = v_ref)
  FROM public.trips t
  WHERE t.tanggal = v_ref;
END;
$$;

-- RPC: trip terbaru untuk dashboard (urutan aktivitas terakhir)
CREATE OR REPLACE FUNCTION public.fleetora_dashboard_trips(p_limit int DEFAULT 30)
RETURNS TABLE(id text, tanggal date, nopol text, driver text, driver_id uuid, shift text, ritase text, area text,
              pdc_muat text, pdc_bongkar text,
              plan_dccp time, actual_outpool time, dev_outpool int,
              actual_in_pdc time, actual_out_pdc time, loading_minutes int,
              plan_unloading time, actual_unloading time, dev_unloading int,
              status text, driver_avatar text, total_count bigint)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  RETURN QUERY
  SELECT
    t.id::text, t.tanggal,
    coalesce(t.no_polisi, '')::text,
    coalesce(d.name, '')::text,
    t.driver_id,
    coalesce(t.shift, '')::text,
    coalesce(t.ritase_no, '')::text,
    coalesce(t.area, '')::text,
    coalesce(t.pdc_muat, '')::text,
    coalesce(t.pdc_bongkar, '')::text,
    t.plan_dccp, t.actual_outpool, public.fleetora_dev_minutes(t.plan_dccp, t.actual_outpool),
    t.actual_in_pdc, t.actual_out_pdc, public.fleetora_dev_minutes(t.actual_in_pdc, t.actual_out_pdc),
    t.plan_unloading, t.actual_unloading, public.fleetora_dev_minutes(t.plan_unloading, t.actual_unloading),
    CASE
      WHEN t.actual_unloading IS NOT NULL THEN 'SELESAI'
      WHEN t.actual_out_pdc IS NOT NULL THEN 'DI_TUJUAN'
      WHEN t.actual_in_pdc IS NOT NULL THEN 'LOADING'
      WHEN t.actual_outpool IS NOT NULL THEN 'BERANGKAT'
      ELSE 'MENUNGGU'
    END,
    coalesce(d.avatar_url, d.coaching_photo_url)::text,
    count(*) OVER()::bigint
  FROM public.trips t
  LEFT JOIN public.drivers d ON d.id = t.driver_id
  ORDER BY t.tanggal DESC,
    coalesce(t.actual_unloading, t.actual_out_pdc, t.actual_in_pdc, t.actual_outpool) DESC NULLS LAST,
    t.plan_dccp DESC NULLS LAST, t.no_polisi ASC
  LIMIT greatest(coalesce(p_limit, 30), 1);
END;
$$;

-- RPC: tenko checks terbaru untuk dashboard
CREATE OR REPLACE FUNCTION public.fleetora_dashboard_tenko(p_limit int DEFAULT 30)
RETURNS TABLE(id text, tanggal date, waktu timestamptz, driver text, nopol text, shift text, area text,
              status text, fail_reason text, rute text)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  RETURN QUERY
  SELECT tc.id::text, tc.tanggal, tc.created_at,
    coalesce(tc.driver_name, '')::text, coalesce(tc.nopol, '')::text,
    coalesce(tc.shift, '')::text, coalesce(tc.area, '')::text,
    coalesce(tc.status, '')::text, coalesce(tc.fail_reason, '')::text, coalesce(tc.rute_tujuan, '')::text
  FROM public.tenko_checks tc
  ORDER BY tc.created_at DESC NULLS LAST, tc.tanggal DESC
  LIMIT greatest(coalesce(p_limit, 30), 1);
END;
$$;

GRANT EXECUTE ON FUNCTION public.fleetora_dashboard_summary(date) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.fleetora_dashboard_trips(int) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.fleetora_dashboard_tenko(int) TO anon, authenticated;


-- ===========================================================================
-- Dashboard Tenko (mulai di sini)
-- Sumber: public.tenko (era sheet, pemeriksaan kesehatan) digabung
-- public.tenko_checks (era web, checksheet gatepass). Keduanya domain berbeda
-- yang berjalan paralel; union di view ini menormalisasi kolom sejenis.
-- Definisi abnormal (konservatif, terdokumentasi): tensi sistolik>=130 /
-- diastolik>=85 / sistolik<90 / diastolik<60; suhu >37.5 / <35.5; alkohol >0;
-- denyut <60 / >100; SpO2 <95. Hasil: TIDAK_LAYAK bila status web
-- RESTRICTED/BLOCKED atau alkohol terdeteksi; PERHATIAN bila ada flag vital
-- abnormal lain; selebihnya OK. (Label tampil: OK / Fit With Restriction / NG.)
-- ===========================================================================

DROP VIEW IF EXISTS public.fleetora_tenko_parsed CASCADE;
CREATE VIEW public.fleetora_tenko_parsed AS
WITH sheet AS (
  SELECT
    'sheet'::text AS src, t.tanggal,
    t.driver_id,
    coalesce(nullif(t.nama_driver, ''), d.name, '') AS driver_name,
    coalesce(t.is_assistant, false) AS is_assistant,
    coalesce(t.nopol, '') AS nopol,
    coalesce(t.area, '') AS area,
    coalesce(t.customer, '') AS customer,
    ''::text AS shift,
    coalesce(t.rute_tujuan, '') AS rute,
    t.sistolik, nullif(t.diastolik, 0) AS diastolik, t.denyut_nadi AS denyut,
    t.suhu_tubuh AS suhu, t.alkohol, NULL::int AS spo2,
    coalesce(t.mata, '') AS mata, ''::text AS snellen, coalesce(t.fatigue, '') AS fatigue,
    NULL::text AS status_raw, ''::text AS fail_reason,
    coalesce(t.tim_tenko, '') AS checker,
    t.created_at,
    coalesce(d.avatar_url, d.coaching_photo_url) AS avatar,
    t.rest_time::numeric AS tidur
  FROM public.tenko t
  LEFT JOIN public.drivers d ON d.id = t.driver_id
  WHERE t.tanggal BETWEEN DATE '2020-01-01' AND DATE '2100-01-01'
),
web AS (
  SELECT
    'web'::text AS src, c.tanggal,
    CASE WHEN c.driver_id ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
         THEN c.driver_id::uuid END AS driver_id,
    coalesce(c.driver_name, '') AS driver_name,
    coalesce(c.is_assistant, false) AS is_assistant,
    coalesce(c.nopol, '') AS nopol,
    coalesce(c.area, '') AS area,
    coalesce(c.customer, '') AS customer,
    coalesce(c.shift, '') AS shift,
    coalesce(c.rute_tujuan, '') AS rute,
    c.sistolik, nullif(c.diastolik, 0) AS diastolik, c.denyut_nadi AS denyut,
    c.suhu, c.alkohol, c.spo2,
    coalesce(c.mata, '') AS mata, coalesce(c.snellen, '') AS snellen, coalesce(c.fatigue, '') AS fatigue,
    c.status AS status_raw, coalesce(c.fail_reason, '') AS fail_reason,
    coalesce(c.checked_by, '') AS checker,
    c.created_at,
    d.avatar_url AS avatar,
    NULL::numeric AS tidur
  FROM public.tenko_checks c
  LEFT JOIN public.drivers d ON d.id = CASE WHEN c.driver_id ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' THEN c.driver_id::uuid END
),
u AS (SELECT * FROM sheet UNION ALL SELECT * FROM web)
SELECT *,
  coalesce(sistolik >= 130 OR diastolik >= 85 OR sistolik < 90 OR diastolik < 60, false) AS f_tensi,
  coalesce(suhu > 37.5 OR suhu < 35.5, false) AS f_suhu,
  coalesce(alkohol > 0, false) AS f_alkohol,
  coalesce(denyut < 60 OR denyut > 100, false) AS f_denyut,
  coalesce(spo2 < 95, false) AS f_spo2,
  (fail_reason ILIKE '%APD%') AS f_apd,
  (fail_reason ILIKE '%Dokumen%') AS f_dokumen,
  (fail_reason ILIKE '%Hipertensi%') AS f_hipertensi,
  coalesce(tidur < 6, false) AS f_tidur,
  coalesce(nullif(upper(btrim(coalesce(fatigue, ''))), '') NOT IN ('OK', 'NORMAL'), false) AS f_fatigue,
  coalesce(nullif(upper(btrim(coalesce(mata, ''))), '') NOT IN ('OK', 'NORMAL'), false)
    OR coalesce(nullif(upper(btrim(coalesce(snellen, ''))), '') NOT LIKE '%OK%', false) AS f_mata,
  CASE
    WHEN coalesce(alkohol, 0) > 0 OR status_raw = 'BLOCKED'
      OR coalesce(sistolik >= 160 OR diastolik >= 100 OR suhu >= 38.5, false) THEN 'NG'
    WHEN coalesce(sistolik >= 130 OR diastolik >= 85 OR sistolik < 90 OR diastolik < 60, false)
      OR coalesce(suhu > 37.5 OR suhu < 35.5, false)
      OR coalesce(denyut < 60 OR denyut > 100, false)
      OR coalesce(spo2 < 95, false)
      OR coalesce(tidur < 6, false)
      OR coalesce(nullif(upper(btrim(coalesce(fatigue, ''))), '') NOT IN ('OK', 'NORMAL'), false)
      OR fail_reason ILIKE '%Hipertensi%'
      OR status_raw = 'RESTRICTED' THEN 'FIT_WITH_RESTRICTION'
    ELSE 'OK'
  END AS hasil
FROM u;

CREATE OR REPLACE VIEW public.fleetora_tenko_areas AS
SELECT area AS value, count(*)::int AS count
FROM public.fleetora_tenko_parsed
WHERE coalesce(area, '') <> '' AND area <> '-'
GROUP BY 1;

CREATE OR REPLACE VIEW public.fleetora_tenko_customers AS
SELECT customer AS value, count(*)::int AS count
FROM public.fleetora_tenko_parsed
WHERE coalesce(customer, '') <> ''
GROUP BY 1;

-- RPC: KPI dashboard tenko
CREATE OR REPLACE FUNCTION public.fleetora_tenko_kpi(
  p_start date DEFAULT NULL, p_end date DEFAULT NULL,
  p_area text DEFAULT NULL, p_customer text DEFAULT NULL, p_personel text DEFAULT NULL
)
RETURNS TABLE(total int, abnormal_tensi int, abnormal_suhu int, alkohol_n int, abnormal_denyut int,
              tidak_layak int, perhatian int, layak int, avg_sistolik numeric, avg_diastolik numeric)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE v_start date; v_end date; v_max date; tmp date;
BEGIN
  IF p_start IS NOT NULL AND p_end IS NOT NULL THEN
    v_start := LEAST(p_start, p_end); v_end := GREATEST(p_start, p_end);
  ELSE
    SELECT max(tanggal) INTO v_max FROM public.fleetora_tenko_parsed;
    v_start := coalesce(p_start, v_max - 29);
    v_end := coalesce(p_end, v_max);
    IF v_start > v_end THEN tmp := v_start; v_start := v_end; v_end := tmp; END IF;
  END IF;
  v_end := LEAST(v_end, v_start + 366);

  RETURN QUERY
  SELECT
    count(*)::int,
    count(*) FILTER (WHERE x.f_tensi)::int,
    count(*) FILTER (WHERE x.f_suhu)::int,
    count(*) FILTER (WHERE x.f_alkohol)::int,
    count(*) FILTER (WHERE x.f_denyut)::int,
    count(*) FILTER (WHERE x.hasil = 'NG')::int,
    count(*) FILTER (WHERE x.hasil = 'FIT_WITH_RESTRICTION')::int,
    count(*) FILTER (WHERE x.hasil = 'OK')::int,
    round(avg(x.sistolik)::numeric, 1),
    round(avg(x.diastolik)::numeric, 1)
  FROM public.fleetora_tenko_parsed x
  WHERE x.tanggal BETWEEN v_start AND v_end
    AND (p_area IS NULL OR x.area = p_area)
    AND (p_customer IS NULL OR x.customer = p_customer)
    AND (p_personel IS NULL OR (p_personel = 'assistant' AND x.is_assistant) OR (p_personel = 'driver' AND NOT x.is_assistant));
END;
$$;

-- RPC: tren harian (total, abnormal per jenis, rata-rata vital); denyut hanya dari era sheet (web = dummy 97)
DROP FUNCTION IF EXISTS public.fleetora_tenko_trend(date, date, text, text, text);
CREATE OR REPLACE FUNCTION public.fleetora_tenko_trend(
  p_start date DEFAULT NULL, p_end date DEFAULT NULL,
  p_area text DEFAULT NULL, p_customer text DEFAULT NULL, p_personel text DEFAULT NULL
)
RETURNS TABLE(bucket date, total int, abn_tensi int, abn_suhu int, alkohol_n int, abn_denyut int,
              abn_tidur int, abn_fatigue int, abn_mata int,
              avg_sistolik numeric, avg_diastolik numeric, avg_suhu numeric, avg_alkohol numeric, avg_denyut numeric, avg_tidur numeric)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE v_start date; v_end date; v_max date; tmp date;
BEGIN
  IF p_start IS NOT NULL AND p_end IS NOT NULL THEN
    v_start := LEAST(p_start, p_end); v_end := GREATEST(p_start, p_end);
  ELSE
    SELECT max(tanggal) INTO v_max FROM public.fleetora_tenko_parsed;
    v_start := coalesce(p_start, v_max - 29);
    v_end := coalesce(p_end, v_max);
    IF v_start > v_end THEN tmp := v_start; v_start := v_end; v_end := tmp; END IF;
  END IF;
  v_end := LEAST(v_end, v_start + 366);

  RETURN QUERY
  WITH days AS (SELECT generate_series(v_start, v_end, INTERVAL '1 day')::date AS d)
  SELECT days.d,
    count(x.tanggal)::int,
    count(*) FILTER (WHERE x.f_tensi)::int,
    count(*) FILTER (WHERE x.f_suhu)::int,
    count(*) FILTER (WHERE x.f_alkohol)::int,
    count(*) FILTER (WHERE x.f_denyut)::int,
    count(*) FILTER (WHERE x.f_tidur)::int,
    count(*) FILTER (WHERE x.f_fatigue)::int,
    count(*) FILTER (WHERE x.f_mata)::int,
    round(avg(x.sistolik)::numeric, 1),
    round(avg(x.diastolik)::numeric, 1),
    round(avg(x.suhu)::numeric, 2),
    round(avg(x.alkohol)::numeric, 2),
    round(avg(x.denyut) FILTER (WHERE x.src = 'sheet')::numeric, 1),
    round(avg(x.tidur)::numeric, 1)
  FROM days
  LEFT JOIN public.fleetora_tenko_parsed x ON x.tanggal = days.d
    AND (p_area IS NULL OR x.area = p_area)
    AND (p_customer IS NULL OR x.customer = p_customer)
    AND (p_personel IS NULL OR (p_personel = 'assistant' AND x.is_assistant) OR (p_personel = 'driver' AND NOT x.is_assistant))
  GROUP BY days.d
  ORDER BY days.d;
END;
$$;

-- RPC: pareto abnormalitas (semua jenis temuan, terurut jumlah)
CREATE OR REPLACE FUNCTION public.fleetora_tenko_pareto(
  p_start date DEFAULT NULL, p_end date DEFAULT NULL,
  p_area text DEFAULT NULL, p_customer text DEFAULT NULL, p_personel text DEFAULT NULL
)
RETURNS TABLE(kategori text, total int)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE v_start date; v_end date; v_max date; tmp date;
BEGIN
  IF p_start IS NOT NULL AND p_end IS NOT NULL THEN
    v_start := LEAST(p_start, p_end); v_end := GREATEST(p_start, p_end);
  ELSE
    SELECT max(tanggal) INTO v_max FROM public.fleetora_tenko_parsed;
    v_start := coalesce(p_start, v_max - 29);
    v_end := coalesce(p_end, v_max);
    IF v_start > v_end THEN tmp := v_start; v_start := v_end; v_end := tmp; END IF;
  END IF;
  v_end := LEAST(v_end, v_start + 366);

  RETURN QUERY
  WITH src AS (
    SELECT * FROM public.fleetora_tenko_parsed x
    WHERE x.tanggal BETWEEN v_start AND v_end
      AND (p_area IS NULL OR x.area = p_area)
      AND (p_customer IS NULL OR x.customer = p_customer)
      AND (p_personel IS NULL OR (p_personel = 'assistant' AND x.is_assistant) OR (p_personel = 'driver' AND NOT x.is_assistant))
  ),
  u AS (
    SELECT 'Tensi abnormal'::text AS kategori FROM src WHERE f_tensi
    UNION ALL SELECT 'Suhu abnormal' FROM src WHERE f_suhu
    UNION ALL SELECT 'Alkohol terdeteksi' FROM src WHERE f_alkohol
    UNION ALL SELECT 'Denyut abnormal' FROM src WHERE f_denyut
    UNION ALL SELECT 'SpO2 rendah' FROM src WHERE f_spo2
    UNION ALL SELECT 'Fatigue' FROM src WHERE f_fatigue
    UNION ALL SELECT 'Mata' FROM src WHERE f_mata
    UNION ALL SELECT 'Tidur kurang' FROM src WHERE f_tidur
  )
  SELECT u.kategori, count(*)::int FROM u GROUP BY 1 ORDER BY 2 DESC;
END;
$$;

-- RPC: distribusi hasil pemeriksaan (donut)
CREATE OR REPLACE FUNCTION public.fleetora_tenko_status(
  p_start date DEFAULT NULL, p_end date DEFAULT NULL,
  p_area text DEFAULT NULL, p_customer text DEFAULT NULL, p_personel text DEFAULT NULL
)
RETURNS TABLE(hasil text, total int)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE v_start date; v_end date; v_max date; tmp date;
BEGIN
  IF p_start IS NOT NULL AND p_end IS NOT NULL THEN
    v_start := LEAST(p_start, p_end); v_end := GREATEST(p_start, p_end);
  ELSE
    SELECT max(tanggal) INTO v_max FROM public.fleetora_tenko_parsed;
    v_start := coalesce(p_start, v_max - 29);
    v_end := coalesce(p_end, v_max);
    IF v_start > v_end THEN tmp := v_start; v_start := v_end; v_end := tmp; END IF;
  END IF;
  v_end := LEAST(v_end, v_start + 366);

  RETURN QUERY
  SELECT x.hasil, count(*)::int
  FROM public.fleetora_tenko_parsed x
  WHERE x.tanggal BETWEEN v_start AND v_end
    AND (p_area IS NULL OR x.area = p_area)
    AND (p_customer IS NULL OR x.customer = p_customer)
    AND (p_personel IS NULL OR (p_personel = 'assistant' AND x.is_assistant) OR (p_personel = 'driver' AND NOT x.is_assistant))
  GROUP BY 1
  ORDER BY CASE x.hasil WHEN 'OK' THEN 0 WHEN 'FIT_WITH_RESTRICTION' THEN 1 ELSE 2 END;
END;
$$;

-- RPC: cause breakdown — rincian penyebab abnormalitas kesehatan (di samping Pareto)
CREATE OR REPLACE FUNCTION public.fleetora_tenko_causes(
  p_start date DEFAULT NULL, p_end date DEFAULT NULL,
  p_area text DEFAULT NULL, p_customer text DEFAULT NULL, p_personel text DEFAULT NULL
)
RETURNS TABLE(kategori text, total int)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE v_start date; v_end date; v_max date; tmp date; v_today date := CURRENT_DATE;
BEGIN
  IF p_start IS NOT NULL AND p_end IS NOT NULL THEN
    v_start := LEAST(p_start, p_end); v_end := GREATEST(p_start, p_end);
  ELSE
    SELECT max(x.tanggal) INTO v_max FROM public.fleetora_tenko_parsed x;
    v_start := coalesce(p_start, v_max - 29);
    v_end := coalesce(p_end, v_max);
    IF v_start > v_end THEN tmp := v_start; v_start := v_end; v_end := tmp; END IF;
  END IF;
  v_end := LEAST(v_end, v_start + 366);

  RETURN QUERY
  WITH src AS (
    SELECT * FROM public.fleetora_tenko_parsed x
    WHERE x.tanggal BETWEEN v_start AND v_end
      AND (p_area IS NULL OR x.area = p_area)
      AND (p_customer IS NULL OR x.customer = p_customer)
      AND (p_personel IS NULL OR (p_personel = 'assistant' AND x.is_assistant) OR (p_personel = 'driver' AND NOT x.is_assistant))
  ),
  u AS (
    SELECT 'Hipertensi berat'::text AS kategori FROM src WHERE coalesce(sistolik >= 160 OR diastolik >= 100, false)
    UNION ALL SELECT 'Tensi tinggi' FROM src
      WHERE coalesce(sistolik >= 130 OR diastolik >= 85, false) AND NOT coalesce(sistolik >= 160 OR diastolik >= 100, false)
    UNION ALL SELECT 'Tensi rendah' FROM src WHERE coalesce(sistolik < 90 OR diastolik < 60, false)
    UNION ALL SELECT 'Suhu tinggi' FROM src WHERE coalesce(suhu > 37.5, false)
    UNION ALL SELECT 'Suhu rendah' FROM src WHERE coalesce(suhu < 35.5, false)
    UNION ALL SELECT 'Alkohol terdeteksi' FROM src WHERE f_alkohol
    UNION ALL SELECT 'Denyut tinggi' FROM src WHERE coalesce(denyut > 100, false)
    UNION ALL SELECT 'Denyut rendah' FROM src WHERE coalesce(denyut < 60, false)
    UNION ALL SELECT 'SpO2 rendah' FROM src WHERE f_spo2
    UNION ALL SELECT 'Fatigue' FROM src WHERE f_fatigue
    UNION ALL SELECT 'Mata' FROM src WHERE f_mata
    UNION ALL SELECT 'Tidur kurang (<6 jam)' FROM src WHERE f_tidur
  )
  SELECT u.kategori, count(*)::int FROM u GROUP BY 1 ORDER BY 2 DESC;
END;
$$;

-- RPC: tabel detail tenko (pagination + flag cross-filter + search)
DROP FUNCTION IF EXISTS public.fleetora_tenko_checks(date, date, text, text, text, text, text, int, int);
CREATE OR REPLACE FUNCTION public.fleetora_tenko_checks(
  p_start date DEFAULT NULL, p_end date DEFAULT NULL,
  p_area text DEFAULT NULL, p_customer text DEFAULT NULL, p_personel text DEFAULT NULL,
  p_flag text DEFAULT NULL, p_search text DEFAULT NULL,
  p_limit int DEFAULT 10, p_offset int DEFAULT 0
)
RETURNS TABLE(src text, tanggal date, driver_name text, is_assistant boolean, nopol text, area text, customer text,
              shift text, rute text, sistolik int, diastolik int, denyut int, suhu numeric, alkohol numeric, spo2 int,
              mata text, fatigue text, status_raw text, fail_reason text, hasil text, avatar text, tidur numeric, total_count bigint)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE v_start date; v_end date; v_max date; tmp date;
BEGIN
  IF p_start IS NOT NULL AND p_end IS NOT NULL THEN
    v_start := LEAST(p_start, p_end); v_end := GREATEST(p_start, p_end);
  ELSE
    SELECT max(x.tanggal) INTO v_max FROM public.fleetora_tenko_parsed x;
    v_start := coalesce(p_start, v_max - 29);
    v_end := coalesce(p_end, v_max);
    IF v_start > v_end THEN tmp := v_start; v_start := v_end; v_end := tmp; END IF;
  END IF;
  v_end := LEAST(v_end, v_start + 366);

  RETURN QUERY
  SELECT x.src, x.tanggal, x.driver_name, x.is_assistant, x.nopol, x.area, x.customer,
    x.shift, x.rute, x.sistolik, x.diastolik, x.denyut, x.suhu, x.alkohol, x.spo2,
    x.mata, x.fatigue, x.status_raw, x.fail_reason, x.hasil, x.avatar, x.tidur,
    count(*) OVER()::bigint
  FROM public.fleetora_tenko_parsed x
  WHERE x.tanggal BETWEEN v_start AND v_end
    AND (p_area IS NULL OR x.area = p_area)
    AND (p_customer IS NULL OR x.customer = p_customer)
    AND (p_personel IS NULL OR (p_personel = 'assistant' AND x.is_assistant) OR (p_personel = 'driver' AND NOT x.is_assistant))
    AND (p_flag IS NULL
      OR (p_flag = 'tensi' AND x.f_tensi)
      OR (p_flag = 'suhu' AND x.f_suhu)
      OR (p_flag = 'alkohol' AND x.f_alkohol)
      OR (p_flag IN ('tidak_layak', 'ng') AND x.hasil = 'NG'))
    AND (p_search IS NULL
      OR coalesce(x.driver_name, '') ILIKE '%' || p_search || '%'
      OR coalesce(x.nopol, '') ILIKE '%' || p_search || '%'
      OR coalesce(x.customer, '') ILIKE '%' || p_search || '%'
      OR coalesce(x.rute, '') ILIKE '%' || p_search || '%'
      OR coalesce(x.fail_reason, '') ILIKE '%' || p_search || '%')
  ORDER BY x.tanggal DESC, x.created_at DESC NULLS LAST, x.driver_name ASC
  LIMIT greatest(coalesce(p_limit, 10), 1)
  OFFSET greatest(coalesce(p_offset, 0), 0);
END;
$$;

GRANT EXECUTE ON FUNCTION public.fleetora_tenko_kpi(date, date, text, text, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.fleetora_tenko_trend(date, date, text, text, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.fleetora_tenko_pareto(date, date, text, text, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.fleetora_tenko_status(date, date, text, text, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.fleetora_tenko_causes(date, date, text, text, text) TO anon, authenticated;

-- RPC: driver abnormal per penyebab (drill-down Cause Breakdown)
CREATE OR REPLACE FUNCTION public.fleetora_tenko_cause_drivers(
  p_start date DEFAULT NULL, p_end date DEFAULT NULL,
  p_area text DEFAULT NULL, p_customer text DEFAULT NULL, p_personel text DEFAULT NULL,
  p_cause text DEFAULT NULL
)
RETURNS TABLE(driver_id text, driver_name text, avatar text, is_assistant boolean, nopol text, area text,
              findings int, latest_tanggal date, last_sistolik int, last_diastolik int, last_suhu numeric)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE v_start date; v_end date; v_max date; tmp date;
BEGIN
  IF p_start IS NOT NULL AND p_end IS NOT NULL THEN
    v_start := LEAST(p_start, p_end); v_end := GREATEST(p_start, p_end);
  ELSE
    SELECT max(x.tanggal) INTO v_max FROM public.fleetora_tenko_parsed x;
    v_start := coalesce(p_start, v_max - 29);
    v_end := coalesce(p_end, v_max);
    IF v_start > v_end THEN tmp := v_start; v_start := v_end; v_end := tmp; END IF;
  END IF;
  v_end := LEAST(v_end, v_start + 366);

  RETURN QUERY
  SELECT
    coalesce(max(x.driver_id::text), '') AS driver_id,
    x.driver_name,
    max(x.avatar) AS avatar,
    bool_or(x.is_assistant) AS is_assistant,
    (array_agg(x.nopol ORDER BY x.tanggal DESC, x.created_at DESC NULLS LAST))[1] AS nopol,
    (array_agg(x.area ORDER BY x.tanggal DESC, x.created_at DESC NULLS LAST))[1] AS area,
    count(*)::int AS findings,
    max(x.tanggal) AS latest_tanggal,
    (array_agg(x.sistolik ORDER BY x.tanggal DESC, x.created_at DESC NULLS LAST))[1] AS last_sistolik,
    (array_agg(x.diastolik ORDER BY x.tanggal DESC, x.created_at DESC NULLS LAST))[1] AS last_diastolik,
    (array_agg(x.suhu ORDER BY x.tanggal DESC, x.created_at DESC NULLS LAST))[1] AS last_suhu
  FROM public.fleetora_tenko_parsed x
  WHERE x.tanggal BETWEEN v_start AND v_end
    AND (p_area IS NULL OR x.area = p_area)
    AND (p_customer IS NULL OR x.customer = p_customer)
    AND (p_personel IS NULL OR (p_personel = 'assistant' AND x.is_assistant) OR (p_personel = 'driver' AND NOT x.is_assistant))
    AND (
      (p_cause = 'Hipertensi berat' AND coalesce(x.sistolik >= 160 OR x.diastolik >= 100, false))
      OR (p_cause = 'Tensi tinggi' AND coalesce(x.sistolik >= 130 OR x.diastolik >= 85, false) AND NOT coalesce(x.sistolik >= 160 OR x.diastolik >= 100, false))
      OR (p_cause = 'Tensi rendah' AND coalesce(x.sistolik < 90 OR x.diastolik < 60, false))
      OR (p_cause = 'Suhu tinggi' AND coalesce(x.suhu > 37.5, false))
      OR (p_cause = 'Suhu rendah' AND coalesce(x.suhu < 35.5, false))
      OR (p_cause = 'Alkohol terdeteksi' AND x.f_alkohol)
      OR (p_cause = 'Denyut tinggi' AND coalesce(x.denyut > 100, false))
      OR (p_cause = 'Denyut rendah' AND coalesce(x.denyut < 60, false))
      OR (p_cause = 'SpO2 rendah' AND x.f_spo2)
      OR (p_cause = 'Fatigue' AND x.f_fatigue)
      OR (p_cause = 'Mata' AND x.f_mata)
      OR (p_cause = 'Tidur kurang (<6 jam)' AND x.f_tidur)
    )
  GROUP BY x.driver_name
  ORDER BY findings DESC, x.driver_name ASC
  LIMIT 50;
END;
$$;

GRANT EXECUTE ON FUNCTION public.fleetora_tenko_cause_drivers(date, date, text, text, text, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.fleetora_tenko_checks(date, date, text, text, text, text, text, int, int) TO anon, authenticated;


-- ===========================================================================
-- Emisi CO2 (mulai di sini)
-- Faktor per ritase (kg CO2) hasil kalibrasi operasional TMMIN:
--   IKT: Bekasi 147 / Karawang 131,3 · PTB: Bekasi 268 / Karawang 171,5.
-- Pool berpindah Bekasi -> Karawang per 1 Okt 2024: sebelum itu trip aktual
-- memakai faktor Bekasi, sesudahnya faktor Karawang (aktual), dan faktor
-- Bekasi sesudahnya menjadi skenario simulasi. Tujuan/area lain memakai
-- rata-rata faktor TMMIN (Bekasi 207,5 / Karawang 151,4) sebagai estimasi.
-- ===========================================================================

CREATE OR REPLACE VIEW public.fleetora_co2_factors AS
SELECT * FROM (VALUES
  ('TMMIN'::text, 'IKT'::text, 147.0::numeric, 131.3::numeric),
  ('TMMIN', 'PTB', 268.0, 171.5),
  ('*', '*', 207.5, 151.4)
) AS v(area, tujuan, kg_bekasi, kg_karawang);

CREATE OR REPLACE VIEW public.fleetora_co2_areas AS
SELECT area AS value, count(*)::int AS count
FROM public.trips
WHERE coalesce(area, '') <> ''
GROUP BY 1;

CREATE OR REPLACE FUNCTION public.fleetora_co2_summary(
  p_start date DEFAULT NULL, p_end date DEFAULT NULL, p_area text DEFAULT NULL
)
RETURNS TABLE(ritase int, co2_aktual_kg numeric, co2_bekasi_kg numeric, co2_karawang_kg numeric, ref_date date)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE v_start date; v_end date;
BEGIN
  SELECT min(t.tanggal), max(t.tanggal) INTO v_start, v_end FROM public.trips t;
  v_start := coalesce(p_start, v_start);
  v_end := coalesce(p_end, v_end);
  IF v_start > v_end THEN v_start := v_end; END IF;

  RETURN QUERY
  SELECT
    count(*)::int,
    round(sum(CASE WHEN t.tanggal < DATE '2024-10-01' THEN coalesce(f.kg_bekasi, 207.5) ELSE coalesce(f.kg_karawang, 151.4) END)::numeric, 1),
    round(sum(coalesce(f.kg_bekasi, 207.5))::numeric, 1),
    round(sum(coalesce(f.kg_karawang, 151.4))::numeric, 1),
    v_end
  FROM public.trips t
  LEFT JOIN public.fleetora_co2_factors f ON f.area = t.area AND f.tujuan = t.pdc_bongkar
  WHERE t.tanggal BETWEEN v_start AND v_end
    AND (p_area IS NULL OR t.area = p_area);
END;
$$;

-- RPC: tren CO2 per bucket granularitas (day/week/month/quarter)
CREATE OR REPLACE FUNCTION public.fleetora_co2_trend(
  p_start date DEFAULT NULL, p_end date DEFAULT NULL, p_area text DEFAULT NULL, p_granularity text DEFAULT 'monthly'
)
RETURNS TABLE(bucket date, label text, ritase int, co2_bekasi_kg numeric, co2_karawang_kg numeric)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_start date; v_end date; v_min date; v_max date; v_unit text; v_step interval;
BEGIN
  SELECT min(t.tanggal), max(t.tanggal) INTO v_min, v_max FROM public.trips t;
  v_start := coalesce(p_start, v_min);
  v_end := coalesce(p_end, v_max);
  IF v_start > v_end THEN v_start := v_end; END IF;
  v_unit := CASE coalesce(nullif(p_granularity, ''), 'monthly')
    WHEN 'daily' THEN 'day' WHEN 'weekly' THEN 'week' WHEN 'quarterly' THEN 'quarter' ELSE 'month' END;
  v_step := CASE v_unit WHEN 'day' THEN INTERVAL '1 day' WHEN 'week' THEN INTERVAL '1 week'
    WHEN 'quarter' THEN INTERVAL '3 months' ELSE INTERVAL '1 month' END;
  v_start := date_trunc(v_unit, v_start)::date;

  RETURN QUERY
  WITH buckets AS (
    SELECT generate_series(v_start, v_end, v_step)::date AS b
  )
  SELECT
    bk.b,
    CASE v_unit
      WHEN 'day' THEN to_char(bk.b, 'DD Mon')
      WHEN 'week' THEN to_char(bk.b, 'DD Mon')
      WHEN 'quarter' THEN 'Q' || trim(to_char(bk.b, 'Q')) || ' ' || to_char(bk.b, 'YY')
      ELSE to_char(bk.b, 'Mon YY')
    END,
    count(t.id)::int,
    round(coalesce(sum(coalesce(f.kg_bekasi, 207.5)), 0)::numeric, 1),
    round(coalesce(sum(coalesce(f.kg_karawang, 151.4)), 0)::numeric, 1)
  FROM buckets bk
  LEFT JOIN public.trips t ON date_trunc(v_unit, t.tanggal)::date = bk.b
    AND (p_area IS NULL OR t.area = p_area)
  LEFT JOIN public.fleetora_co2_factors f ON f.area = t.area AND f.tujuan = t.pdc_bongkar
  GROUP BY bk.b
  ORDER BY bk.b;
END;
$$;

GRANT EXECUTE ON FUNCTION public.fleetora_co2_summary(date, date, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.fleetora_co2_trend(date, date, text, text) TO anon, authenticated;

-- Kunci hak akses view: default Supabase memberi ALL privilege ke anon/authenticated
-- pada objek baru; view fleetora_* hanya boleh SELECT (tidak ada yang perlu INSERT/UPDATE).
REVOKE ALL ON public.fleetora_eco_areas, public.fleetora_eco_customers, public.fleetora_eco_parsed,
  public.fleetora_planning_armada, public.fleetora_planning_drivers, public.fleetora_planning_tujuan,
  public.fleetora_planning_ritase_options, public.fleetora_lt_parsed, public.fleetora_lt_areas,
  public.fleetora_journal_areas, public.fleetora_journal_shifts,
  public.fleetora_tenko_parsed, public.fleetora_tenko_areas, public.fleetora_tenko_customers,
  public.fleetora_co2_factors, public.fleetora_co2_areas
FROM anon, authenticated;
GRANT SELECT ON public.fleetora_eco_areas, public.fleetora_eco_customers, public.fleetora_eco_parsed,
  public.fleetora_planning_armada, public.fleetora_planning_drivers, public.fleetora_planning_tujuan,
  public.fleetora_planning_ritase_options, public.fleetora_lt_parsed, public.fleetora_lt_areas,
  public.fleetora_journal_areas, public.fleetora_journal_shifts,
  public.fleetora_tenko_parsed, public.fleetora_tenko_areas, public.fleetora_tenko_customers,
  public.fleetora_co2_factors, public.fleetora_co2_areas
TO anon, authenticated;
