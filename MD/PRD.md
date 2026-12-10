# PRD: Fleet Monitoring SaaS

| Item | Detail |
|---|---|
| Nama produk | Fleet Monitoring SaaS (nama final: [TBD]) |
| Versi dokumen | 0.1 (draft) |
| Status | Draft untuk review internal |
| Pemilik produk | [TBD] |
| Terakhir diperbarui | 09 Des 2026 |
| Dokumen terkait | `glossary.md`, `domain-rules.md`, `DESIGN.md`, `03-architecture/`, `04-data/`, `05-api/`, `06-security/`, `07-workflow/`, `08-ops/` |

---

## 1. Ringkasan Eksekutif

Fleet Monitoring SaaS adalah platform web dan aplikasi Android untuk memantau performa armada logistik. Produk ini berfokus pada monitoring operasional, bukan manajemen gudang atau order. Modul pergudangan dan ERP sudah ditangani sistem lain seperti Odoo, sehingga produk ini tidak berusaha menggantikannya.

Produk mencakup lima area utama:

1. **Monitoring real-time dan riwayat**: liveview posisi armada, riwayat rute di peta, dan ringkasan perjalanan.
2. **Performa operasional**: leadtime dengan standar per customer, ontime dan delay, serta journal trip per checkpoint.
3. **Eco driving**: pelanggaran berkendara dan dashboard analitiknya.
4. **Emisi karbon**: estimasi CO2 per trip, per armada, dan per periode.
5. **Tenko**: checksheet pemeriksaan kesehatan driver sebelum berangkat, yang diisi langsung di web oleh petugas tenko dan terhubung dengan status trip.

Tahap awal (merintis) memakai smartphone driver sebagai sumber GPS. Data eco driving dari sumber ini diberi label **estimasi**. Arsitektur dirancang agar sumber perangkat dedicated (GPS atau OBD-II) bisa ditambahkan tanpa mengubah model data inti.

---

## 2. Latar Belakang dan Masalah

### 2.1 Kondisi saat ini
Banyak perusahaan logistik, terutama skala UKM dan ekspedisi menengah, memantau armada dengan kombinasi cara yang terpisah:
- Data posisi dari aplikasi atau vendor GPS yang berbeda-beda.
- Leadtime dan ontime dihitung manual dari catatan atau spreadsheet.
- Pelanggaran eco driving hanya diketahui saat ada komplain atau setelah insiden.
- Checksheet tenko ditulis di kertas atau spreadsheet, sulit dilacak riwayatnya.
- Laporan emisi dibuat sekali setahun, bukan secara berkala.

### 2.2 Masalah utama
1. **Tidak ada satu sumber kebenaran** untuk status trip, performa, dan kepatuhan armada.
2. **Keputusan operasional terlambat** karena tidak ada peringatan dini saat delay atau pelanggaran terjadi.
3. **Standar leadtime berbeda per customer** dan sulit dikelola dalam spreadsheet.
4. **Bukti kepatuhan lemah** untuk audit klien, asuransi, atau regulator, terutama untuk tenko dan eco driving.
5. **Pelaporan emisi tidak rutin**, padahal klien mulai menuntut data karbon dari penyedia logistiknya.

### 2.3 Peluang
Menyatukan monitoring, performa, eco driving, emisi, dan tenko dalam satu sistem dengan data yang konsisten. Pengguna tidak perlu berpindah antar tools, dan keputusan bisa diambil dari data yang sama.

---

## 3. Tujuan dan Non-Tujuan

### 3.1 Tujuan produk
- **T1.** Dispatcher bisa melihat posisi dan status seluruh armada aktif dalam satu layar.
- **T2.** Manajer operasional bisa mengukur ontime dan delay per customer, rute, dan driver dengan standar yang dikonfigurasi.
- **T3.** Setiap trip memiliki jejak checkpoint yang bisa diaudit.
- **T4.** Pelanggaran eco driving tercatat dan bisa ditinjau per driver dan per periode.
- **T5.** Estimasi CO2 tersedia per trip dan per periode dengan metodologi yang transparan.
- **T6.** Pemeriksaan tenko tercatat secara digital, terhubung dengan trip, dan tidak bisa ditimpa diam-diam.
- **T7.** Data setiap klien terisolasi sepenuhnya.

### 3.2 Non-tujuan (di luar scope)
- Manajemen gudang (WMS), order management, dan inventori. Ini wilayah Odoo atau sistem lain.
- Penjadwalan rute otomatis atau optimasi rute (route optimization). Ini fase lanjutan.
- Penagihan, invoicing, dan payroll driver.
- Manajemen perawatan kendaraan (maintenance) secara penuh. Hanya pencatatan kelayakan dalam tenko.
- Aplikasi iOS pada tahap awal.
- Pengukuran konsumsi BBM aktual tanpa perangkat dedicated.
- Pelaporan emisi resmi yang sudah tersertifikasi.

---

## 4. Target Pengguna dan Segmen

### 4.1 Segmen klien
| Segmen | Karakteristik | Kebutuhan utama |
|---|---|---|
| **UKM logistik** | 3 sampai 30 kendaraan, tim operasional kecil, sering satu orang merangkap banyak peran | Setup cepat, harga terjangkau, laporan sederhana, tidak perlu banyak konfigurasi |
| **Ekspedisi menengah dan besar** | Puluhan sampai ratusan kendaraan, banyak customer, banyak checkpoint | Leadtime per customer, multi-rute, audit trail, performa per cabang |
| **3PL dan pemilik armada sewa** | Melayani banyak customer dengan standar berbeda | Standar per customer, laporan per customer, akses terbatas untuk pihak luar |

### 4.2 Persona
**P1. Dispatcher (Rudi, 35 tahun)**
Memantau 40 armada setiap hari dari ruang kontrol. Butuh peta yang cepat dibaca dan peringatan saat ada yang terlambat. Tidak punya waktu membuka banyak halaman.

**P2. Manajer operasional (Sari, 42 tahun)**
Bertanggung jawab atas laporan ke manajemen dan klien. Butuh angka ontime per customer, tren bulanan, dan bisa menjelaskan penyebab delay.

**P3. Petugas tenko (Adi, 28 tahun)**
Bertugas di kantor pagi hari. Mengisi checksheet untuk belasan driver sebelum berangkat. Butuh form yang cepat, jelas, dan bisa dipakai di tablet.

**P4. Driver (Budi, 45 tahun)**
Memakai smartphone Android untuk mulai dan selesai trip. Tidak mau repot. Butuh app yang sederhana dan tidak mudah mati di latar belakang.

**P5. Admin klien (Dewi, 38 tahun)**
Mengatur pengguna, standar leadtime, template tenko, dan armada. Butuh kontrol penuh atas konfigurasi tanpa bergantung pada tim vendor.

**P6. Auditor atau pihak HSE klien (Hendra, 50 tahun)**
Meninjau riwayat tenko, pelanggaran eco driving, dan keputusan trip yang ditahan. Butuh akses baca dan ekspor yang bisa dipercaya.

---

## 5. Peran dan Hak Akses (Ringkas)

| Peran | Lihat monitoring | Lihat performa | Isi tenko | Ubah konfigurasi | Kelola pengguna | Ekspor laporan |
|---|---|---|---|---|---|---|
| Admin klien | Ya | Ya | Tidak | Ya | Ya | Ya |
| Dispatcher | Ya | Ya | Tidak | Tidak | Tidak | Ya |
| Manajer operasional | Ya | Ya | Tidak | Tidak | Tidak | Ya |
| Petugas tenko | Terbatas | Tidak | Ya | Tidak | Tidak | Tidak |
| Auditor/HSE | Ya (baca) | Ya (baca) | Lihat saja | Tidak | Tidak | Ya |
| Driver (app) | Trip miliknya | Tidak | Konfirmasi | Tidak | Tidak | Tidak |

Detail lengkap ada di `06-security/` (RBAC).

---

## 6. Ruang Lingkup Produk dan Fitur

Fitur dikelompokkan dalam tiga tahap. Tahap 1 adalah MVP yang harus selesai sebelum klien pertama dilayani penuh.

### 6.1 Tahap 1: Inti Monitoring (MVP)

| ID | Fitur | Deskripsi singkat |
|---|---|---|
| F1.1 | Login dan pilih tenant | Login, pemilihan klien jika pengguna punya akses ke beberapa tenant |
| F1.2 | Dashboard utama | KPI ringkas: armada aktif, ontime, delay, pelanggaran hari ini, tenko belum selesai, peta ringkas |
| F1.3 | Liveview | Peta armada real-time dengan daftar, filter, dan panel detail |
| F1.4 | Riwayat perjalanan | Jejak rute di peta per kendaraan dan tanggal, dengan ringkasan jarak, durasi, dan kecepatan |
| F1.5 | Manajemen trip | Buat, mulai, dan tutup trip. Status trip sesuai `domain-rules.md` |
| F1.6 | Journal trip | Timeline checkpoint per trip dengan waktu target dan aktual |
| F1.7 | Ringkasan trip dan ritase | Tabel trip dengan filter, sort, dan akses ke detail journal |
| F1.8 | Form tenko | Input checksheet oleh petugas, pilih driver, simpan hasil, lihat status |
| F1.9 | Aplikasi Android driver | Login, mulai dan selesai trip, pengiriman posisi dengan buffer offline, indikator GPS |
| F1.10 | Manajemen armada dan driver | CRUD data armada dan driver, termasuk penugasan |
| F1.11 | Manajemen pengguna dan role | Undang pengguna, atur role |
| F1.12 | Audit log | Pencatatan perubahan konfigurasi dan hasil tenko |

### 6.2 Tahap 2: Performa dan Analitik

| ID | Fitur | Deskripsi singkat |
|---|---|---|
| F2.1 | Dashboard leadtime | Persentase ontime vs delay, tren harian, breakdown per customer, rute, dan driver |
| F2.2 | Konfigurasi leadtime | Standar leadtime per customer dan per rute, dengan toleransi |
| F2.3 | Dashboard eco driving | Ringkasan pelanggaran per driver dan armada, tren, dan jenis pelanggaran |
| F2.4 | Riwayat pelanggaran eco driving | Tabel detail dengan lokasi di peta dan waktu kejadian |
| F2.5 | Dashboard CO2 | Total emisi, emisi per km, tren, dan keterangan metode |
| F2.6 | Dashboard kepatuhan tenko | Persentase tepat waktu, tenko terlewat, tren hasil abnormal |
| F2.7 | Keputusan trip ditahan | Alur supervisor untuk trip yang ditahan, dengan alasan dan audit |
| F2.8 | Ekspor laporan | Ekspor PDF dan Excel untuk ringkasan leadtime, eco driving, CO2, dan tenko |

### 6.3 Tahap 3: Lanjutan

| ID | Fitur | Deskripsi singkat |
|---|---|---|
| F3.1 | Template checksheet tenko | Konfigurasi item, tipe input, dan aturan hasil per klien |
| F3.2 | Notifikasi | Peringatan delay, pelanggaran, dan tenko belum selesai lewat email atau WhatsApp |
| F3.3 | Geofence poligon | Area checkpoint berbentuk poligon |
| F3.4 | Integrasi perangkat dedicated | Ingest data dari GPS dan OBD-II |
| F3.5 | White-label | Logo dan warna per klien |
| F3.6 | API publik untuk klien | Akses data untuk integrasi ke sistem klien |
| F3.7 | Kalkulator konsumsi BBM | Estimasi konsumsi per armada dari data historis |

---

## 7. Alur Pengguna Utama

### 7.1 Alur harian dispatcher
1. Login, lalu masuk ke dashboard utama.
2. Melihat KPI dan daftar trip yang sedang berjalan atau belum berangkat.
3. Memeriksa trip yang ditahan atau yang tenkonya belum selesai.
4. Membuka liveview untuk melihat posisi armada yang bermasalah.
5. Membuka journal trip jika ada delay untuk melihat checkpoint mana yang terlambat.

### 7.2 Alur tenko sebelum berangkat
1. Petugas tenko login di tablet atau PC kantor.
2. Memilih driver dan trip yang akan berangkat.
3. Mengisi checksheet sesuai template.
4. Sistem menilai hasil: Normal, Perhatian, atau Abnormal.
5. Jika Normal, status trip menjadi "Tenko OK". Jika Abnormal, trip ditahan dan supervisor diberi notifikasi.
6. Driver mengonfirmasi dari app atau langsung di tempat.

### 7.3 Alur trip di lapangan
1. Driver membuka app Android dan memulai trip (hanya jika tenko OK).
2. App mengirim posisi secara berkala. Jika offline, data disimpan lokal.
3. Sistem mendeteksi kedatangan dan keberangkatan di checkpoint melalui geofence.
4. Saat trip selesai, sistem menghitung ringkasan: leadtime, ontime atau delay, eco driving, dan CO2.
5. Trip masuk ke ringkasan dan dashboard.

### 7.4 Alur onboarding klien baru
1. Vendor membuat tenant dan database klien.
2. Admin klien login dan mengundang pengguna.
3. Admin mengatur armada, driver, dan customer.
4. Admin mengatur standar leadtime dan, jika perlu, template tenko.
5. Driver memasang app dan login.
6. Trip pertama dijalankan dan dipantau bersama tim operasional klien.

---

## 8. Requirement Fungsional

Setiap requirement diberi ID untuk ditelusuri ke user story, test case, dan API.

### 8.1 Monitoring dan liveview
- **FR-001.** Sistem menampilkan posisi terakhir setiap armada aktif di peta dengan waktu update terakhir.
- **FR-002.** Posisi diperbarui di layar tanpa perlu refresh manual, dengan interval maksimal 15 detik untuk armada yang mengirim data.
- **FR-003.** Armada yang tidak mengirim data lebih dari 5 menit ditandai offline dengan warna status abu-abu dan ikon peringatan.
- **FR-004.** Pengguna bisa memfilter armada berdasarkan status, driver, rute, dan customer.
- **FR-005.** Saat satu armada dipilih, panel detail menampilkan plat, driver, kecepatan, status trip, dan waktu update.
- **FR-006.** Riwayat rute dapat dipilih per kendaraan dan rentang tanggal, dengan maksimal rentang 31 hari per query.

### 8.2 Trip dan journal
- **FR-010.** Trip dibuat oleh dispatcher dengan atribut customer, rute, checkpoint, dan jadwal target.
- **FR-011.** Trip mengikuti siklus status pada `domain-rules.md` bagian 2. Transisi status di luar urutan ditolak sistem.
- **FR-012.** Journal menampilkan setiap checkpoint dengan waktu target, waktu aktual, selisih, dan status.
- **FR-013.** Checkpoint yang gagal terdeteksi otomatis ditandai "Perlu input manual" dan bisa diisi oleh dispatcher dengan alasan.
- **FR-014.** Trip yang belum selesai sampai akhir hari WIB ditandai "Tidak selesai" dan masuk daftar tinjauan.

### 8.3 Leadtime dan ontime
- **FR-020.** Sistem menghitung ontime atau delay per checkpoint dan per trip sesuai rumus di `domain-rules.md` bagian 3 dan 4.
- **FR-021.** Standar leadtime dapat dikonfigurasi per customer dan per rute.
- **FR-022.** Perubahan standar leadtime hanya berlaku untuk trip baru. Trip lama tetap memakai standar saat trip itu dibuat, dan setiap perubahan dicatat.
- **FR-023.** Dashboard leadtime menampilkan persentase ontime dan delay dengan filter tanggal, customer, rute, dan driver.
- **FR-024.** Alasan delay bisa dipilih dari kategori yang dikonfigurasi klien.

### 8.4 Eco driving
- **FR-030.** Sistem mendeteksi event akselerasi, pengereman, tikungan, dan kecepatan sesuai aturan di `domain-rules.md` bagian 5.
- **FR-031.** Setiap event menyimpan waktu, lokasi, nilai, threshold yang dipakai, dan sumber data.
- **FR-032.** Dashboard dan laporan eco driving menampilkan label "Estimasi" jika sumber data berasal dari smartphone.
- **FR-033.** Skor eco driving per trip dihitung dengan bobot yang bisa dikonfigurasi.
- **FR-034.** Threshold dan bobot yang dipakai untuk sebuah event tidak berubah setelah event tercatat, meskipun konfigurasi berubah.

### 8.5 CO2
- **FR-040.** Estimasi CO2 dihitung per trip dengan rumus di `domain-rules.md` bagian 6.
- **FR-041.** Setiap hasil CO2 menyimpan faktor emisi, konsumsi BBM, dan jarak yang dipakai.
- **FR-042.** Dashboard CO2 menampilkan total, emisi per km, dan tren, serta keterangan metode di setiap halaman.
- **FR-043.** Konsumsi BBM bisa diisi per kendaraan. Jika data aktual tersedia, sistem memakai nilai aktual.

### 8.6 Tenko
- **FR-050.** Form tenko hanya bisa diisi oleh pengguna dengan peran Petugas tenko atau Admin klien.
- **FR-051.** Setiap sesi tenko terikat ke satu driver dan satu tanggal, dan mencatat pengisi, waktu, dan perangkat.
- **FR-052.** Hasil tenko dinilai Normal, Perhatian, atau Abnormal sesuai template.
- **FR-053.** Trip tidak bisa berstatus Berangkat tanpa tenko yang berlaku.
- **FR-054.** Hasil tenko tidak bisa diubah. Koreksi dibuat sebagai revisi baru dengan alasan.
- **FR-055.** Form dapat diisi di tablet dan PC, dan tetap berfungsi saat koneksi lambat dengan penyimpanan sementara.
- **FR-056.** Dashboard kepatuhan tenko menampilkan persentase tepat waktu, tenko terlewat, dan tren hasil abnormal.

### 8.7 Aplikasi Android
- **FR-060.** Driver login dengan akun yang dibuat admin klien.
- **FR-061.** Driver hanya bisa memulai trip yang berstatus Tenko OK.
- **FR-062.** App mengirim posisi dengan interval sesuai `domain-rules.md` bagian 8, memakai foreground service.
- **FR-063.** Saat offline, titik disimpan lokal dan dikirim saat koneksi kembali, dengan idempotency key.
- **FR-064.** App menampilkan indikator GPS aktif dan jumlah data yang belum terkirim.
- **FR-065.** App memberi panduan untuk menonaktifkan optimasi baterai pada perangkat tertentu.

### 8.8 Administrasi dan audit
- **FR-070.** Admin klien dapat membuat, mengubah, dan menonaktifkan pengguna dan armada.
- **FR-071.** Setiap perubahan konfigurasi, hasil tenko, dan keputusan trip ditahan tercatat di audit log dengan pelaku dan waktu.
- **FR-072.** Audit log tidak bisa diubah atau dihapus oleh pengguna mana pun.

### 8.9 Ekspor
- **FR-080.** Laporan dapat diekspor ke PDF dan Excel dengan filter yang sama seperti tampilan.
- **FR-081.** Setiap ekspor mencantumkan tenant, periode, waktu pembuatan, dan metode perhitungan.

---

## 9. Requirement Non-Fungsional

| ID | Kategori | Target |
|---|---|---|
| NFR-001 | Ketersediaan | Uptime 99,5 persen per bulan untuk tahap 1, 99,9 persen untuk klien enterprise setelah tahap 2 |
| NFR-002 | Latensi liveview | Posisi terbaru tampil di dashboard dalam 5 detik setelah diterima server, untuk 95 persen update |
| NFR-003 | Latensi query riwayat | Riwayat 7 hari untuk satu kendaraan selesai dalam 2 detik |
| NFR-004 | Skala awal | Mendukung 50 tenant, 2.000 armada aktif, dan 20.000 titik GPS per menit tanpa penurunan kinerja |
| NFR-005 | Isolasi data | Tidak ada query lintas tenant. Diuji secara otomatis di setiap rilis |
| NFR-006 | Keamanan | Enkripsi TLS 1.2 atau lebih baru untuk semua komunikasi. Enkripsi data sensitif saat disimpan |
| NFR-007 | Privasi | Data lokasi dan data tenko hanya dapat diakses sesuai role dan dicatat di audit log |
| NFR-008 | Retensi | Mengikuti `04-data/` dan `domain-rules.md` bagian 8 |
| NFR-009 | Kompatibilitas Android | Android 9 (API 28) ke atas |
| NFR-010 | Kompatibilitas browser | Chrome, Edge, dan Safari versi dua tahun terakhir |
| NFR-011 | Aksesibilitas | Mengikuti `DESIGN.md` bagian 10 (kontras, status tidak hanya warna, target sentuh 44 px) |
| NFR-012 | Bahasa dan waktu | Antarmuka Bahasa Indonesia. Waktu disimpan UTC dan ditampilkan WIB |
| NFR-013 | Pemulihan | RPO maksimal 15 menit, RTO maksimal 4 jam untuk tahap 1 |
| NFR-014 | Pemeliharaan | Deploy tanpa downtime untuk perubahan non-breaking |
| NFR-015 | Observability | Metrik, log, dan error tracking tersedia untuk semua layanan |

---

## 10. Metrik Keberhasilan

### 10.1 Metrik produk
- **Monthly Active Dispatcher** per tenant.
- **Persentase trip yang memakai journal** (menunjukkan adopsi fitur inti).
- **Persentase tenko yang diisi digital** dibanding kertas atau spreadsheet.
- **Persentase armada yang mengirim data** dengan benar setiap hari (kualitas data).

### 10.2 Metrik bisnis
- Jumlah klien berbayar pada akhir tahap 1.
- Retensi klien setelah 3 bulan dan 6 bulan.
- Waktu onboarding klien baru hingga trip pertama tercatat.

### 10.3 Metrik kualitas data
- Persentase titik GPS yang lolos filter akurasi.
- Persentase trip yang selesai tanpa input manual untuk checkpoint.
- Jumlah keluhan klien terkait data yang salah.

### 10.4 Target awal (tahap 1, 6 bulan pertama)
- 3 klien aktif dengan minimal 20 armada per klien.
- Minimal 90 persen trip punya status akhir (Selesai atau Tidak selesai dengan alasan).
- Minimal 95 persen tenko tercatat digital sebelum trip berangkat.
- Zero insiden kebocoran data antar tenant.

---

## 11. Asumsi dan Dependensi

### 11.1 Asumsi
- Driver bersedia memakai app Android dan mengizinkan akses lokasi selama bertugas.
- Smartphone driver memiliki GPS dan sensor yang cukup untuk monitoring dasar.
- Petugas tenko tersedia di kantor setiap hari sebelum trip berangkat.
- Klien bersedia menyepakati standar leadtime dan aturan tenko di awal.
- Konektivitas kantor cukup untuk input tenko, dengan fallback saat lambat.

### 11.2 Dependensi
- Layanan peta (Leaflet dengan OpenStreetMap, atau Mapbox jika dibutuhkan untuk geocoding dan rute).
- Layanan push notification untuk app Android (FCM).
- Penyedia email untuk notifikasi dan reset password.
- Penyedia cloud di region Jakarta atau region terdekat untuk data residency.
- Konsultasi HSE atau operasional klien untuk aturan tenko dan standar leadtime.

---

## 12. Risiko dan Mitigasi

| ID | Risiko | Dampak | Kemungkinan | Mitigasi |
|---|---|---|---|---|
| R1 | Data GPS smartphone tidak akurat | Tinggi | Tinggi | Filter akurasi, label estimasi, dan jalur upgrade ke perangkat dedicated |
| R2 | Driver mematikan tracking atau HP mati | Tinggi | Sedang | Foreground service, panduan baterai, indikator status, dan peringatan ke dispatcher |
| R3 | Kebocoran data antar tenant | Sangat tinggi | Rendah | Isolasi database per tenant, pengujian otomatis, dan audit akses |
| R4 | Aturan tenko atau leadtime berubah-ubah | Sedang | Tinggi | Konfigurasi per klien dan versi aturan yang tersimpan |
| R5 | Scope membengkak | Tinggi | Tinggi | Batasan tahap dan proses review scope setiap sprint |
| R6 | Klien menuntut akurasi CO2 resmi | Sedang | Sedang | Label estimasi jelas dan rencana metodologi resmi di tahap lanjutan |
| R7 | Masalah hukum terkait data lokasi dan kesehatan driver | Sangat tinggi | Sedang | Tinjauan privasi, persetujuan driver, dan konsultasi hukum sebelum rilis |
| R8 | Ketergantungan pada satu orang pengembang | Tinggi | Sedang | Dokumentasi, ADR, dan workflow yang jelas |
| R9 | Konflik dengan pekerjaan dan kontrak penulis di tempat kerja | Tinggi | Sedang | Tidak membawa kode, data, atau desain internal. Semua data uji dummy |
| R10 | Volume data GPS melebihi perkiraan | Sedang | Sedang | Partisi data, retensi, dan load test sebelum rilis |

---

## 13. Roadmap dan Milestone

Roadmap disusun berdasarkan urutan kesiapan, bukan tanggal pasti.

| Milestone | Isi | Kriteria selesai |
|---|---|---|
| **M0: Fondasi** | Dokumen `docs/`, desain Figma tahap 1, skema database, kontrak API awal, setup infra dev | Dokumen disetujui, desain inti selesai, environment dev berjalan |
| **M1: Monitoring inti** | F1.1 sampai F1.5, F1.9 (liveview, riwayat, trip, app Android dasar) | Liveview berjalan dengan data uji, trip bisa dijalankan end-to-end |
| **M2: Tenko dan journal** | F1.6 sampai F1.8, F1.10 sampai F1.12 | Tenko tercatat dan memengaruhi status trip, audit log aktif |
| **M3: Pilot klien pertama** | Stabilisasi, onboarding, dan pengumpulan feedback | Klien pertama memakai produk minimal 4 minggu tanpa blocker kritis |
| **M4: Performa dan analitik** | Tahap 2 (F2.1 sampai F2.8) | Dashboard leadtime, eco driving, CO2, dan tenko tersedia dan tervalidasi |
| **M5: Ekspansi** | Tahap 3 sesuai prioritas dari klien | Dipilih berdasarkan permintaan dan data pemakaian |

**Urutan pengerjaan yang disarankan**
1. Dokumen dan desain selesai sebelum kode fitur besar.
2. Trip dan liveview dibangun berdampingan karena keduanya saling bergantung.
3. Tenko dibangun setelah trip, karena tenko memengaruhi status trip.
4. Dashboard performa dibangun setelah data trip stabil, agar tidak perlu dihitung ulang.

---

## 14. Batasan MVP

Hal berikut sengaja tidak masuk tahap 1 agar fokus:
- Notifikasi otomatis (email dan WhatsApp). Peringatan cukup lewat dashboard dulu.
- Geofence berbentuk poligon. Pakai lingkaran.
- Integrasi ke sistem klien atau ERP.
- Ekspor terjadwal. Ekspor manual dulu.
- Multi-bahasa. Hanya Bahasa Indonesia.
- Mode gelap sebagai pilihan utama. Light mode dulu, dark mode dikerjakan jika ada kebutuhan.

---

## 15. Pertanyaan Terbuka

Pertanyaan ini perlu dijawab sebelum PRD dikunci versinya.

1. Nama produk final dan apakah akan ada white-label sejak awal?
2. Berapa jumlah armada dan tenant pada pilot pertama?
3. Apakah tenko berlaku per trip atau per shift untuk klien pilot?
4. Siapa pemilik keputusan untuk trip yang ditahan, dan berapa batas waktunya?
5. Apakah ada klien yang meminta pelaporan CO2 dengan metodologi resmi sejak awal?
6. Apakah ada kebutuhan integrasi dengan Odoo di tahap awal, atau cukup terpisah?
7. Model harga: per armada, per tenant, atau per fitur?
8. Siapa yang bertanggung jawab atas dukungan pelanggan dan berapa jam dukungannya?

---

## 16. Lampiran Terkait

| Dokumen | Lokasi | Fungsi |
|---|---|---|
| Glossary | `01-product/glossary.md` | Definisi istilah domain |
| Domain rules | `01-product/domain-rules.md` | Aturan bisnis dan rumus |
| Desain | `02-design/DESIGN.md` | Arah visual dan komponen |
| Arsitektur | `03-architecture/` | Diagram sistem dan ADR |
| Data | `04-data/` | ERD, schema, retensi |
| API | `05-api/` | OpenAPI dan kontrak Android |
| Keamanan | `06-security/` | Baseline, RBAC, privacy |
| Workflow | `07-workflow/` | Proses pengembangan |
| Operasional | `08-ops/` | Test plan, infra, SLA |

---

## 17. Riwayat Perubahan

| Versi | Tanggal | Perubahan | Penulis |
|---|---|---|---|
| 0.1 | 09 Des 2026 | Draft awal | [TBD] |
