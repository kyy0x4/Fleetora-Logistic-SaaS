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
