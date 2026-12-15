# Fleetora / KMDI Monitoring Center — Progress & Handoff

Updated: 2026-12-15
Branch: `Experiment`
Last pushed commit: sesi landing referensi + uninstall skill anti-ai-slop (15 Des, lihat §7)
Status: semua pekerjaan sesi ini ter-commit & ter-push ke `origin/Experiment` pada commit yang memperbarui dokumen ini. Working tree bersih kecuali `.github/skills/skill-inspector/` untracked lama.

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
  - KPI atas, panel Leadtime (sekarang batang tertumpuk, §2.11 — dulu heatmap), panel Riwayat, dan tabel aktivitas kini data asli (§2.9); peta compact masih simulasi berlabel.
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

### 2.7 Halaman Leadtime (`components/dashboard/leadtime-page.tsx`) + Journal Trip (`journal-page.tsx`)
- **Leadtime** (per menggantikan `Analytics` demo; sumber tabel `leadtimes`, JSONB `checkpoints`/`status_info`): filter mode **Harian** (2 DatePicker Dari/Sampai) / **Bulanan** (`DateMonthPicker`) + Area + preset cepat (Hari ini, Kemarin, 3 hari lalu, 7 hari lalu, Bulan lalu — preset yang sama juga di Journal). Empat kartu proses **Outpool, In PDC, Delivery, Back to Pool** masing-masing dengan segmentasi **Advance (kuning) / On-time (hijau) / Delay (merah)** + hitungan, plan→aktual rata-rata, deviasi median/rata-rata. **Cross-filter dua arah**: klik kartu proses memfilter tren, Reason Delay, dan tabel (server-side); klik bar Reason Delay memfilter tabel berdasarkan reason.
- **Tren On-time vs Delay per Hari**: stacked bar Advance/On-time/Delay per hari aktif (hari 0 trip dibuang di RPC) semua proses atau satu proses fokus. **Fleet Planning**: satu progress bar total plan ritase vs yang sudah delivery (mengikuti filter area). **Reason Delay**: bar horizontal + label angka (klik untuk filter). Tabel detail plan→aktual per proses + reason + load-more.
- **Journal Trip** (sumber tabel `trips`): filter Dari/Sampai + preset + Shift + Area + Ritase. Alur: daftar **Armada/Driver** (klik → daftar ritase armada itu; tanpa pilihan = Semua Trip) → detail jurnal checkpoint (Plan DCCP → Outpool → In PDC → Out PDC/dwell → Plan/Aktual Unloading) + kartu ringkasan. Tiga kolom sejajar (stretch + daftar scroll maks 600px). Status: Selesai hijau, Menunggu/Loading kuning.
- **Foto driver**: `drivers.avatar_url` (fallback `coaching_photo_url`, lalu inisial) lewat komponen `DriverAvatar` (`components/ui/driver-avatar.tsx`) — dipakai di Eco Driving (Top Pelanggar/Aman) dan Journal (daftar armada, ritase, header detail).
- SQL baru (sudah dijalankan ke Supabase & diuji anon): view `fleetora_lt_parsed` (normalisasi varian kunci JSON per area; plan In PDC diturunkan dari `Selisih Waktu In PDC`), helper `fleetora_parse_time`/`fleetora_dev_minutes` (wrap tengah malam), RPC `fleetora_lt_processes` (advance terpisah), `fleetora_lt_reasons`, `fleetora_lt_trend` (hitung status per hari + `p_process`), `fleetora_lt_trips` (+`p_process`,`p_reason`), `fleetora_lt_fleet_planning`, `fleetora_journal_trips` (+`driver_id`, filter armada/driver, `driver_avatar`), `fleetora_journal_vehicles`; view opsi `fleetora_lt_areas`, `fleetora_journal_areas/shifts`. Deviasi dibatasi ±720 mnt; di tiap proses on-time = toleransi ±15 mnt, Advance = lebih awal dari −15 mnt (atau status `Advance`), Delay = lewat +15 mnt (atau status `Delay`).
- Chart halaman ini memakai **shadcn Chart** (`components/ui/chart.tsx`, Recharts) — halaman di-lazy-load sehingga Recharts tidak masuk bundle utama. Catatan data untuk revisi: Outpool aktual rutin jauh lebih awal dari Plan DCCP (median −272 mnt, statusnya tetap Advance/OnTime) dan Back to Pool on-time murni rendah — definisi plan perlu dikonfirmasi ke operasional.

### 2.8 React Router, lazy loading, login, shadcn Select (15 Des)
- **React Router**: semua modul punya URL sendiri (`/`, `/leadtime`, `/journal-trip`, `/eco-driving`, `/planning-operasional`, dst. — dipetakan dari `navGroups` di `main.tsx`); tombol Back/Forward & deep-link berfungsi; halaman berat di-lazy per route (Eco, Planning, Journal, Leadtime, peta). `apps/web/vercel.json` menambah rewrite SPA agar refresh di URL dalam tetap jalan di Vercel. Bundle utama 953KB → 805KB.
- **Login**: `components/login-page.tsx` (shadcn Card/Input/Button) — gerbang tampil bila Supabase terkonfigurasi & belum ada sesi; `supabase.auth.signInWithPassword` memakai akun Auth yang sudah ada (11 user; role owner/senior/staff di `app_user_roles`, profil di `user_profiles`). Topbar menampilkan nama/foto profil dari `user_profiles` + tombol keluar. Ada bypass **mode demo** (localStorage) untuk review tanpa akun. Login kredensial benar belum teruji dari sisi agen (password tidak diketahui) — gerbang, error password salah, dan bypass sudah terverifikasi.
- **shadcn Select**: komponen baru `components/ui/select.tsx` (Radix) + `ui/input.tsx`; `SelectMenu` ditulis ulang di atasnya dengan API lama dipertahankan (semua call-site tidak berubah). Portal Select aman karena variabel tema kini di `:root` (lihat §2.4).
- **Penguncian view**: default Supabase memberi ALL privilege ke anon/authenticated pada view baru — semua view `fleetora_*` kini **SELECT-only** (REVOKE ALL + GRANT SELECT di akhir `fleetora-views.sql`, sudah diterapkan live). `fleetora_*` **bukan tabel** — tidak ada tabel baru yang dibuat (tetap 19 tabel asli); view/function membaca tabel lama secara live. Catatan: `fleetora_eco_parsed` masih SELECT untuk anon (mode tanpa login saat ini) — tahap auth produksi: cabut grant anon, view jadi `security_invoker`, grant authenticated saja.

### 2.9 Dashboard utama data asli (15 Des malam)
- **RPC baru** di `supabase/fleetora-views.sql` (sudah dijalankan ke Supabase & diuji sebagai anon via psql + PostgREST HTTP 200): `fleetora_dashboard_summary(p_date)` — tanggal referensi = maks `trips.tanggal`, total armada (`armada.nopol` terisi), armada beroperasi & driver bertugas pada tanggal itu, trip selesai/aktif/menunggu, keterlambatan berangkat (deviasi outpool >15 mnt via `fleetora_dev_minutes`), hitungan tenko dari `tenko_checks`; `fleetora_dashboard_trips(p_limit)` — trip terbaru terurut event aktual terakhir (bentuk sama seperti `fleetora_journal_trips`, status dibuat di SQL); `fleetora_dashboard_tenko(p_limit)` — `tenko_checks` terbaru (tabel tenko operasional terpisah dari `tenko` kesehatan, yang tidak dipakai).
- **Hook baru** di `hooks.ts`: `useDashboardSummary`, `useDashboardTrips`, `useDashboardEcoActivities` (view `fleetora_eco_parsed`, `d` tidak null, urut `d/waktu` desc), `useDashboardTenko`; tipe + demo di `data.ts` (`DashboardSummary`, `DashboardTenkoRow`, `dashboardTripsDemo`, `dashboardSummaryDemo`, `dashboardTenkoDemo`). Pola loading sama: skeleton/`…` saat fetch pertama bila Supabase terkonfigurasi, demo hanya fallback tanpa env/error.
- **Wiring `main.tsx`**: metrik atas = Total Armada (sub: armada beroperasi · tanggal referensi), Trip Aktif (sub: selesai/menunggu, atau jumlah terlambat berangkat berwarna negatif), Leadtime Ontime dari tren panel + **delta vs periode sebelumnya** (fetch tren kedua dengan rentang digeser); command bar menampilkan tanggal operasional asli (format id-ID panjang) dan tombol status keterlambatan → Planning Operasional; panel **Riwayat perjalanan** dari trip terbaru terpilih (klik baris tabel Trip mengganti) dengan checkpoint Plan DCCP → Outpool → In PDC → Out PDC (+dwell) → Unloading (target/aktual), rute `pdc_muat — pdc_bongkar`; kartu driver memakai `DriverAvatar` (foto `drivers.avatar_url`) + area/shift/ritase; tabel **Aktivitas terbaru** tiga tab kini asli — Trip dari `trips`, Eco Driving dari pelanggaran terbaru, Tenko dari `tenko_checks` (status READY/PENDING/RESTRICTED/BLOCKED; `StatusBadge` diperbarui mewarnai KRITIS/BLOCKED/RESTRICTED bahaya, READY sukses, PENDING peringatan). Export CSV tanpa sufiks `-demo` saat data live.
- **Fix guard**: `formatViolationTime` di `hooks.ts` kini aman untuk `d` null (baris eco yang tanggalnya gagal ter-parse sempat membuat mapper gagal) dan hook aktivitas eco menyaring `d IS NOT NULL`.
- **Masih simulasi di dashboard**: peta compact (`fallbackArmada`, label "Simulasi") — tidak ada posisi GPS trip; klik marker hanya memilih trip bila nopol-nya ada di 30 trip terbaru. Snapshot live saat verifikasi (15 Des 2026): 502 armada, 25 beroperasi, 78 trip (13 selesai/31 aktif/36 menunggu, 0 terlambat berangkat), tenko 57 READY + 1 restricted.

### 2.10 Redesign login (skill anti-ai-slop, 15 Des malam) — ⚠️ arah visualnya dibatalkan di §2.12
- Skill **anti-ai-slop** dari github.com/Krirox/anti-ai-slop-skills terpasang di `.github/skills/anti-ai-slop-skills/SKILL.md` (vendored tanpa `.git`) dan dipakai untuk audit + redesign ini. Skor login lama **±16/30 (slop)** — kartu terpusat di void, ikon Lucide di input, copy generik — menjadi **±6/30** setelah redesign. Pakai skill ini untuk pekerjaan frontend berikutnya (skor, pelanggaran sadar, dan arah di `SKILL.md`-nya).
- Arah: **Swiss/functional poster operasional**. Layout split asimetris full-height: panel kiri poster gelap datar (logo di chip terang, headline Jost dengan angka live, strip statistik `fleetora_dashboard_summary`), form rata kiri di kanan dengan label mikro monospace, kontrol sudut tajam, tanpa ikon di input. Kelas baru `.fleetora-login-*` di `index.css`; panel poster selalu gelap di kedua tema, mobile ≤900px menjadi strip atas + form.
- Copy spesifik (tanpa buzzword): angka live "Pantau 502 armada…", "Ritase hari operasional 78", peran owner·senior·staff·viewer, "Akun dibuat admin, bukan pendaftaran mandiri". State lengkap: validasi per-field (format email, wajib isi) dengan `aria-invalid`/`aria-describedby` + fokus ke field pertama, toggle Tampilkan/Sembunyikan sandi, peringatan Caps Lock, error auth dipetakan (kredensial salah / rate limit / tidak terhubung), tombol demo diturunkan bobotnya jadi sekunder dengan penjelasan jujur. Logika auth & bypass demo tidak berubah.
- Terverifikasi screenshot Chrome headless: desktop gelap, mobile 500px (window <500 di headless terpotong bukan bug layout), tema terang, submit kosong (error per-field), dan kredensial salah (kotak "Gagal masuk."). Login kredensial benar tetap belum teruji (password user tidak diketahui agen).

### 2.11 Logout, logo bertema, halaman Profil, chart Leadtime dashboard, fade bar (15 Des malam)
- **Logout**: tombol keluar topbar kini tampil juga di mode demo (sebelumnya hanya bila ada sesi asli, sehingga pengguna demo terkunci dan tidak bisa kembali ke login). Label dinamis "Keluar" / "Keluar dari mode demo"; `handleLogout` yang sama (hapus bypass + `signOut`) kini juga diteruskan ke halaman Profil sebagai `onLogout`.
- **Logo/login bertema** (§2.12 membatalkan varian logo & poster bertema — logo kini asli apa adanya): chip putih di poster login dihapus. Poster kini mengikuti tema (`var(--frame-bg)` dst., bukan warna hardcoded). Tersedia varian `public/logo-kline-light.png` (letterform putih → tinta, merah dipertahankan, digenerate dari logo asli 216×54) dan swap CSS `.fleetora-logo-on-dark/.fleetora-logo-on-light` berdasar `.fleetora-shell[data-theme="light"]` — dipakai di poster login dan logo topbar. Logo asli ternyata merah+putih transparan (tanpa hitam), jadi varian gelap memang yang asli.
- **Halaman Profil** (`/profil`, menu Pengaturan grup pertama; tombol profil topbar kini ke sini): data dari sesi asli — `user_profiles` (RLS self-update terkonfirmasi), peran dari `app_user_roles` (kunci email), `auth.getUser()` untuk email/terakhir login. Fitur: header identitas (avatar, nama, badge peran), form Data diri (nama, panggilan, jabatan, departemen, area, telepon, bio; upsert `onConflict=user_id`), unggah foto ke bucket `user-avatars` publik dengan path `{uid}/avatar_{ts}.{ext}` mengikuti konvensi objek existing (validasi tipe & ≤2 MB; policy insert pemilik folder terkonfirmasi), ganti kata sandi (`auth.updateUser`, validasi cocok & ≥6), kartu Sesi dan peran + "Keluar dari sesi ini" / "Keluar dari semua perangkat" (`signOut scope global`). Tanpa sesi (mode demo) tampil penjelasan + tombol keluar demo. Chunk lazy `profile-page` (±13KB). **Belum teruji dengan sesi asli** — agen tidak tahu kata sandi user mana pun; cabang demo terverifikasi screenshot, cabang asli hanya build + skema/policy terkonfirmasi. Foto/nama baru di topbar mengikuti setelah reload (profil topbar di-fetch saat sesi berubah saja).
- **Chart Leadtime dashboard**: heatmap hari×minggu diganti **batang tertumpuk per hari** (hijau ontime+advance di bawah, merah delay di atas; Kuartal diagregasi per minggu) dengan legend total evaluasi proses, label tanggal ujung, tooltip `title` per batang, dan tab rentang yang sama. Kelas CSS `.fleetora-lt-*`.
- **Animasi fade bar diseragamkan** mengikuti pola Eco Driving (`motion` opacity stagger masuk + batang lain meredup 0.35–0.4 saat satu di-hover): panel Leadtime dashboard baru, batang delay Tren Leadtime Pengiriman (`leadtime-trend.tsx`, sebelumnya `<rect>` polos), chart tren halaman Leadtime (Recharts `Cell fillOpacity` per indeks hover; chart Reason Delay sebelumnya sudah fade), dan bar demo `screens.tsx` (Analytics/CO₂). Planning (Ritase per Hari, Jam Keberangkatan) dan Reason Delay ternyata sudah berpola sama sejak sebelumnya.

### 2.12 Koreksi: login kembali kartu terpusat, logo asli, logout dropdown profil (15 Des malam)
- Keputusan user: **skill anti-ai-slop tidak dipakai lagi** (file tetap terpasang di `.github/skills/anti-ai-slop-skills/` sebagai referensi, jangan diterapkan ke UI). Login dikembalikan ke desain kartu terpusat pra-skill (basis `login-page.tsx` commit `d099d48`: kartu tengah, logo asli di header kartu, ikon di input, tombol Masuk/Masuk demo lama) — yang dipertahankan dari versi skill hanya fungsionalnya: validasi per-field, toggle Tampilkan sandi, peringatan Caps Lock, pemetaan error auth. CSS poster `.fleetora-login-*` dihapus kecuali catatan field/judul/label bersama halaman Profil.
- **Logo tidak divariasikan**: file `logo-kline-light.png` dan CSS swap `.fleetora-logo-on-*` dihapus; logo asli `logo-kline.png` dipakai apa adanya di login & topbar semua tema (sesuai permintaan user; letterform putih pada tema terang memang kontras rendah — keterbatasan aset asli, bukan untuk "diperbaiki" dengan remap).
- **Logout hanya di dropdown profil topbar**: tombol keluar standalone dihapus; tombol profil kini membuka menu (Profil saya / Keluar / Keluar dari mode demo) dengan treatment luar-klik & Escape seperti popover alert. Tombol logout di halaman Profil juga dihapus (diganti catatan). Di mobile ≤820px tombol profil kini tampil avatar-only (sebelumnya `display:none`) supaya dropdown tetap terjangkau. Prop `onLogout` di `screens.tsx`/Profil dihapus; `handleLogout` di `main.tsx` tetap dipakai dropdown.
- **Panel Leadtime dashboard**: teks dirapikan menjauh dari tepi (padding chart, legend 11px dengan jarak, label sumbu 10px tidak lagi nempel pojok). Segmen batang kini `motion.div` dengan animasi tinggi (grow 0→% stagger) di samping fade hover — pola Planning/Eco yang dimaksud user adalah fade masuk stagger + redup saat hover (`motion.g opacity` di `planning-page.tsx`/`eco-driving-page.tsx`); pola itu sudah ada di Tren Leadtime (`leadtime-trend.tsx`), panel ini, dan bar Analytics. Halaman Profil tidak berubah selain tombol keluar di atas. **Susulan sesi yang sama**: chart Recharts halaman Leadtime (Tren per Hari + Reason Delay) kini memakai custom `shape` — `motion.g` membungkus `Rectangle` Recharts dengan fade-in stagger per `index` (0,015 dtk/batang, cap 24) dan redup hover 0,35, persis pola Eco/Planning; animasi internal Bar dimatikan (`isAnimationActive={false}`) karena di Recharts v3 itulah yang menginterpolasi geometri lewat rAF (sempat membuat batang tak ter-render di headless). Event hover/klik tetap lewat wrapper Bar Recharts. Terverifikasi screenshot akhir (batang tampil penuh) dan capture 500ms (batang masih setengah fade).

### 2.13 Landing page pra-login (15 Des malam)
- Pengguna tanpa sesi kini melihat **landing page** dulu (bukan langsung form login): gerbang `needsLogin` di `main.tsx` menampilkan `LandingPage` (`components/landing-page.tsx`), tombol **Masuk** kanan atas (dan CTA hero) membuka form login, form login punya tombol "Kembali ke beranda"; state direset setiap sesi berubah sehingga setelah logout landing yang tampil lagi. Mode demo tetap bisa dari landing maupun form login.
- Desain akhir (§2.14, menggantikan versi SVG di bawah): **persis komposisi referensi** dengan foto `Example/bg.png` user (car-carrier di hutan/jalan yang sama gayanya) sebagai hero full-screen — versi web terkompresi `public/landing-bg.jpg` (1513px, JPEG 235KB; file asli di `Example/` tidak ter-commit). Nav: logo kiri, pill menu tengah kaca gelap, tombol **Masuk putih** kanan atas ala referensi; headline putih kiri atas; paragraf + tombol (coral "Masuk ke dashboard", outline "Lihat mode demo") kiri bawah; dua kartu statistik kaca gelap kanan bawah dengan titik sudut (angka tetap live). Logo asli dipakai apa adanya. Di bawah hero: kartu fitur membulat berikon + footer, latar charcoal proyek. Riwayat versi sebelumnya: hero gelap dengan ilustrasi SVG car-carrier buatan sendiri (diganti foto bg.png atas permintaan user).
- Statistik landing **live** dari `useDashboardSummary` (ritase hari operasional + tanggal referensi, armada terdaftar; fallback `—` saat loading/gagal, bukan angka palsu). Terverifikasi screenshot headless: desktop, alur klik Masuk → form login, kembali → landing, dan mobile 500px.

### 2.14 Skill anti-ai-slop di-uninstall; landing mengikuti referensi (15 Des malam)
- Folder `.github/skills/anti-ai-slop-skills/` **dihapus dari repo** atas permintaan user (skill `impeccable` yang sudah ada sebelumnya tidak disentuh). Catatan §2.10/§2.12 tentang skill kini historis.
- Landing dirombak mengikuti `Example/Landing Page.png` + foto user `Example/bg.png` (detail komposisi di §2.13 yang diperbarui): hero foto full-screen, pill nav kaca gelap, tombol Masuk putih, headline atas-kiri, paragraf+tombol bawah-kiri, kartu statistik kaca bawah-kanan; ilustrasi SVG dihapus. Terverifikasi screenshot headless desktop & mobile 500px (crop foto di mobile tetap menampilkan kabin truk).

## 3. Mode Data: Vercel + Supabase Langsung (keputusan 15 Des 2026)

Dipilih karena belum ada budget VPS: **tidak ada server yang harus jalan terus**. Frontend query Supabase langsung; anon key memang publishable, keamanan dijaga RLS.

- Frontend: `apps/web/src/lib/supabase.ts` — client dari `VITE_SUPABASE_URL` + `VITE_SUPABASE_ANON_KEY`. Null bila env kosong → semua hook fallback ke data demo + banner.
- Lokal: `apps/web/.env.local` (URL project sudah terisi, anon key diisi manual, ter-ignore git). Perubahan env butuh restart `dev:web`.
- Vercel: Root Directory `apps/web`, set kedua env di dashboard, redeploy. Template: `apps/web/.env.example`.
- **Jangan pernah** menaruh service_role key / DATABASE_URL di env frontend.

Objek database (`supabase/fleetora-views.sql`, idempoten — sudah dieksekusi ke project Supabase, bisa dijalankan ulang):
- View `fleetora_eco_parsed` — parsing `Tanggal` teks campuran (`06 Okt 2026` & `01-Apr-26`) → date, kategori (`pengereman|overspeed|akselerasi|tikomen`), severity dihitung di SQL. Severity: `Tingkat Urgensi='Penting'` atau overspeed ≥90 → KRITIS; overspeed ≥75 → PERINGATAN; overspeed <75 → RINGAN; lainnya PERINGATAN.
- View `fleetora_eco_customers`, `fleetora_eco_areas`, `fleetora_planning_armada`, `fleetora_planning_drivers`, `fleetora_planning_tujuan`, `fleetora_planning_ritase_options`.
- RPC: `fleetora_eco_trend`, `fleetora_leadtime_trend`, `fleetora_eco_top_drivers`, `fleetora_eco_map_points`, `fleetora_planning_kpi`, `fleetora_planning_trend`, `fleetora_planning_tujuan_breakdown`, `fleetora_planning_ritase_stats`, `fleetora_planning_hourly`, `fleetora_planning_top_armada`, `fleetora_planning_top_drivers`, `fleetora_planning_trips`, `fleetora_dashboard_summary`, `fleetora_dashboard_trips`, `fleetora_dashboard_tenko` (daftar RPC leadtime/journal ada di §2.7).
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
| `apps/web/src/main.tsx` | Shell + React Router (URL per modul), topbar (logo KMDI bertema, tombol keluar sesi/demo, profil user login), dashboard (metrik atas, panel Leadtime batang tertumpuk & Riwayat serta tabel Aktivitas data asli per §2.9/§2.11; peta compact masih simulasi) |
| `apps/web/src/components/dashboard/profile-page.tsx` | Halaman Profil `/profil`: data diri, foto `user-avatars`, ganti sandi, sesi/peran (§2.11; keluar hanya via dropdown profil topbar per §2.12; cabang sesi asli belum teruji login) |
| `apps/web/src/components/login-page.tsx` | Halaman login Supabase Auth + bypass mode demo (kartu terpusat pra-skill per §2.12, validasi & toggle sandi dipertahankan) |
| `apps/web/src/components/landing-page.tsx` | Landing pra-login §2.13/§2.14: hero foto `landing-bg.jpg` meniru referensi, statistik live, tombol Masuk |
| `apps/web/public/landing-bg.jpg` | Foto car-carrier hero landing (kompresi dari `Example/bg.png` user; asli tidak ter-commit) |
| `apps/web/src/components/ui/reveal.tsx` | Animasi masuk kartu per halaman (stagger `index`) |
| `apps/web/src/components/ui/chart.tsx` | shadcn Chart (Recharts) — dipakai halaman Leadtime |
| `apps/web/src/components/ui/select.tsx` + `input.tsx` | shadcn Select/Input (Radix) |
| `apps/web/src/components/ui/driver-avatar.tsx` | Foto driver (`drivers.avatar_url`) + fallback inisial |
| `apps/web/src/components/dashboard/leadtime-page.tsx` | Halaman Leadtime lengkap (proses, fleet planning, tren status, reason, tabel) |
| `apps/web/src/components/dashboard/journal-page.tsx` | Halaman Journal Trip dari tabel trips (armada/driver → ritase → jurnal) |
| `apps/web/src/components/dashboard/hooks.ts` | Semua hook data Supabase + fallback demo (dashboard, eco, planning, leadtime, journal) |
| `apps/web/src/components/dashboard/data.ts` | Tipe + data demo fallback semua halaman |
| `apps/web/src/components/dashboard/eco-driving-page.tsx` | Halaman Eco Driving lengkap (filter bar, cross-filter, skeleton) |
| `apps/web/src/components/dashboard/planning-page.tsx` | Halaman Planning Operasional lengkap |
| `apps/web/src/components/dashboard/eco-map.tsx` | Peta distribusi Leaflet (zoom on hover) |
| `apps/web/src/components/ui/date-picker.tsx` | DatePicker + DateRangePicker shadcn |
| `apps/web/src/components/screens.tsx` | Komponen layar modul (Liveview simulasi, Tenko, TabelView, Settings, Analytics untuk Emisi CO₂); Leadtime/Journal/Eco/Planning di-lazy dari dashboard/ |
| `apps/web/src/lib/supabase.ts` | Client Supabase dari env frontend |
| `supabase/fleetora-views.sql` | Sumber kebenaran semua objek DB fleetora_* (view + RPC eco/planning/leadtime/journal; idempoten, sudah dijalankan ke Supabase) |
| `apps/api/src/dashboard/*`, `src/database/*` | Endpoint NestJS dormant (SQL sama dengan RPC) |
| `apps/web/public/logo-kline.png`, `favicon-logo1.webp` | Logo topbar & ikon tab dari `assets/images/` |
| `MD/PRD.md`, `MD/01-product/*`, `MD/04-data/schema.md` | PRD & domain rules awal (sebagian sudah dilampaui implementasi Supabase direct) |

## 7. Status Git & Verifikasi

- Branch `Experiment`, remote `origin` (github.com/kyy0x4/Fleetora-Logistic-SaaS).
- Terakhir push: commit sesi landing referensi + uninstall skill ini (15 Des); sebelumnya `d8da28d` (landing page), `6638301` (fade stagger Leadtime), `5fb1c12` (koreksi §2.12), `534e8b8` (logout/logo/profil/chart), `e3edf47` (redesign login), `b6c32ab` (Dashboard data asli), `d099d48` (Leadtime/Journal/Router/Login), `87f96aa` (animasi semua halaman) dan `a29c46c` (Planning full-fill + cross-filter).
- Sudah ter-push semua pekerjaan 15 Des: overscroll fix + skeleton, shadcn date picker, Planning Operasional, chart full-fill + cross-filter, fix date picker portal, animasi semua halaman (`Reveal`), halaman Leadtime & Journal Trip (data asli + revisi: advance/on-time/delay, cross-filter dua arah, fleet planning progress, tren status, preset tanggal, foto driver), React Router + lazy routes, login Supabase Auth, shadcn Select, dashboard panel Leadtime data asli, penguncian privilege view fleetora_* (SELECT-only), dashboard utama data asli (metrik atas + delta leadtime, command bar tanggal/keterlambatan, panel Riwayat checkpoint asli, kartu driver berfoto, tabel Aktivitas Trip/Eco/Tenko + RPC `fleetora_dashboard_*`), redesign login anti-ai-slop (skill terpasang di `.github/skills/anti-ai-slop-skills/`, poster data live + state form lengkap), perbaikan logout mode demo, logo dan poster login bertema, halaman Profil, chart Leadtime dashboard batang tertumpuk + fade bar seragam (§2.11) — lalu koreksi §2.12: skill anti-ai-slop tidak dipakai lagi, login kembali kartu terpusat, logo asli tanpa varian, logout hanya di dropdown profil, teks panel Leadtime dirapikan, segmen bar beranimasi tumbuh.
- Rencana lanjutan yang disepakati: fokus kembangkan SaaS ini dulu; trial ingestion GPS 2–5 armada via Supabase (aman di skala itu, anon + RLS existing) sebelum evaluasi perangkat/arsitektur produksi yang lebih besar.
- `.env*` lokal dan `.env.local` tidak pernah ter-commit (ter-ignore). `assets/.DS_Store` ter-ignore. Folder `.github/skills/skill-inspector/` untracked dari sebelum sesi ini — bukan bagian pekerjaan, biarkan kecuali ingin dibersihkan.
- Terverifikasi: build web hijau berkali-kali, RPC/view baru diuji sebagai `SET ROLE anon` via psql (termasuk cross-filter proses/reason), screenshot browser tiap halaman (dashboard, Eco, Planning, Leadtime, Journal, login) setelah tiap perubahan besar, deep-link & Back/Forward React Router teruji, gate login + error password salah + bypass demo teruji dengan profil Chrome bersih (login kredensial benar belum teruji — password user tidak diketahui agen). Sesi dashboard: RPC `fleetora_dashboard_*` diuji anon via psql **dan** PostgREST (HTTP 200), build hijau, screenshot Chrome headless dengan bypass demo menampilkan metrik atas, panel Riwayat, kartu driver, dan tabel Aktivitas tab Trip dengan data live (tab Eco/Tenko terverifikasi via API, belum diklik di browser). Sesi login: build hijau + screenshot headless desktop/mobile/tema terang serta state validasi kosong & error kredensial salah (diisi otomatis lewat iframe uji, kredensial benar tetap belum teruji). Sesi §2.11: build hijau, screenshot headless login gelap/terang tanpa chip (varian logo terang terbaca), dashboard dengan chart baru + tombol keluar demo, alur klik keluar-demo kembali ke login, halaman Profil cabang demo; RPC `fleetora_lt_trend`/`fleetora_dashboard_*` diuji ulang via PostgREST (200) setelah satu screenshot sempat menangkap fallback demo karena timing fetch. Cabang Profil sesi asli belum teruji login (butuh kredensial user). Sesi §2.12: build hijau, screenshot headless login kartu terpusat (logo asli), dashboard dropdown profil terbuka, alur keluar-via-dropdown kembali ke login, Profil demo tanpa tombol keluar; RPC dashboard diuji ulang via PostgREST (200). Susulan fade Leadtime: build hijau, screenshot halaman Leadtime utuh (kedua chart tampil) + capture 500ms menunjukkan fade stagger sedang berjalan; temuan jebakan Recharts v3 (`isAnimationActive` menginterpolasi geometri via rAF — wajib dimatikan bila shape custom memakai `motion.g`) tercatat di §2.12. Sesi landing: build hijau, screenshot headless desktop (statistik live 78/502), alur Masuk→login→Kembali, dan mobile 500px. Sesi §2.14: skill anti-ai-slop dihapus dari repo, landing meniru referensi dengan `bg.png` user (versi web `landing-bg.jpg`), screenshot desktop & mobile terverifikasi.

## 8. Sisa Pekerjaan / Arah Berikutnya

1. Deploy Vercel (root `apps/web`, env Supabase) — `vercel.json` rewrite SPA sudah disiapkan untuk React Router.
2. **Emisi CO₂** masih layar demo generik (`Analytics` di `screens.tsx`) — sambungkan ke Supabase bila dikejar.
3. **Liveview / Riwayat Perjalanan** masih simulasi — tabel `trips`/`leadtimes` sudah siap untuk data asli. Rencana trial ingestion GPS 2–5 armada via Supabase disepakati sebagai langkah evaluasi perangkat berikutnya.
4. **Tahap auth produksi**: login sudah ada, tetapi akses data masih anon — cabut grant anon pada view/RPC `fleetora_*`, jadikan view `security_invoker`, grant authenticated saja (+ RLS per tenant bila multi-tenant).
5. Definisi operasional perlu dikonfirmasi: makna Plan DCCP (aktual outpool rutin jauh lebih awal), status Back to Pool yang banyak kosong, definisi Advance di tiap proses.
6. Logo KMDI dipakai apa adanya (asli, semua tema) per §2.12 — versi resmi dari desainer hanya bila perusahaan menyediakan.
7. Pertanyaan terbuka lama di `MD/PRD.md` §15 (nama final, white-label, dark mode, tanda tangan Tenko, dst.) — sebagian sudah terjawab oleh keputusan di atas (brand KMDI, dark default), sisanya masih terbuka.
8. Uji halaman Profil dengan sesi asli sekali (simpan data diri, unggah foto, ganti kata sandi) — cabang demo sudah terverifikasi, cabang sesi asli baru terkonfirmasi skema/policy-nya (§2.11).

## 9. Resume Guidance

Sebelum mengubah UI, inspeksi sumber terkini: `apps/web/src/components/dashboard/eco-driving-page.tsx`, `planning-page.tsx`, `hooks.ts`, `apps/web/src/index.css`, dan `supabase/fleetora-views.sql`. Pertahankan tema charcoal/coral, shadcn/ui (`SelectMenu` kini di atas shadcn Select), toast in-app, OSM, tipografi Jost/Archivo, pola skeleton-loading, animasi `Reveal`, dan navigasi React Router (tambah halaman = tambah entry `navGroups` di `main.tsx`, slug dibuat otomatis). Setelah edit web jalankan `npm run build --prefix apps/web`; setelah edit SQL jalankan ulang `supabase/fleetora-views.sql` via psql `DATABASE_URL` lalu uji sebagai anon. Jangan commit `.env*` berisi secret.
