# Fleetora / KMDI Monitoring Center — Progress & Handoff

Updated: 2026-12-15
Branch: `Experiment`
Last pushed commit: `a29c46c` — *fix(web): full-fill Planning charts, chart cross-filters, date picker portal theme* (+ animasi semua halaman sesudahnya)
Status: commit `a29c46c` (chart Planning full-fill + cross-filter, fix date picker portal) dan animasi masuk semua halaman sudah ter-push ke `origin/Experiment`. Working tree bersih kecuali `.github/skills/skill-inspector/` untracked lama.

> Baca dokumen ini sebelum melanjutkan pekerjaan. Selalu verifikasi kondisi kode & database saat ini — dokumen bisa tertinggal dari implementasi.

## 1. Produk

**Fleetora** (brand tampil: **KMDI Logistics**, judul tab: **KMDI - Monitoring Center**) adalah SaaS monitoring armada logistik: liveview GPS, riwayat & journal trip, leadtime, eco driving, estimasi CO₂, planning operasional, dan Tenko. Bukan WMS/ERP.

- Workspace: `Logistik SaaS Project`
- Web: `apps/web` — React 19 + Vite 8 + TypeScript + Tailwind 4 + Leaflet/OSM + lucide-react + motion
- API: `apps/api` — NestJS 12 (ESM, Vitest) — **saat ini tidak dipakai runtime** (mode Vercel + Supabase langsung, lihat §4)
- Preview: `http://localhost:5173/` (web) · `http://127.0.0.1:4173/` (vite preview build)
- Build: `npm run build --prefix apps/web` · API test: `npm test --prefix apps/api` (13 test)

## 2. Yang Sudah Dikerjakan

### 2.1 Dashboard utama (`apps/web/src/main.tsx`, `components/dashboard/`)
- KPI ringkasan, command bar, workspace 3 kolom (heatmap leadtime, riwayat trip + checkpoint, peta OSM + kartu driver), tabel Aktivitas terbaru.
- **Section analitik baru** (`dashboard-analytics.tsx`) terpasang di antara workspace dan tabel aktivitas:
  - **Tren Leadtime Pengiriman** — area chart ontime % + batang delay + garis target 90%, tab 7/30 hari/Kuartal, hover crosshair + tooltip, 4 statistik turunan.
  - **Eco Breakdown** — donut 4 kategori + legend progress bar + skor rata-rata/total di footer.
  - **Eco Violations** — daftar pelanggaran terbaru, filter severity via Tabs, klik baris ke halaman Eco Driving.
  - KPI atas, heatmap, dan tabel aktivitas **masih data demo hardcoded** di `main.tsx`.
- Dev server web yang sudah jalan akan hot-reload; env Supabase hanya terbaca saat server start (restart `dev:web` setelah ganti env).

### 2.2 Halaman Eco Driving (`components/dashboard/eco-driving-page.tsx`)
Menu **Performa → Eco Driving**. Terhubung penuh ke Supabase:
- Filter bar: preset periode **7/14/30 hari, Bulan ini, Custom** (date picker shadcn), dropdown **Customer** & **Area** (opsi + jumlah event asli dari view), chip kategori aktif, tombol Reset.
- **5 score card**: Total Violations, Harsh Acceleration, Harsh Braking, Sharp Turn, Overspeed (nilai & % mengikuti periode dan cross-filter).
- **Bar chart Violations per Day** (stacked per kategori, hover tooltip).
- **Donut Violations Percentage** (klik segmen/legend = cross-filter).
- **Violation Distribution Map** — Leaflet, 250 titik GPS terbaru, warna per severity, popup detail, zoom mouse-wheel aktif saat kursor di atas peta.
- **Top 10 Pelanggar / Driver Paling Aman** (Tabs, mengikuti filter tanggal/customer/area/kategori).
- **Violation Logs** — pencarian (driver/plat/lokasi/jenis), filter severity + kategori, load-more pagination.
- **Cross-filter lintas chart**: klik kategori di donut/bar/score card → bar chart hanya menampilkan kategori itu (sumbu menyesuaikan), donut menjadi ring kategori terpilih, Total Violations berubah ke hitungan kategori itu, kartu kategori lain meredup, ranking/peta/logs ikut tersaring. Klik lagi / chip × / Reset untuk melepas.
- **Warna kategori**: overspeed **merah** `--eco-overspeed`, akselerasi **biru** `--eco-akselerasi`, pengereman/perlambatan **kuning** `--eco-pengereman`, tikungan **ungu** `--eco-tikungan` (definisi di kedua tema, `index.css` + `data.ts` `colorVar`).

### 2.3 Date picker shadcn (semua halaman)
- Komponen baru di `components/ui/`: `popover.tsx`, `calendar.tsx` (react-day-picker v10, locale Indonesia), `date-picker.tsx` (`DatePicker` tunggal + `DateRangePicker` rentang).
- Dipakai di: preset Custom Eco Driving (2× DatePicker) dan filter bar Planning Operasional (DateRangePicker).
- Styling kalender kustom di `index.css` (`.fleetora-cal-*`), ter-theme ke variabel Fleetora, mendukung selected/today/range-middle.

### 2.4 Halaman Planning Operasional (`components/dashboard/planning-page.tsx`)
Menu **Monitoring → Planning Operasional** (baru). Sumber data: tabel `trips` asli.
- Filter bar: DateRangePicker + **Armada** (nopol), **Driver** (uuid), **Tujuan** (`pdc_bongkar`), **Ritase** (`ritase_no`) — semua opsi dari data asli, berlaku ke semua chart/tabel.
- **5 KPI**: Total Ritase, Armada Beroperasi (unit unik), Driver Bertugas (unik), On-time Departure %, Rata-rata Keterlambatan. Definisi on-time: `actual_outpool` ≤ `plan_dccp` + 15 menit (awal dihitung on-time). Rata-rata late dibatasi deviasi ≤360 menit agar outlier lintas tengah malam tidak mendistorsi.
- **Ritase per Hari** (stacked on-time hijau vs late merah), **Donut Distribusi Tujuan** top-8 + bucket "Lainnya" (total donut = KPI total).
- **Jam Keberangkatan Aktual** (24 bar/jam, puncak tersorot), **Ritase ke-N** (horizontal bars).
- **Top Armada**, **Top Driver**, kartu **Armada Aktif per Hari + insight** (puncak jam, tujuan terbanyak, armada/driver teraktif, rata-rata ritase/hari).
- **Tabel Rencana Perjalanan**: tanggal, armada, driver, shift, ritase, tujuan, plan, aktual, deviasi (mnt), badge status ONTIME/LATE/MENUNGGU/BERANGKAT + load-more.
- **Chart full-fill + animasi** (`useMeasuredSize` ResizeObserver di `planning-page.tsx`): Ritase per Hari, Jam Keberangkatan, dan Armada Aktif digambar ulang mengikuti ukuran nyata container (`flex:1`, viewBox = px asli) — tidak lagi `preserveAspectRatio=none` + `height:auto` yang menyisakan ruang kosong vertikal. Animasi masuk stagger per batang (`motion.g`, pola Eco) dan line draw untuk Armada Aktif (pola leadtime-trend). Hover tooltip+crosshair di semua chart.
- **Cross-filter chart** (pola Eco Driving): klik batang hijau/merah Ritase → filter `p_status` ONTIME/LATE; klik batang Jam → `p_jam`; klik segmen/legend donut → filter tujuan; klik baris Ritase ke-N / Top Armada / Top Driver / kartu KPI On-time & Keterlambatan → filter terkait. Semua berlaku server-side ke KPI, chart lain, dan tabel, dengan chip aktif (`fleetora-actchip`) + Reset. RPC planning kini menerima `p_status text, p_jam int` (signature lama di-drop di SQL; file sudah dijalankan ke Supabase & diuji sebagai anon).
- **Fix date picker transparan**: Popover Radix ter-portal di luar `.fleetora-shell`, sehingga variabel tema (`--surface` dst.) tidak terjangkau → background transparan & teks hitam menimpa halaman. Variabel tema kini juga didefinisikan di `:root` (dark) dan `html:has(.fleetora-shell[data-theme="light"])` (light) di `index.css`. Berlaku juga untuk DatePicker tunggal di Eco Driving. Komponen shell (Card/Button/Badge/Progress/Separator/Tabs/Popover+Calendar) adalah shadcn; chart SVG & SelectMenu adalah custom Fleetora.

### 2.5 Animasi masuk semua halaman (15 Des sore)
- Komponen bersama `Reveal` di `components/ui/reveal.tsx`: fade + translateY 10px, stagger 60ms via prop `index` (cap 8), durasi 0,35s ease custom, mati untuk `prefers-reduced-motion`. Hanya transform+opacity (tanpa layout shift).
- Dipakai di: Dashboard (`main.tsx` — metrik, command bar, panel workspace, tabel aktivitas via `motion.article`/`Reveal`; `dashboard-analytics.tsx` per kartu), Eco Driving (kelima kartu), Planning (kartu per kartu — definisi lokal lama diganti import bersama), dan semua modul `screens.tsx` melalui `PageHeader`/`Panel`(prop `index`)/`DemoBanner` yang kini motion + blok khusus (filter Analytics, grid KPI TenkoDashboard, fade peta & sidebar geser Liveview).
- Baris tabel & item daftar Liveview sengaja tidak dianimasikan (re-render saat filter/tick akan berkedip). Loading tetap ditangani skeleton existing.

### 2.6 Perbaikan UX terakhir (sesi 15 Des)
- **Overscroll**: `overscroll-behavior: none` + `overflow-x: clip` di `html/body`, background root mengikuti tema via `:has()` (mode terang tidak lagi menampilkan bidang hitam saat bounce-scroll).
- **Skeleton loading**: hook tidak lagi mengisi state awal dengan data demo saat Supabase terkonfigurasi — semua kartu/chart Eco Driving + dashboard menampilkan skeleton berdenyut sampai fetch pertama selesai. Data demo hanya muncul sebagai fallback bila env belum diisi (disertai banner "Database belum terhubung…").
- Branding: logo `assets/images/Logo.png` (KMDI Logistics, transparan tanpa chip putih — teks hitam di tema gelap kontrasnya tipis), favicon tab = truk merah dari `assets/images/logo1.webp` (versi persegi 256px di `public/favicon-logo1.webp`), judul tab **KMDI - Monitoring Center**.
- Badge teks "Data Supabase / Estimasi smartphone / Data demo" dihapus dari halaman Eco Driving dan kartu dashboard.

## 3. Mode Data: Vercel + Supabase Langsung (keputusan 15 Des 2026)

Dipilih karena belum ada budget VPS: **tidak ada server yang harus jalan terus**. Frontend query Supabase langsung; anon key memang publishable, keamanan dijaga RLS.

- Frontend: `apps/web/src/lib/supabase.ts` — client dari `VITE_SUPABASE_URL` + `VITE_SUPABASE_ANON_KEY`. Null bila env kosong → semua hook fallback ke data demo + banner.
- Lokal: `apps/web/.env.local` (URL project sudah terisi, anon key diisi manual, ter-ignore git). Perubahan env butuh restart `dev:web`.
- Vercel: Root Directory `apps/web`, set kedua env di dashboard, redeploy. Template: `apps/web/.env.example`.
- **Jangan pernah** menaruh service_role key / DATABASE_URL di env frontend.

Objek database (`supabase/fleetora-views.sql`, idempoten — sudah dieksekusi ke project Supabase, bisa dijalankan ulang):
- View `fleetora_eco_parsed` — parsing `Tanggal` teks campuran (`06 Okt 2026` & `01-Apr-26`) → date, kategori (`pengereman|overspeed|akselerasi|tikomen`), severity dihitung di SQL. Severity: `Tingkat Urgensi='Penting'` atau overspeed ≥90 → KRITIS; overspeed ≥75 → PERINGATAN; overspeed <75 → RINGAN; lainnya PERINGATAN.
- View `fleetora_eco_customers`, `fleetora_eco_areas`, `fleetora_planning_armada`, `fleetora_planning_drivers`, `fleetora_planning_tujuan`, `fleetora_planning_ritase_options`.
- RPC: `fleetora_eco_trend`, `fleetora_leadtime_trend`, `fleetora_eco_top_drivers`, `fleetora_eco_map_points`, `fleetora_planning_kpi`, `fleetora_planning_trend`, `fleetora_planning_tujuan_breakdown`, `fleetora_planning_ritase_stats`, `fleetora_planning_hourly`, `fleetora_planning_top_armada`, `fleetora_planning_top_drivers`, `fleetora_planning_trips`.
- Semua function `SECURITY DEFINER` milik postgres; grant SELECT/EXECUTE hanya ke `anon, authenticated` untuk objek `fleetora_*`.
- **Keamanan**: tabel dasar tidak diubah RLS-nya. `eco_driving_violations` tetap hanya authenticated; `leadtimes/trips/armada/drivers` policy existing tidak disentuh. Anon hanya bisa membaca view/function di atas.
- Catatan performa: fungsi peta awalnya timeout (planner meng-inline CTE bounds per baris) — sudah diperbaiki menjadi plpgsql dengan bounds sebagai variabel (~1,3 dtk sebagai anon).

## 4. API NestJS (`apps/api`) — Dormant

Endpoint dashboard yang dibangun minggu ini tetap ada dan jalan bila `npm run dev:api` dijalankan (`DATABASE_URL` di `apps/api/.env`):
`GET /v1/dashboard/leadtime-trend`, `/eco-breakdown`, `/eco-violations`, `/eco-trend`, `/eco-top-drivers`, `/eco-map-points`, `/eco-filter-options` + lama `/v1/dashboard`, `/v1/checkpoint-status`.
Frontend **tidak lagi memanggilnya** di mode Supabase langsung. Kode dipertahankan bila nanti pindah ke deploy API terpisah (Railway/Render/VPS) atau butuh logika server-side (auth, audit, write).

## 5. Design System (ringkasan)

- Tema: matte charcoal night (`#111211/#191a18`, aksen coral `#f38d68`) & warm stone light (`#f6f5f2/#ffffff`, `#ea7652`), tersimpan di `localStorage`, class `fleetora-shell[data-theme]`.
- Tipografi: Jost headings/KPI, Archivo 9–11px untuk kontrol/tabel.
- Komponen shadcn/ui di `components/ui/`: `button`, `badge`, `card`, `tabs`, `progress`, `separator`, `popover`, `calendar`, `date-picker` (+ kustom `select-menu`, `alert-log`/toast). Semua ter-theme ke variabel `--surface/--border/--accent/--success/--warning/--danger/--info` dan `--eco-*`.
- Acuan detail: `MD/02-design/DESIGN.md` dan `FLEETORA_DESIGN_PRD_V2.md` (yang terakhir sudah **tidak** sesuai implementasi charcoal/coral — jangan dipakai sebagai acuan visual).
- Angka Indonesia (titik ribuan, koma desimal), waktu WIB, status selalu ada teks/ikon selain warna, `prefers-reduced-motion` dihormati.

## 6. File Penting

| File | Isi |
|---|---|
| `apps/web/src/main.tsx` | Shell, topbar (logo KMDI), dashboard lama (KPI/heatmap/tabel masih demo), nav Monitoring termasuk Planning Operasional |
| `apps/web/src/components/dashboard/hooks.ts` | Semua hook data Supabase + fallback demo (dashboard, eco, planning) |
| `apps/web/src/components/dashboard/data.ts` | Tipe + data demo fallback semua halaman |
| `apps/web/src/components/dashboard/eco-driving-page.tsx` | Halaman Eco Driving lengkap (filter bar, cross-filter, skeleton) |
| `apps/web/src/components/dashboard/planning-page.tsx` | Halaman Planning Operasional lengkap |
| `apps/web/src/components/dashboard/eco-map.tsx` | Peta distribusi Leaflet (zoom on hover) |
| `apps/web/src/components/ui/date-picker.tsx` | DatePicker + DateRangePicker shadcn |
| `apps/web/src/components/screens.tsx` | Routing layar modul; Leadtime & Emisi CO₂ masih `Analytics` demo generik |
| `apps/web/src/lib/supabase.ts` | Client Supabase dari env frontend |
| `supabase/fleetora-views.sql` | Sumber kebenaran objek DB dashboard/planning (idempoten) |
| `apps/api/src/dashboard/*`, `src/database/*` | Endpoint NestJS dormant (SQL sama dengan RPC) |
| `apps/web/public/logo-kline.png`, `favicon-logo1.webp` | Logo topbar & ikon tab dari `assets/images/` |
| `MD/PRD.md`, `MD/01-product/*`, `MD/04-data/schema.md` | PRD & domain rules awal (sebagian sudah dilampaui implementasi Supabase direct) |

## 7. Status Git & Verifikasi

- Branch `Experiment`, remote `origin` (github.com/kyy0x4/Fleetora-Logistic-SaaS).
- Terakhir push: `a29c46c` + commit animasi semua halaman (15 Des).
- Sudah ter-push semua pekerjaan 15 Des: overscroll fix + skeleton loading, shadcn date picker, SQL planning + halaman Planning Operasional, chart full-fill + cross-filter status/jam, fix date picker portal, animasi masuk semua halaman (`Reveal` bersama).
- Rencana lanjutan yang disepakati: fokus kembangkan SaaS ini dulu; trial ingestion GPS 2–5 armada via Supabase (aman di skala itu, anon + RLS existing) sebelum evaluasi perangkat/arsitektur produksi yang lebih besar.
- `.env*` lokal dan `.env.local` tidak pernah ter-commit (ter-ignore). `assets/.DS_Store` ter-ignore. Folder `.github/skills/skill-inspector/` untracked dari sebelum sesi ini — bukan bagian pekerjaan, biarkan kecuali ingin dibersihkan.
- Terverifikasi: build web hijau berkali-kali, API test 13/13, RPC/view diuji sebagai `SET ROLE anon` via psql, PostgREST live dengan anon key, screenshot browser (dashboard, Eco Driving, Planning) setelah tiap perubahan besar.

## 8. Sisa Pekerjaan / Arah Berikutnya

1. Deploy Vercel (root `apps/web`, env Supabase).
2. Halaman **Leadtime** & **Emisi CO₂** masih layar demo generik (`Analytics` di `screens.tsx`) — sambungkan ke Supabase dengan pola yang sama bila dikejar.
3. **KPI atas dashboard + heatmap + tabel aktivitas** masih hardcoded demo di `main.tsx` — bisa disambungkan ke `fleetora_leadtime_trend` + agregasi armada.
4. **Liveview / Riwayat / Journal** masih simulasi — tabel `trips`/`leadtimes` sudah siap untuk data asli.
5. **Auth belum ada** — halaman terbuka penuh; bila nanti login, anon policy harus diganti authenticated + RLS per tenant.
6. Logo KMDI teks hitam di tema gelap kontras tipis — pertimbangkan versi putih khusus dark mode dari desainer.
7. Pertanyaan terbuka lama di `MD/PRD.md` §15 (nama final, white-label, dark mode, tanda tangan Tenko, dst.) — sebagian sudah terjawab oleh keputusan di atas (brand KMDI, dark default), sisanya masih terbuka.

## 9. Resume Guidance

Sebelum mengubah UI, inspeksi sumber terkini: `apps/web/src/components/dashboard/eco-driving-page.tsx`, `planning-page.tsx`, `hooks.ts`, `apps/web/src/index.css`, dan `supabase/fleetora-views.sql`. Pertahankan tema charcoal/coral, `SelectMenu`, toast in-app, OSM, tipografi Jost/Archivo, dan pola skeleton-loading. Setelah edit web jalankan `npm run build --prefix apps/web`; setelah edit SQL jalankan ulang `supabase/fleetora-views.sql` via psql `DATABASE_URL` lalu uji sebagai anon. Jangan commit `.env*` berisi secret.
