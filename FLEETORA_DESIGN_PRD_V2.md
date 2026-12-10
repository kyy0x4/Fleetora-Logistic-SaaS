# Fleetora --- Product Design & UI/UX PRD

**Versi:** 2.0\
**Tanggal:** 09 Desember 2026\
**Status:** Design direction / siap diterjemahkan ke Figma

------------------------------------------------------------------------

## 1. Ringkasan Produk

**Fleetora** adalah platform SaaS untuk monitoring dan analitik
operasional armada. Produk menggabungkan liveview GPS, riwayat
perjalanan, leadtime, eco driving, estimasi emisi CO₂, dan checksheet
Tenko dalam satu workspace.

  -----------------------------------------------------------------------
  Area                                Keterangan
  ----------------------------------- -----------------------------------
  Pengguna utama                      Dispatcher, admin operasional,
                                      petugas Tenko, manajemen klien

  Pengguna sekunder                   Driver melalui aplikasi Android
                                      dengan fungsi terbatas

  Perangkat                           Desktop sebagai pusat monitoring;
                                      tablet dan HP untuk aktivitas
                                      lapangan

  Karakter produk                     Enterprise, presisi, tenang, cepat
                                      dipindai, berorientasi data

  Prinsip visual                      Minimalis fungsional dengan aksen
                                      warna terukur dan motion yang halus
  -----------------------------------------------------------------------

**Arah desain:** *Quiet confidence.* Fleetora harus terasa modern dan
premium tanpa terlihat ramai. Ruang kosong, tipografi yang kuat,
hierarki yang tegas, dan data yang mudah dibaca menjadi ciri utama.
Animasi hanya membantu pengguna memahami perubahan, bukan menjadi
dekorasi.

## 2. Tujuan Pengalaman

1.  Pengguna dapat memahami kondisi operasional hanya dengan melihat
    dashboard beberapa detik.
2.  Dispatcher dapat menemukan armada, status trip, dan potensi
    keterlambatan tanpa berpindah banyak halaman.
3.  Data padat tetap terasa terstruktur melalui hierarki, alignment, dan
    whitespace.
4.  Pola interaksi konsisten di semua modul sehingga pengguna tidak
    perlu mempelajari ulang setiap halaman.
5.  Petugas Tenko dapat mengisi checksheet dengan cepat dan nyaman di
    tablet atau HP.
6.  Informasi estimasi, data tertunda, dan waktu pembaruan ditampilkan
    secara transparan.

### Prinsip desain

-   **Clarity over decoration:** setiap elemen harus membantu membaca
    data atau menyelesaikan tugas.
-   **One primary action:** setiap area memiliki satu aksi utama yang
    paling menonjol.
-   **Progressive disclosure:** tampilkan ringkasan terlebih dahulu;
    detail lanjutan muncul saat dibutuhkan.
-   **Consistent patterns:** filter, tabel, status, dan detail memakai
    pola yang sama di seluruh modul.
-   **Motion with purpose:** animasi memberi feedback, menunjukkan
    hubungan, atau membantu orientasi.
-   **Accessible by default:** status tidak bergantung pada warna saja
    dan kontrol mudah digunakan dengan keyboard maupun sentuhan.

## 3. Visual Direction

### 3.1 Gaya visual

-   Layout bersih, berbasis grid, dan minim ornamen.
-   Gunakan latar netral terang; panel putih dengan border halus.
-   Hindari gradient besar, glassmorphism berlebihan, shadow tebal, dan
    dekorasi yang mengganggu data.
-   Radius komponen konsisten dan moderat.
-   Ikon outline sederhana dengan ketebalan garis konsisten.
-   Gunakan satu warna brand utama; warna status hanya untuk informasi
    semantik.
-   Chart dan peta menjadi elemen visual utama, bukan ilustrasi
    dekoratif.

### 3.2 Referensi karakter

Kesan yang ingin dicapai: dashboard enterprise modern, perpaduan antara
efisiensi aplikasi operasional dan kesederhanaan produk SaaS
kontemporer. Jangan meniru layout produk tertentu secara mentah; gunakan
karakter visual ini sebagai arah.

## 4. Design Tokens

### 4.1 Warna

Gunakan token agar tema dan komponen dapat diubah secara konsisten.

  ------------------------------------------------------------------------
  Token              Light             Dark              Fungsi
  ------------------ ----------------- ----------------- -----------------
  `background`       `#F6F8FA`         `#101418`         Latar aplikasi

  `surface`          `#FFFFFF`         `#171D23`         Kartu, panel,
                                                         modal

  `surface-subtle`   `#F1F4F6`         `#202830`         Header tabel,
                                                         area sekunder

  `surface-hover`    `#F7F9FA`         `#252F38`         Hover row dan
                                                         item

  `border`           `#E3E8ED`         `#303B45`         Border dan
                                                         divider

  `text-primary`     `#17212B`         `#EDF2F6`         Judul dan isi
                                                         utama

  `text-secondary`   `#647282`         `#A5B1BD`         Label dan
                                                         metadata

  `text-muted`       `#8995A2`         `#778592`         Placeholder dan
                                                         informasi tersier

  `brand`            `#147D86`         `#43B7B5`         Aksi utama dan
                                                         navigasi aktif

  `brand-hover`      `#106B73`         `#55C5C1`         Hover / pressed
  ------------------------------------------------------------------------

**Warna status**

  Token       Warna       Makna
  ----------- ----------- -------------------------------------
  `success`   `#21865B`   Ontime, aman, selesai, lolos
  `warning`   `#C78316`   Delay ringan, peringatan
  `danger`    `#C44747`   Pelanggaran, kritis, gagal
  `info`      `#3478C9`   Trip berjalan, sinkronisasi
  `neutral`   `#8793A0`   Belum dimulai, tidak aktif, offline

Aturan penggunaan: - Warna status digunakan pada badge, indikator, ikon,
atau aksen kecil; hindari mewarnai seluruh kartu tanpa alasan. - Selalu
sertakan label teks atau ikon pendukung. - Pastikan kontras teks minimal
4.5:1 untuk teks normal dan 3:1 untuk teks besar. - Status yang sama
harus memakai token yang sama di seluruh modul.

### 4.2 Tipografi

**Font utama:** Inter. Alternatif: Plus Jakarta Sans.

  Penggunaan           Ukuran     Weight   Line height
  --------------- ----------- ---------- -------------
  Page title        24--28 px        600          1.25
  Section title         18 px        600          1.35
  Card title        14--16 px        600           1.4
  Body                  14 px        400           1.5
  Label                 12 px        500           1.4
  KPI               28--32 px        600           1.1
  Table                 13 px   400--500           1.4

-   Aktifkan tabular numerals (`tnum`) untuk KPI, angka tabel, durasi,
    dan nilai metrik.
-   Gunakan sentence case; hindari judul full uppercase.
-   Jangan memakai terlalu banyak variasi weight dalam satu layar.

### 4.3 Spacing, radius, dan elevation

-   Spacing berbasis kelipatan 4: `4, 8, 12, 16, 20, 24, 32, 40, 48`.
-   Desktop content padding: 24--32 px.
-   Jarak antarkartu: 16 px.
-   Radius: 8 px untuk input dan tombol, 10--12 px untuk kartu, 6 px
    untuk badge.
-   Border default: 1 px.
-   Shadow sangat halus dan hanya untuk dropdown, popover, modal, atau
    panel yang mengambang.
-   Hindari shadow sebagai pengganti pemisahan layout; utamakan spacing
    dan border.

## 5. Layout dan Navigasi

### 5.1 Struktur desktop

-   Sidebar kiri: 248 px; mode collapsed: 72 px.
-   Topbar: tinggi sekitar 64 px.
-   Konten: fluid, maksimum lebar mengikuti kebutuhan data.
-   Page padding: 24 px.
-   Grid: 12 kolom, gap 16 px.
-   Sidebar berisi logo, navigasi berkelompok, tenant aktif, dan profil
    pengguna.
-   Topbar berisi breadcrumb atau judul konteks, pencarian bila relevan,
    notifikasi, serta menu akun.

### 5.2 Struktur navigasi

1.  **Ringkasan**
    -   Dashboard
2.  **Monitoring**
    -   Liveview
    -   Riwayat Perjalanan
    -   Journal Trip
    -   Ringkasan Trip
3.  **Performa**
    -   Leadtime
    -   Eco Driving
    -   Emisi CO₂
4.  **Tenko**
    -   Dashboard Tenko
    -   Input Tenko
    -   Riwayat Tenko
5.  **Master Data**
    -   Armada
    -   Driver
6.  **Pengaturan**
    -   Standar Leadtime
    -   Template Checksheet
    -   Pengguna & Role

Navigasi aktif memakai latar brand yang sangat lembut, teks brand, dan
indikator kecil. Hindari blok warna pekat yang terlalu dominan.

### 5.3 Responsif

-   **Desktop:** sidebar penuh dan tabel dengan kolom lengkap.
-   **Tablet:** sidebar collapsed atau drawer; KPI dan chart
    menyesuaikan grid.
-   **Mobile:** fokus pada form Tenko dan fungsi driver; satu kolom,
    kontrol sentuh minimal 44 px.
-   Tabel mobile menggunakan kolom prioritas atau tampilan list-card;
    jangan memaksakan tabel desktop yang menyusut.

## 6. Motion & Micro-interactions

Animasi harus ringan, konsisten, dan tidak menghambat pekerjaan. Gunakan
motion untuk memberi feedback atau menjelaskan perubahan state.

### 6.1 Motion tokens

  ---------------------------------------------------------------------------
  Token                              Durasi Easing           Penggunaan
  ------------------- --------------------- ---------------- ----------------
  `motion-fast`                      120 ms ease-out         Hover, pressed,
                                                             icon toggle

  `motion-standard`                  180 ms ease-out         Dropdown,
                                                             tooltip, tab

  `motion-emphasis`                  240 ms ease-in-out      Modal, drawer,
                                                             panel detail

  `motion-data`                      300 ms ease-in-out      Perubahan angka
                                                             atau posisi
                                                             marker
  ---------------------------------------------------------------------------

### 6.2 Perilaku animasi

-   **Button:** perubahan warna dan sedikit perubahan opacity saat
    hover/pressed; tanpa efek bounce.
-   **Sidebar:** collapse/expand 180--220 ms; label memudar saat lebar
    berubah.
-   **Dropdown & popover:** fade + translate Y 4--6 px.
-   **Modal:** fade-in dengan scale ringan dari 0.98 ke 1; backdrop
    muncul bersamaan.
-   **Tab:** indikator aktif bergeser dengan transisi singkat.
-   **KPI:** angka berubah dengan crossfade atau count-up singkat saat
    data baru diterima; jangan terus-menerus menghitung.
-   **Chart:** garis atau bar masuk sekali ketika data pertama kali
    dimuat; update berikutnya memakai transisi halus.
-   **Liveview map:** marker berpindah dengan interpolasi halus; jangan
    berkedip atau melakukan animasi berlebihan ketika banyak armada
    bergerak.
-   **Table:** hover row berubah secara instan atau sangat singkat;
    hindari animasi masuk pada setiap baris saat pagination.
-   **Toast:** slide/fade singkat, tampil 3--5 detik sesuai tingkat
    kepentingan.
-   **Skeleton:** shimmer sangat lembut; gunakan hanya saat loading yang
    cukup lama.

### 6.3 Batasan motion

-   Tidak menggunakan parallax, animasi dekoratif loop, atau efek 3D.
-   Hindari animasi yang mengubah layout secara mendadak.
-   Hormati preferensi `prefers-reduced-motion`; pada mode ini, kurangi
    gerakan menjadi fade singkat atau hilangkan transisi non-esensial.
-   Data real-time tidak boleh membuat seluruh komponen berkedip.
-   Animasi tidak boleh menunda akses ke aksi utama.

## 7. Komponen UI

Bangun component library sebelum menyusun layar.

### 7.1 Actions & form controls

-   Button: primary, secondary, outline, ghost, destructive.
-   Ukuran: S, M, L.
-   State: default, hover, pressed, focus, disabled, loading.
-   Input, textarea, select, searchable select, date picker, date-range
    picker.
-   Label selalu berada di atas field; helper text dan error message
    berada dekat dengan field.
-   Filter bar: search, kendaraan, driver, rute, customer, status, dan
    chip filter aktif.
-   Target sentuh minimal 44 px pada tablet dan mobile.

### 7.2 Data display

-   KPI card: label, angka, satuan, perubahan periode, dan status bila
    relevan.
-   Status badge: ikon + teks + warna semantik.
-   Data table: sticky header, sort, pagination, column visibility, row
    selection bila diperlukan, dan detail row.
-   Chart card: judul, konteks periode, satuan, legenda, tooltip, dan
    empty state.
-   Map panel: zoom, legend, clustering, selected marker, dan vehicle
    popup.
-   Timeline: checkpoint, waktu aktual, target, selisih, dan durasi.
-   Detail drawer: ringkasan entitas dan aksi kontekstual tanpa
    meninggalkan halaman.

### 7.3 Feedback & states

-   Toast: success, info, warning, error.
-   Alert: informasi yang perlu tetap terlihat.
-   Confirmation dialog untuk aksi destruktif.
-   Empty state: alasan data kosong dan satu langkah berikutnya.
-   Skeleton loader untuk tabel, KPI, dan chart.
-   Offline / stale data indicator dengan waktu update terakhir.

## 8. Spesifikasi Layar

### Tahap 1 --- Core Monitoring

#### 8.1 Login & pemilihan tenant

-   Form login ringkas, fokus pada autentikasi.
-   Tenant selector muncul hanya jika pengguna memiliki lebih dari satu
    tenant.
-   Tampilkan error dekat field yang relevan.
-   Jangan menambahkan ilustrasi besar atau panel promosi yang
    mengganggu.

#### 8.2 Dashboard utama

**Tujuan:** memberi gambaran kondisi operasional saat ini dalam satu
layar.

Susunan: 1. Page header: sapaan atau judul halaman, tanggal/periode,
waktu pembaruan. 2. KPI row: - Armada aktif - Trip ontime - Trip delay -
Pelanggaran hari ini - Tenko belum selesai 3. Area utama: - Peta ringkas
dengan marker armada dan clustering. - Daftar trip berjalan dengan
status, kendaraan, driver, dan estimasi. 4. Area bawah: - Tren
operasional atau ringkasan status. - Aktivitas terbaru / alert penting.

Aturan: - KPI tidak semuanya harus memiliki warna; gunakan warna hanya
untuk status yang perlu perhatian. - Prioritaskan delay, pelanggaran
kritis, dan Tenko yang belum selesai. - Semua metrik menampilkan periode
dan definisi yang jelas.

#### 8.3 Liveview

-   Peta menjadi area kerja utama.
-   Panel daftar armada di kiri, dapat diciutkan.
-   Search dan filter berada di atas daftar.
-   Marker dikelompokkan saat zoom out.
-   Klik marker atau item daftar membuka detail kendaraan.
-   Detail menampilkan plat, driver, kecepatan, status trip, lokasi, dan
    waktu update terakhir.
-   Kendaraan offline atau data stale memiliki indikator yang jelas.
-   Posisi marker bergerak halus tanpa flicker.

#### 8.4 Riwayat perjalanan

-   Filter kendaraan dan rentang tanggal.
-   Peta menampilkan jejak rute dengan titik awal/akhir dan checkpoint.
-   Ringkasan: jarak, durasi, kecepatan rata-rata, serta waktu mulai dan
    selesai.
-   Playback rute bersifat opsional; bila tersedia, kontrol harus
    sederhana dan tidak mengganggu peta.

#### 8.5 Journal trip

-   Timeline vertikal per checkpoint.
-   Tampilkan waktu target, waktu aktual, selisih, dan durasi
    antarcheckpoint.
-   Status tiap titik: selesai, terlambat, belum tercapai, atau
    bermasalah.
-   Detail checkpoint dapat dibuka tanpa meninggalkan konteks trip.

#### 8.6 Ringkasan trip / ritase

-   Tabel dengan filter periode, customer, rute, kendaraan, driver, dan
    status.
-   Kolom penting terlihat lebih dahulu.
-   Klik baris membuka detail journal.
-   Sort dan pagination konsisten dengan tabel di modul lain.

#### 8.7 Form Tenko

-   Mobile-first dan nyaman untuk tablet.
-   Pilih driver/kendaraan, tampilkan identitas yang dipilih, lalu isi
    checksheet sesuai template.
-   Bagi form menjadi section yang jelas; tampilkan progress.
-   Gunakan kontrol yang sesuai: pilihan Ya/Tidak, angka, select, atau
    catatan.
-   Validasi langsung dan jelaskan item yang belum lengkap.
-   Ringkasan hasil sebelum submit.
-   Setelah submit, tampilkan status tersimpan dan waktu pencatatan.
-   Hasil Tenko yang sudah tersimpan tidak boleh ditimpa; koreksi harus
    menyimpan alasan dan jejak audit.

### Tahap 2 --- Performance & Analytics

#### 8.8 Dashboard Leadtime

-   KPI ontime, delay, dan total trip.
-   Tren harian berdasarkan periode yang dipilih.
-   Breakdown per customer, rute, dan driver.
-   Standar leadtime per customer tampil sebagai pembanding.
-   Definisi ontime/delay dan satuan waktu harus mudah ditemukan.

#### 8.9 Dashboard Eco Driving

-   Ringkasan pelanggaran per driver dan kendaraan.
-   Tren berdasarkan periode.
-   Kategori: akselerasi, pengereman, tikungan, dan overspeed.
-   Label **Estimasi smartphone** terlihat jelas pada area metrik.
-   Jangan menyajikan estimasi seolah-olah data sensor kendaraan yang
    terkalibrasi.

#### 8.10 Riwayat Eco Driving

-   Tabel waktu kejadian, kendaraan, driver, jenis pelanggaran, dan
    lokasi.
-   Lokasi kejadian dapat dibuka pada peta.
-   Filter berdasarkan periode, jenis pelanggaran, driver, dan
    kendaraan.

#### 8.11 Dashboard CO₂

-   Total estimasi emisi.
-   Emisi per kilometer.
-   Tren emisi berdasarkan periode.
-   Breakdown kendaraan atau kelompok armada.
-   Tampilkan metode perhitungan, faktor emisi, satuan, dan label
    estimasi.

#### 8.12 Dashboard Kepatuhan Tenko

-   Persentase Tenko selesai tepat waktu.
-   Tenko terlewat atau belum dilakukan.
-   Tren hasil abnormal.
-   Filter berdasarkan customer, lokasi, petugas, dan periode.

### Tahap 3 --- Settings & Master Data

#### 8.13 Pengaturan Leadtime

-   Konfigurasi standar per customer dan rute.
-   Tampilkan satuan, masa berlaku, dan status aktif.
-   Perubahan standar memerlukan konfirmasi dan audit trail.

#### 8.14 Template Checksheet Tenko

-   Tambah, ubah, urutkan, dan nonaktifkan item.
-   Field memiliki tipe input, nilai standar, dan aturan hasil.
-   Preview template sebelum diterapkan.
-   Perubahan template tidak mengubah catatan Tenko historis.

#### 8.15 Manajemen Pengguna & Role

-   Role: admin klien, dispatcher, petugas Tenko, dan viewer.
-   Tampilkan status akun dan cakupan akses.
-   Aksi perubahan role memerlukan konfirmasi.

#### 8.16 Manajemen Armada & Driver

-   Daftar armada dan driver dengan pencarian serta filter.
-   Detail profil, status aktif, dan relasi kendaraan-driver bila
    relevan.
-   Riwayat perubahan data penting tersedia untuk audit.

### Aplikasi Android --- Driver

-   Login.
-   Status trip.
-   Tombol mulai dan selesai sebagai aksi utama.
-   Indikator GPS aktif/nonaktif.
-   Status sinkronisasi dan antrean data yang belum terkirim.
-   UI sangat sederhana, satu tugas utama per layar.
-   Konfirmasi singkat untuk aksi mulai/selesai agar tidak mudah
    terpencet.

## 9. Pola Data, Status, dan Feedback

### 9.1 Status data

Setiap data real-time harus menyertakan waktu pembaruan. Jika data
terlambat, tampilkan label seperti **Terakhir diperbarui 5 menit lalu**.
Jangan menampilkan data lama seolah-olah live.

### 9.2 Loading

-   Gunakan skeleton yang mengikuti bentuk konten sebenarnya.
-   Pertahankan ukuran layout saat loading untuk menghindari layout
    shift.
-   Gunakan progress indicator hanya untuk proses yang durasinya
    diketahui atau sedang berlangsung.

### 9.3 Empty state

Contoh: **Belum ada trip hari ini.** Periksa jadwal atau ubah rentang
tanggal.

Setiap empty state harus menjelaskan kondisi dan memberi langkah
berikutnya. Hindari ilustrasi besar yang tidak menambah informasi.

### 9.4 Error state

Gunakan bahasa yang menjelaskan masalah dan tindakan yang bisa
dilakukan. Contoh: **Data kendaraan belum berhasil dimuat. Coba muat
ulang.** Sertakan retry bila aman.

### 9.5 Aksi destruktif & audit

-   Hapus, batalkan, atau koreksi hasil Tenko harus meminta konfirmasi.
-   Catat siapa yang mengubah, kapan, dan alasannya.
-   Riwayat Tenko tidak boleh dihapus atau ditimpa tanpa jejak audit.

## 10. Bahasa & Format

-   Seluruh antarmuka menggunakan Bahasa Indonesia.
-   Istilah industri yang umum boleh dipertahankan: ontime, delay,
    leadtime, Tenko, ritase.
-   Gunakan kalimat pendek dan langsung.
-   Angka: pemisah ribuan titik (`1.250 km`), desimal koma (`12,5 km`).
-   Tanggal: `09 Des 2026`.
-   Zona waktu: WIB; tampilkan pada riwayat dan laporan bila konteks
    memerlukannya.
-   Label aksi menggunakan kata kerja jelas: **Simpan**, **Terapkan
    filter**, **Lihat detail**, **Muat ulang**.

## 11. Aksesibilitas

-   Kontras minimum 4.5:1 untuk teks normal dan 3:1 untuk teks besar.
-   Status selalu memiliki teks atau ikon selain warna.
-   Target sentuh minimum 44 × 44 px.
-   Semua fungsi utama dapat diakses dengan keyboard.
-   Focus ring harus terlihat jelas.
-   Form Tenko tidak bergantung pada hover.
-   Hormati preferensi reduced motion.
-   Chart memiliki label, tooltip, dan ringkasan data yang tidak hanya
    mengandalkan warna.

## 12. Struktur File Figma

Gunakan struktur berikut agar sistem desain mudah dipelihara.

1.  **00 --- Cover & Overview**
2.  **01 --- Foundations**
    -   Color tokens
    -   Typography
    -   Spacing & grid
    -   Radius & elevation
    -   Iconography
    -   Motion tokens
3.  **02 --- Components**
    -   Actions
    -   Form controls
    -   Navigation
    -   Data display
    -   Feedback & states
4.  **03 --- Patterns**
    -   Filters
    -   Tables
    -   Dashboard layout
    -   Map interactions
    -   Empty / loading / error
5.  **04 --- Screens / Monitoring**
6.  **05 --- Screens / Performance**
7.  **06 --- Screens / Tenko**
8.  **07 --- Screens / Settings**
9.  **08 --- Screens / Driver App**
10. **09 --- Prototype & Flows**

### Konvensi penamaan

-   Komponen: `Button/Primary/Medium/Default`
-   Badge: `Badge/Status/Ontime`
-   Frame: `Monitoring/Liveview/Desktop`
-   Variant memakai nama state yang konsisten.
-   Gunakan Auto Layout untuk komponen dan layout yang perlu adaptif.
-   Gunakan Variables dan Styles untuk token; hindari nilai hardcode.
-   Siapkan komponen untuk light mode dan dark mode jika dark mode
    disetujui.

## 13. Prototype & Pengujian

Prioritaskan prototype untuk alur yang paling penting:

1.  Login → Dashboard.
2.  Dashboard → Liveview → pilih kendaraan → detail kendaraan.
3.  Riwayat perjalanan → pilih periode → lihat rute.
4.  Form Tenko → isi checksheet → validasi → submit → hasil.
5.  Dashboard Leadtime → filter → buka detail.

Uji dengan dispatcher dan petugas Tenko. Ukur: - Waktu menemukan
kendaraan dengan status tertentu. - Waktu memahami trip yang delay. -
Waktu menyelesaikan form Tenko. - Jumlah kesalahan input. - Kejelasan
status data stale/offline.

## 14. Kriteria Penerimaan Desain

Desain dapat dianggap siap handoff ketika:

-   [ ] Foundations dan token sudah didefinisikan.
-   [ ] Komponen inti memiliki variant dan state penting.
-   [ ] Dashboard utama menampilkan KPI, peta, dan trip berjalan dengan
    hierarki jelas.
-   [ ] Liveview mendukung pencarian, filter, clustering, dan detail
    kendaraan.
-   [ ] Tabel memiliki empty, loading, error, sort, dan pagination
    state.
-   [ ] Form Tenko responsif, memiliki validasi, progress, dan hasil
    submit.
-   [ ] Informasi estimasi dan waktu pembaruan ditampilkan secara
    transparan.
-   [ ] Motion menggunakan token yang konsisten dan tidak mengganggu
    tugas.
-   [ ] Reduced motion dan keyboard focus diperhatikan.
-   [ ] Prototype alur utama dapat diuji oleh pengguna operasional.

## 15. Keputusan yang Masih Perlu Divalidasi

1.  Apakah produk menggunakan satu brand Fleetora atau mendukung
    white-label per klien?
2.  Apakah dark mode diperlukan untuk ruang kontrol?
3.  Berapa jumlah armada yang umum tampil bersamaan di Liveview?
4.  Apakah petugas Tenko memerlukan tanda tangan digital atau cukup
    konfirmasi/centang?
5.  Apakah ada kebutuhan bahasa Inggris untuk tenant tertentu?
6.  Apakah playback rute diperlukan pada MVP atau ditunda ke tahap
    berikutnya?

------------------------------------------------------------------------

**Catatan implementasi:** Dokumen ini menetapkan arah desain dan
perilaku antarmuka. Detail teknis seperti sumber data, aturan bisnis,
integrasi GPS, dan formula perhitungan perlu didefinisikan pada PRD
fungsional atau spesifikasi teknis terpisah.
