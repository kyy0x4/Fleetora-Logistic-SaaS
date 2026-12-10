# Desain UI/UX: Fleet Monitoring SaaS (Fleetora)

Dokumen ini adalah acuan desain sistem antarmuka **Fleetora** yang diselaraskan dengan implementasi web saat ini (`apps/web`).

---

## 1. Ringkasan

- **Produk**: SaaS monitoring armada logistik (Liveview GPS OpenStreetMap, riwayat perjalanan & Journal Trip, Leadtime, Eco Driving, Emisi CO₂, dan checksheet Tenko).
- **Pengguna utama**: dispatcher, admin operasional, petugas Tenko, dan manajemen klien.
- **Pengguna sekunder**: driver (lewat app Android, fungsi fokus mulai/selesai trip dan pengiriman GPS).
- **Konteks pemakaian**: layar monitor operasional di ruang kontrol (mode malam default dan mode terang opsional tersimpan di `localStorage`), serta tablet/HP untuk petugas Tenko.
- **Arah visual**: *calm matte operational dashboard*. Tampilan full-bleed yang tenang, bersih, dan padat informasi dengan permukaan matte charcoal gelap (atau warm stone di mode terang), aksen coral hangat terfokus, serta bebas efek kaca/gradien yang mengganggu keterbacaan.

## 2. Prinsip Desain

1. **Data dulu, dekorasi kemudian.** Angka KPI, heatmap, timeline checkpoint, peta OpenStreetMap, dan tabel aktivitas menjadi fokus utama.
2. **Status harus bisa dibaca dalam sekejap.** Status `BERANGKAT`, `DI TUJUAN`, `SELESAI`, `DITAHAN`, `TERLAMBAT`, `NORMAL`, `PERHATIAN`, dan `ABNORMAL` memakai badge kapsul bertitik indikator dan teks eksplisit.
3. **Konsisten antar modul.** Seluruh kontrol, filter bar, dropdown kustom (`SelectMenu`), tombol, dan notifikasi alert log memakai token warna, radius, dan ukuran font `Archivo` yang seragam.
4. **Warna punya makna, bukan hiasan.** Coral (`#f38d68` / `#ea7652`) dipakai hanya untuk CTA utama, indikator aktif (`•`), dan puncak skala heatmap; warna semantik dipakai konsisten untuk status operasional.
5. **Jujur soal akurasi.** Data simulasi/demo, estimasi Eco Driving dari smartphone, dan estimasi Emisi CO₂ diberi label jelas.
6. **Kompatibel desktop & mobile.** Layout full-bleed responsif dari monitor lebar hingga viewport 390 px tanpa horizontal overflow, dengan dukungan `prefers-reduced-motion`.

## 3. Sistem Warna

### Warna dasar (Matte Charcoal Night & Warm Stone Light)
| Token | Night mode (default) | Light mode | Penggunaan |
|---|---|---|---|
| `--frame-bg` | `#111211` | `#f6f5f2` | Latar belakang utama viewport |
| `--surface` | `#191a18` | `#ffffff` | Kartu, panel, nav pill, popover, tabel |
| `--surface-raised` | `#222320` | `#eeece7` | Chip ikon, header tabel, tab aktif, tombol sekunder |
| `--surface-hover` | `#292b27` | `#e5e3dc` | Hover baris tabel, item menu, kontrol |
| `--border` | `rgba(255, 255, 255, 0.08)` | `rgba(25, 26, 24, 0.10)` | Garis pemisah tipis |
| `--text-primary` | `#f4f4f1` | `#191a18` | Teks utama, angka KPI, judul |
| `--text-muted` | `#a6a7a1` | `#5e605a` | Subjudul, navigasi pasif, isi tabel |
| `--text-soft` | `#7b7d77` | `#7c7e77` | Label metadata, timestamp, placeholder |

### Warna brand & aksen
- **Primary accent (`--accent`)**: `#f38d68` (night) / `#ea7652` (light), teks kontras `--accent-ink`: `#1b120e` / `#1b110d`.
- **Hover (`--accent-hover`)**: `#f79e7d` (night) / `#d8623e` (light).
- Dipakai terfokus untuk tombol aksi utama (`Buka Liveview`, `Simpan hasil Tenko`, tombol tambah), titik indikator aktif (`•`), dan puncak skala heatmap.

### Skala Heatmap Leadtime
- **Night mode**: `#282320` (`level-0`) → `#473229` (`level-1`) → `#764636` (`level-2`) → `#b3664c` (`level-3`) → `#f38d68` (`level-4`).
- **Light mode**: `#efe6e1` (`level-0`) → `#e4c6ba` (`level-1`) → `#d9a08a` (`level-2`) → `#e38667` (`level-3`) → `#ea7652` (`level-4`).

### Warna status (semantik, konsisten)
| Status | Night | Light | Contoh pemakaian |
|---|---|---|---|
| Ontime / Aman / Selesai | `#9ed478` (`#86ba5f`) | `#3c6529` (`#4f7d3a`) | Leadtime positif, Tenko normal, checkpoint selesai |
| Delay / Peringatan / Perhatian | `#e5b363` | `#9a5f1a` | Eco Driving peringatan, Tenko perhatian, audit log |
| Ditahan / Terlambat / Abnormal | `#e47864` | `#b54533` | Trip ditahan Tenko, keterlambatan, hasil abnormal |
| Informasi / Berangkat | `#9cb5c8` | `#395c78` | Trip sedang berjalan, catatan informasi |

Setiap status wajib menampilkan **teks label dan indikator titik/ikon**, bukan warna semata.

## 4. Tipografi

- **Font Display & Angka KPI**: `Jost` (dengan fallback `Archivo`, sans-serif) — dipakai untuk `h1`, `h2` judul panel, dan angka KPI besar dengan `font-variant-numeric: tabular-nums`.
- **Font Antarmuka & Kontrol**: `Archivo` (dengan fallback system sans-serif) — dipakai seragam pada navigasi, label, tabel, badge, input pencarian, dropdown `SelectMenu`, dan pesan notifikasi.
- **Skala terstandar**:
  - Heading Dashboard (`Tracking Armada`): `32px–44px` (`Jost`, weight `480`)
  - Heading Modul: `26px–34px` (`Jost`, weight `480`)
  - Angka KPI Utama: `26px–28px` (`Jost`, `tabular-nums`)
  - Judul Panel: `14px` (`Jost`, weight `520`)
  - Kontrol, Dropdown `SelectMenu`, Input Filter, Teks Form, & Isi Tabel Modul: `11px` (`Archivo`)
  - Navigasi Pill, Tab, & Tabel Ringkas Dashboard: `10px–11px` (`Archivo`)
  - Label Metadata, Header Tabel, Timestamp, & Badge: `9px–10px` (`Archivo`)

## 5. Layout dan Grid

- **Full-bleed Top-Navigation Shell**:
  - Sticky topbar (`74px`) berisi brand `Fleetora` di kiri, pill navigasi terpusat dengan dropdown grup eksklusif (`<details name="fleetora-navigation-groups">`) di tengah, serta ikon bulat (`Search`, `Bell` Log Peringatan, `Sun/Moon` Theme Toggle) dan pill profil di kanan.
- **Dashboard Utama**:
  1. **Overview Hero + 3 KPI Ringkas**: judul 2 baris di kiri + 3 blok KPI berikon kotak membulat (`58px × 58px`) dan delta tren (`↗`/`↘`) di kanan.
  2. **Command Bar (Pill Strip)**: informasi periode & label `Data demo`, tautan peringatan `7 trip perlu perhatian`, tombol filter, ekspor CSV, dan CTA coral `Buka Liveview`.
  3. **Workspace 3 Kolom**:
     - Kolom 1 (`Leadtime`): switcher rentang waktu (`Hari`, `Minggu`, `Bulan`, `Kuartal`), 3 statistik utama, dan matriks heatmap 7×14 kapsul membulat.
     - Kolom 2 (`Riwayat perjalanan`): `ID Trip` + badge status, timeline checkpoint berjarak garis putus-putus, dan 2 baris metadata (`Rute` & `Estimasi tiba`).
     - Kolom 3 (2 Kartu Bertumpuk): kartu peta OpenStreetMap dengan tombol expand (`Maximize2`) di atas, dan kartu ringkas **Driver & Armada aktif** (`.fleetora-courier-card`) dengan tombol cepat ke `Journal Trip` & `Liveview` di bawah.
  4. **Aktivitas Terbaru**: header rata-tabel dengan tab pill (`Trip`, `Eco Driving`, `Tenko`), pencarian, filter status `SelectMenu`, penghitung jumlah baris, dan tabel dengan header strip membulat.
- **Radius**: `20px` untuk panel utama, `16px–18px` untuk sub-panel/tabel/popover, `10px–12px` untuk field input & dropdown form, `999px` untuk nav pill, command bar, tab, dan tombol aksi pill.

## 6. Komponen Inti

- **Button (`button.tsx`)**: varian `default` (coral primary), `secondary`, `ghost`, `danger`; ukuran `default`, `sm`, `icon`.
- **Badge (`badge.tsx`)**: varian `success`, `warning`, `danger`, `info`, `neutral` berbentuk kapsul dengan dot indikator.
- **Themed Dropdown (`select-menu.tsx` — `SelectMenu`)**: menggantikan `<select>` bawaan browser di seluruh halaman (filter status Dashboard, filter Status & Customer di tabel modul, filter Liveview, filter Analytics, serta pemilih driver/trip pada `Input Tenko`). Mendukung ukuran `sm` (`34px`) dan `md` (`40px`), ikon `ChevronDown`, titik coral pada opsi terpilih, hint opsional, dan penutupan klik-luar/`Escape`.
- **Alert Log & Toast (`alert-log.tsx`)**:
  - **Popover Log Peringatan** pada tombol lonceng topbar (daftar peringatan operasional terbaru dengan tingkat keparahan dan navigasi langsung ke modul terkait).
  - **In-App Toast (`ToastNoticeBanner`)** di kanan bawah menggantikan dialog native `window.alert()`, untuk konfirmasi ekspor CSV, reset filter, penyimpanan Tenko, dan aksi form demo.
- **Peta OpenStreetMap (`fleet-map.tsx`)**: marker armada kustom (`moving`, `idle`, `held`, `offline`, `selected`), atribusi OSM jelas, dan label `Simulasi`.
- **Timeline Trip & Checksheet Tenko**: stepper vertikal checkpoint dan form pemeriksaan pra-keberangkatan dengan progress real-time serta catatan status tidak dapat ditimpa.

## 7. Daftar Layar Operasional

1. **Ringkasan**: `Dashboard` utama.
2. **Monitoring**: `Liveview` (daftar armada + filter + peta OSM), `Riwayat Perjalanan`, `Journal Trip` (timeline checkpoint + ringkasan trip), `Ringkasan Trip`.
3. **Performa**: `Leadtime`, `Eco Driving` (label *Estimasi smartphone*), `Emisi CO₂` (keterangan rumus *jarak × konsumsi × faktor emisi*).
4. **Tenko**: `Dashboard Tenko`, `Input Tenko`, `Riwayat Tenko`.
5. **Master Data**: `Armada`, `Driver`.
6. **Pengaturan**: `Standar Leadtime`, `Template Checksheet`, `Pengguna & Role`, `Pengaturan`.

## 8. Bahasa, Format & Aksesibilitas

- Antarmuka Bahasa Indonesia dengan istilah operasional baku (`ontime`, `delay`, `leadtime`, `tenko`).
- Seluruh waktu ditampilkan dalam zona waktu **WIB** dengan pemisah ribuan titik (`1.250 km`) dan desimal koma (`0,82 kg`).
- Fokus keyboard (`:focus-visible` dengan `--ring`), atribut `aria-label` / `aria-expanded` / `role="listbox"` / `role="status"`, dan kepatuhan `prefers-reduced-motion` (`useReducedMotion` + aturan CSS).
