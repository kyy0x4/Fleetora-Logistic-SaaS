# Audit Database untuk SaaS (target ala MCeasy) — 16 Des 2026

Audit read-only terhadap database Supabase produksi saat ini (query `pg_stat_user_tables`,
`pg_indexes`, constraints, `pg_policies`, dan profil kualitas data). Dokumen ini
menilai: **cukupkah struktur &amp; data sekarang untuk dijadikan SaaS multi-tenant
seperti MCeasy, dan bagaimana infrastruktur pusat datanya seharusnya?**

## 1. Verdict singkat

- **Sebagai alat operasional single-tenant (KMDI saja): cocok dan sudah terbukti.**
  Dashboard, leadtime, eco, planning, journal, tenko berjalan di atasnya; volume
  datanya masih kecil (semua tabel bisnis gabungan ±180 MB, terbesar `leadtimes` 69 MB).
- **Sebagai SaaS multi-tenant: belum bisa langsung.** Penghalangnya bukan performa
  PostgreSQL (satu node Postgres masih jauh dari batas), melainkan **struktur**:
  belum ada konsep tenant sama sekali, skema `leadtimes` masih JSONB bebas per
  template area, belum ada tabel telemetri GPS, dan beberapa tabel inti belum
  saling terhubung lewat foreign key.
- Rekomendasi model: **pooled multi-tenancy** (`tenant_id` di semua tabel bisnis +
  RLS per tenant) untuk fase awal — bukan satu database per tenant seperti desain
  awal di `architecture.md` §4/ADR-002. Silo per-tenant hanya untuk klien enterprise
  yang membutuhkannya nanti. Alasan: biaya operasional &amp; migrasi per database
  tenant tidak sebanding manfaatnya di skala puluhan tenant; pooled dengan indeks
  komposit `(tenant_id, …)` adalah pola standar SaaS fleet menengah dan cocok
  dengan jalur Supabase yang sudah berjalan.

## 2. Inventaris saat ini (bukti audit)

| Tabel | Baris | Ukuran | Catatan |
|---|---|---|---|
| `leadtimes` | 42.914 | 69 MB | JSONB `checkpoints`/`status_info`, template beda per area |
| `trips` | 40.267 | 20 MB | PK teks bisnis (`TMMIN-…-RIT1`), waktu hanya `time` (tanpa tanggal) |
| `eco_driving_violations` | 17.537 | 27 MB | Semua kolom mentah `text` (tanggal, jam, lat/lng) + `ts` |
| `tenko` | 27.763 | 16 MB | Kesehatan (tensi, nadi, suhu, mata) — domain MCU |
| `tenko_checks` | 4.410 | 3 MB | Checksheet (APD/dokumen/gatepass), `driver_id` **text**, ±52% non-UUID |
| `audit_logs` | 13.773 | 26 MB | Sudah ada — aset bagus untuk SaaS |
| `drivers` | 340 | 176 kB | Induk driver untuk FK `trips`/`leadtimes`/`tenko` |
| `armada` | 506 | 144 kB | Master kendaraan ramping: belum ada device/IMEI, odometer, status |
| `user_profiles` / `app_user_roles` | 7 / 8 | — | Role diikat **email** (bukan user_id/tenant), 11 user auth |
| `kr_reports`, `driver_coaching_sessions`, `p2h`, `handover_*` | ribuan | kecil | Modul pendukung sudah punya PK &amp; beberapa FK |
| `subscription` | 0 | 112 kB | Tabel billing ada tapi kosong |

Objek turunan: 11 view `fleetora_*` + 24 function (RPC dashboard/leadtime/planning/journal).

Kekuatan yang sudah benar:

- RLS aktif di **semua** tabel bisnis; policy selfie `user_profiles` sudah benar.
- Indeks kunci sudah ada di tabel besar: `idx_leadtimes_tanggal_area`, `idx_trips_tanggal_area`,
  `idx_trips_driver_tanggal`, indeks eco per tanggal/area/customer/pengemudi.
- FK inti ada: `trips.driver_id → drivers`, `leadtimes.driver_id → drivers`, coaching/training → drivers.
- Data operasional nyata sejak Jan 2024 (bukan data contoh) — fondasi isi SaaS sudah berbentuk.

## 3. Penghalang utama (terurut dampak)

1. **Tidak ada tenancy.** Tidak ada kolom `tenant_id`/`company_id` di tabel mana pun
   (`customer` di tenko/eco hanyalah nama pelanggan dari sumber data). Role global
   per email (`app_user_roles`, dicek fungsi `is_owner()/is_staff()`). Klien kedua
   tidak bisa di-onboard tanpa risiko melihat data KMDI — ini blocker nomor satu.
2. **Belum ada telemetri GPS.** Tidak ada tabel posisi sama sekali; `armada` tidak
   punya device ID. Padahal inti SaaS fleet ala MCeasy adalah GPS tracking. Liveview
   saat ini simulasi.
3. **`leadtimes` JSONB tanpa skema.** Nama kunci beda per area/template dan sebagian
   nilai berformat datetime teks — sudah terbukti menimbulkan pekerjaan perbaikan
   berulang (§2.20: `IN PDC` vs `In PDC`, format `DD/MM/YYYY HH:MM`).
   Untuk SaaS multi-klien, format sumber tiap klien akan lebih beragam lagi:
   wajib dinormalisasi saat ingest, bukan dibaca mentah oleh view.
4. **Relasi kendaraan lemah.** `trips` menunjuk armada lewat teks `no_polisi`
   (bukan FK ke `armada.id`), 529 trip yatim tidak cocok dengan master armada,
   tidak ada indeks di `trips.no_polisi`; waktu trip hanya `time` tanpa tanggal
   sehingga logika lintas tengah malam harus diakali (wrap 1440 dst.).
5. **Identitas driver tidak tunggal.** `leadtimes` menyimpan nama teks + `driver_id`
   opsional (95% terisi), `tenko_checks.driver_id` bertipe text tanpa FK, nama
   driver duplikat masih ada (2 grup nama ganda).
6. **Dua tabel "tenko" membingungkan** — sebenarnya dua domain berbeda (kesehatan/MCU
   vs checksheet gatepass) tapi bernama mirip; di SaaS harus dipisah tegas.
   Kualitas data juga perlu pagar: ada baris `tenko` bertanggal tahun 20260,
   664 trip `actual_in_pdc` tanpa outpool, dan 79% aktual outpool jauh lebih awal
   dari Plan DCCP (semantik plan perlu dikonfirmasi operasional — §2.11/§8 handoff).
7. **Data mentah eco bertipe text** (tanggal/jam/koordinat) — seluruh parsing
   diulang di SQL frontend-facing; untuk telemetri/eventanalysis harus numerik.
8. **Keamanan akses saat ini anon** (grant `anon` pada view/RPC untuk mode tanpa
   server) — tidak bisa dibawa ke SaaS berbayar apa adanya; jalurnya sudah dicatat
   di handoff §8 (cabut anon, `security_invoker`, authenticated per tenant).

## 4. Desain target (pooled multi-tenant)

Prinsip: satu PostgreSQL terkelola (tetap Supabase di fase awal), isolasi lewat
`tenant_id` + RLS, data mentah dinormalisasi **saat masuk** (ingestion), dashboard
membaca ringkasan — bukan menghitung ulang dari data mentah.

Tabel inti baru/transformasi:

| Tabel | Isi / perubahan kunci |
|---|---|
| `tenants` | Klien SaaS (KMDI = tenant pertama, backfill) |
| `memberships` | Pengganti `app_user_roles` berbasis email: `(tenant_id, user_id, role)` unik |
| `vehicles` | Evolusi `armada`: + `tenant_id`, `device_id`/IMEI, odometer, status, `registration_no` unik per tenant |
| `drivers` | + `tenant_id`, identitas tunggal (NIK unik per tenant) |
| `vehicle_assignments` | Riwayat driver↔kendaraan (untuk coaching &amp; eco per driver) |
| `routes` + `route_checkpoints` | Master rute/PDC/zona (sekarang kode teks bebas `pdc_muat/bongkar`) |
| `trips` | FK ke vehicle/driver/route; kolom waktu menjadi `timestamptz` (planned &amp; actual per checkpoint atau ringkas) |
| `checkpoint_events` | Normalisasi `leadtimes` JSONB: `(tenant_id, trip_id, checkpoint_type, planned_at, actual_at, source)` — parser per template dipindah ke ingestion |
| `telemetry_positions` | GPS: `(tenant_id, vehicle_id, recorded_at, lat, lng, speed, heading, accuracy)` — partisi bulanan, lihat §5 |
| `eco_events` | Normalisasi `eco_driving_violations`: tanggal/koordinat numerik, `driver_id` &amp; `vehicle_id` FK, kategori/severity enum |
| `tenko_sessions` + `tenko_items` | Satukan domain checksheet (dari `tenko_checks`) dengan keputusan supervisor; pisahkan dari modul kesehatan `medical_checks` (eks-`tenko`) |
| `maintenance_orders` | Evolusi `p2h`/`kr_reports` |
| `fuel_logs` | Baru (MCeasy punya modul BBM) — opsional fase lanjut |
| `alerts` / `incidents` | Geofence, overspeed ekstrem, hasil abnormal tenko |
| `audit_logs` | Tetap, + `tenant_id` |
| `subscriptions` / `usage_meters` | Evolusi tabel `subscription` yang kosong: paket, batas armada/device, periode billing |

Aturan indeks &amp; performa:

- Semua query operasional difilter `(tenant_id, tanggal desc)` / `(tenant_id, vehicle_id, recorded_at desc)` — indeks komposit per pola query dashboard, bukan indeks tunggal acak.
- Telemetri: partisi per bulan (atau hypertable Timescale bila pindah mandiri) + indeks BRIN pada `recorded_at` dan indeks `(vehicle_id, recorded_at desc)` per partisi; retensi panas ±90 hari lalu rollup harian.
- Tabel ringkasan ter-materialisasi oleh worker (leadtime harian per tenant/area, skor eco per driver, jarak per kendaraan) — dashboard tidak menghitung dari data mentah.
- Pagination keyset untuk tabel besar; timeout statement per role; pooler (PgBouncer/Supabase pooler) untuk koneksi aplikasi.
- JSONB sumber (impor awal) disimpan apa adanya di kolom `raw` untuk audit, tetapi tidak dibaca view aplikasi.

## 5. Infrastruktur pusat data per fase

**Fase 0 — sekarang (single tenant, tanpa server):**
Satu project Supabase (Postgres terkelola + Auth + Storage sudah ada; bucket
`user-avatars`, `Foto SIM/Driver/Coaching`, `tenko-evidence` terbukti jalan).
Volume saat ini ±180 MB — satu node terkecil pun berlebih. Tugas fase ini adalah
**kebersihan skema** (§6), bukan menambah server.

**Fase 1 — SaaS beta (beberapa tenant, GPS trial 2–5 armada → puluhan):**
Tetap satu Postgres pooled + `tenant_id`/RLS. Jalur data baru:
app/perangkat → HTTPS batch (idempotency key) → ingestion menulis `telemetry_positions`
(batch insert, bukan per titik) → Redis menyimpan posisi terakhir untuk liveview →
worker menulis ringkasan. API NestJS dormant dihidupkan sebagai satu-satunya jalur
baca/tulis aplikasi (menggantikan grant anon), frontend Supabase langsung hanya
untuk fase demo. Estimasi beban telemetri: per 500 armada @ interval 30 dtk ≈
1,44 juta baris/hari (~43 jt/bulan, orde 60–80 GB/bulan dengan indeks) — Postgres
terpartisi sanggup, tapi retensi &amp; rollup wajib sejak hari pertama; interval 60 dtk
memangkas setengahnya.

**Fase 2 — skala (ratusan tenant / ribuan armada):**
- Telemetri: TimescaleDB (hypertable + kompresi) atau tetap partisi native +
  replica baca khusus analitik; ClickHouse hanya bila rollup Postgres terbukti kurang.
- Silo database per tenant **hanya** untuk klien enterprise yang menuntut isolasi
  fisik — pooled tetap untuk pasar umum (keputusan ini menimpa desain silo di
  `architecture.md` §4 untuk fase awal; control-plane mapping dipertahankan gagasannya).
- Object storage terpisah dari DB (Supabase Storage/S3) untuk foto/video/telemetri arsip.
- Observability (metrik/instrumen query lambat, alert kapasitas), backup PITR,
  uji restore berkala — syarat jual SaaS.

**Belum perlu:** Kubernetes, microservice terpisah per modul, database per tenant
untuk semua klien, atau vendor telemetri khusus — semua menambah biaya operasional
tanpa manfaat di skala &lt;50 tenant.

## 6. Jalur migrasi dari database saat ini (terurut, tanpa downtime)

1. Tambah `tenants` + `tenant_id` (default tenant KMDI, backfill massal) ke semua
   tabel bisnis; buat `memberships` dari `app_user_roles` + `user_profiles`.
2. Aktifkan policy RLS tenant (`tenant_id = claim tenant dari JWT`) **bersamaan**
   dengan pencabutan grant anon (§8 handoff) — jangan salah satu saja.
3. Normalisasi `leadtimes` → `checkpoint_events` memakai parser varian kunci &
   format yang sudah terbukti di §2.20, per area/template; JSON lama dipertahankan
   sebagai `raw` hingga migrasi tuntas.
4. Perbaiki relasi: `trips.vehicle_id` FK (cocokkan `no_polisi`, karantina 529 yatim
   untuk dibersihkan operasional), ubah waktu trip menjadi `timestamptz`
   (tanggal + jam + aturan wrap tengah malam yang sudah ada).
5. Satukan identitas driver: petakan `tenko_checks.driver_id` teks → `drivers.id`
   (via NIK/nama), pisahkan penamaan tenko kesehatan vs checksheet.
6. Ubah `eco_driving_violations` menjadi event numerik saat ingest berikutnya
   (view `fleetora_eco_parsed` menjadi jembatan sementara).
7. Tambah tabel telemetri terpartisi + ingestion trial; liveview membaca tabel ini
   (bukan simulasi) untuk armada uji.
8. Indeks komposit tenant-aware &amp; tabel ringkasan worker; ukur dengan
   `pg_stat_statements` sebelum menambah indeks apa pun.
9. Baru setelah 1–8 stabil: onboarding tenant kedua sebagai uji isolasi penuh.

## 7. Jawaban atas pertanyaan "cocok untuk SaaS seperti MCeasy?"

**Datanya cocok sebagai fondasi isi** (master armada/driver, trip, leadtime, eco,
tenko, coaching, p2h — cakupannya sudah ala produk fleet), dan volumenya masih
ringan. **Strukturnya belum**: tanpa tenancy, tanpa telemetri, dan dengan skema
JSONB bebas, ia adalah aplikasi internal satu perusahaan yang sangat baik, bukan
produk multi-klien. Kabar baiknya jaraknya terukur dan bertahap (§6) — tidak perlu
membuang database yang ada; migrasi bertahap di atas portabel karena fondasi
Postgres + RLS + Storage-nya memang arah yang benar untuk SaaS fase awal.
