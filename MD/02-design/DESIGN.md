# Desain UI/UX: Fleet Monitoring SaaS

Dokumen ini adalah acuan desain sebelum dan saat membuat mockup di Figma. Isinya berupa arah visual, sistem warna, tipografi, komponen, dan daftar layar yang perlu dibuat. Dokumen ini bisa berubah seiring validasi ke pengguna.

---

## 1. Ringkasan

- **Produk**: SaaS monitoring armada (liveview GPS, riwayat perjalanan, leadtime, eco driving, CO2, dan checksheet tenko).
- **Pengguna utama**: dispatcher, admin operasional, petugas tenko, dan manajemen klien.
- **Pengguna sekunder**: driver (lewat app Android, hanya untuk fungsi terbatas).
- **Konteks pemakaian**: layar besar di kantor (monitor dashboard), tablet atau HP di tempat tenko, dan kadang di lapangan.
- **Arah visual**: *operational minimalism*. Tampilan bersih dan tenang seperti aplikasi enterprise modern, dengan kepadatan data yang tinggi tapi tetap mudah dipindai.

## 2. Prinsip Desain

1. **Data dulu, dekorasi kemudian.** Angka, status, dan peta adalah pusat perhatian. Hindari ilustrasi besar atau gradasi mencolok di area kerja.
2. **Status harus bisa dibaca dalam sekejap.** Dispatcher sering melihat dashboard sambil melakukan hal lain. Ontime, delay, pelanggaran, dan tenko belum selesai harus langsung terlihat.
3. **Konsisten antar modul.** Liveview, leadtime, eco driving, dan tenko memakai pola filter, tabel, dan kartu yang sama, supaya pengguna tidak perlu belajar ulang.
4. **Warna punya makna, bukan hiasan.** Warna semantik hanya dipakai untuk status. Warna brand dipakai terbatas untuk aksi dan navigasi.
5. **Jujur soal akurasi.** Data estimasi (misalnya eco driving dari smartphone atau CO2 berbasis estimasi) diberi label yang jelas, bukan disamarkan.
6. **Mobile-aware untuk tenko.** Form tenko harus nyaman di tablet dan HP, dengan target sentuh minimal 44 px.

## 3. Sistem Warna

### Warna dasar (netral)
| Token | Light mode | Dark mode | Penggunaan |
|---|---|---|---|
| `bg-app` | #F5F7FA | #0F1419 | Latar belakang halaman |
| `bg-surface` | #FFFFFF | #1A2028 | Kartu, panel, tabel |
| `bg-muted` | #EEF1F5 | #232B35 | Header tabel, area sekunder |
| `border` | #DDE3EA | #2E3945 | Garis pemisah |
| `text-primary` | #1A2433 | #E8EDF3 | Teks utama |
| `text-secondary` | #5B6778 | #9AA6B5 | Label, metadata |

### Warna brand
- **Primary**: biru kehijauan tua, misalnya #0F6E7A. Dipakai untuk tombol utama, item navigasi aktif, dan fokus input.
- **Primary hover/pressed**: satu tingkat lebih gelap.
- Hindari lebih dari satu warna aksen utama.

### Warna status (semantik, wajib konsisten)
| Status | Warna | Contoh pemakaian |
|---|---|---|
| Ontime / Aman / Selesai | Hijau #1E8E5A | Leadtime tepat waktu, tenko lolos |
| Delay / Peringatan | Kuning-oranye #D98E04 | Keterlambatan ringan, eco driving sedang |
| Pelanggaran / Kritis / Gagal | Merah #C43D3D | Tenko tidak lolos, overspeed berat |
| Informasi / Sedang berjalan | Biru #2F6FD6 | Trip berjalan, sinkronisasi |
| Belum dimulai / Tidak aktif | Abu-abu #8A94A3 | Trip belum mulai, armada offline |

Setiap status wajib punya **teks atau ikon pendukung**, tidak hanya warna. Ini penting untuk aksesibilitas dan untuk layar yang kurang terang.

### Warna chart
Gunakan palet terbatas (maksimal 5 seri) dengan kontras cukup. Untuk CO2 dan eco driving, hindari menggunakan merah dan hijau sebagai satu-satunya pembeda karena bermasalah bagi pengguna buta warna.

## 4. Tipografi

- **Font utama**: Inter atau Plus Jakarta Sans. Keduanya bersih, mudah dibaca di angka, dan mendukung tampilan padat.
- **Angka tabel dan KPI**: gunakan tabular numerals (fitur `tnum`) agar kolom angka rata.
- **Skala**:
  - Judul halaman: 24 px, semibold
  - Judul kartu: 16 px, semibold
  - Teks isi: 14 px, regular
  - Label dan metadata: 12 px, medium
  - Angka KPI besar: 32 px, semibold
- **Tinggi baris** minimal 1.5 untuk teks isi.

## 5. Layout dan Grid

- **Desktop**: sidebar kiri 240 px (bisa diciutkan ke 72 px), area konten fluid, padding 24 px.
- **Tablet**: sidebar menjadi ikon atau drawer.
- **Mobile (form tenko)**: navigasi bawah atau tanpa navigasi, satu kolom penuh.
- **Grid dashboard**: 12 kolom, gap 16 px. KPI di baris atas, chart dan tabel di bawahnya.
- **Spacing**: kelipatan 4 (4, 8, 12, 16, 24, 32, 48).
- **Radius**: 8 px untuk kartu dan input, 6 px untuk tombol dan badge. Jangan terlalu bulat.
- **Elevasi**: cukup border tipis. Shadow hanya untuk dropdown, modal, dan popover.

## 6. Komponen Inti

Buat komponen ini di Figma sebagai library sebelum membuat layar.

- **Button**: primary, secondary, ghost, destructive. Ukuran S, M, L. State default, hover, pressed, focus, disabled, loading.
- **Input dan select**: dengan label di atas, helper text, dan state error.
- **Date range picker**: wajib ada, karena hampir semua laporan berbasis rentang tanggal. Sertakan preset (hari ini, 7 hari, bulan ini).
- **Filter bar**: pencarian, dropdown kendaraan, driver, rute, dan status, dengan chip filter aktif yang bisa dihapus.
- **KPI card**: judul, angka utama, perbandingan periode (naik atau turun), dan indikator status.
- **Tabel data**: header sticky, sort, pagination, kolom yang bisa diatur, dan baris yang bisa diklik untuk detail. Padat tapi tidak sesak (tinggi baris 40 hingga 48 px).
- **Badge status**: dengan ikon, teks, dan warna semantik.
- **Chart card**: judul, subjudul (satuan dan periode), area chart, dan legenda yang bisa di-toggle.
- **Map panel**: kontrol zoom, legend marker, popup info kendaraan (plat, driver, kecepatan, status, waktu update terakhir).
- **Timeline trip (journal)**: vertikal, dengan titik checkpoint, waktu aktual vs target, dan durasi antar titik.
- **Stepper dan form tenko**: langkah atau bagian yang jelas, dengan progres.
- **Toast dan alert**: untuk konfirmasi dan error.
- **Empty state**: ilustrasi sederhana dan teks yang memberi langkah berikutnya.
- **Skeleton loader**: untuk tabel dan chart saat data dimuat.

## 7. Daftar Layar Prioritas

Kerjakan urut sesuai prioritas MVP.

### Tahap 1: Inti monitoring
1. **Login dan pemilihan tenant** (jika pengguna punya akses ke lebih dari satu klien).
2. **Dashboard utama**: KPI ringkas (armada aktif, ontime, delay, pelanggaran hari ini, tenko belum selesai), peta ringkas, dan daftar trip berjalan.
3. **Liveview**: peta penuh dengan daftar armada di sisi kiri, filter, dan panel detail saat kendaraan dipilih. Update posisi harus terlihat halus, tanpa kedip.
4. **Riwayat perjalanan**: pilih kendaraan dan tanggal, tampilkan jejak rute di peta, dan ringkasan jarak, durasi, serta kecepatan rata-rata.
5. **Journal trip**: timeline checkpoint per trip, dengan status tiap titik dan selisih waktu terhadap target.
6. **Ringkasan trip/ritase**: tabel dengan filter dan sort, dengan akses ke detail journal.
7. **Form tenko (input petugas)**: pilih driver, isi item checksheet sesuai template, simpan hasil, dan lihat status tenko.

### Tahap 2: Performa dan analitik
8. **Dashboard leadtime**: persentase ontime vs delay, tren harian, dan breakdown per customer, rute, atau driver. Standar leadtime per customer ditampilkan sebagai referensi.
9. **Dashboard eco driving**: ringkasan pelanggaran per driver dan per kendaraan, tren, dan jenis pelanggaran (akselerasi, pengereman, tikungan, kecepatan). Beri label "estimasi smartphone" di area ini.
10. **Riwayat pelanggaran eco driving**: tabel detail dengan lokasi di peta dan waktu kejadian.
11. **Dashboard CO2**: total emisi, emisi per km, dan tren, dengan keterangan metode perhitungan dan faktor emisi.
12. **Dashboard kepatuhan tenko**: persentase tenko tepat waktu, tenko yang terlewat, dan tren hasil abnormal.

### Tahap 3: Pengaturan
13. **Pengaturan leadtime**: standar per customer, dibuat sebagai konfigurasi.
14. **Template checksheet tenko**: item, tipe input, nilai standar, dan aturan hasil.
15. **Manajemen pengguna dan role**: admin klien, dispatcher, petugas tenko, dan viewer.
16. **Manajemen armada dan driver**.

### Layar pendukung (Android, driver)
- Login, status trip (mulai dan selesai), indikator GPS aktif, dan antrean data yang belum terkirim.
- Desain app driver dibuat sangat sederhana. Fokusnya hanya pada tombol mulai dan selesai, serta status pengiriman.

## 8. Pola Penting

- **Empty state**: tiap halaman yang bisa kosong harus punya pesan dan langkah berikutnya. Contoh: "Belum ada trip hari ini. Lihat trip terjadwal."
- **Loading**: gunakan skeleton, bukan spinner di tengah layar kosong.
- **Error**: jelaskan apa yang terjadi dan apa yang bisa dilakukan. Jangan hanya menulis "Terjadi kesalahan".
- **Offline dan data tertunda**: tampilkan indikator jelas, misalnya "Data terakhir diperbarui 5 menit lalu", dan tanda untuk data yang belum tersinkron.
- **Waktu update**: setiap data real-time wajib menampilkan waktu terakhir diperbarui.
- **Konfirmasi aksi destruktif**: hapus, batalkan, atau ubah hasil tenko harus meminta konfirmasi dan mencatat siapa yang mengubah.
- **Hasil tenko tidak bisa ditimpa**: tampilkan sebagai riwayat, dengan opsi koreksi yang mencatat alasan.
- **Label estimasi**: untuk eco driving dan CO2 dari smartphone, gunakan label konsisten, misalnya "Estimasi".

## 9. Bahasa dan Penulisan

- Bahasa Indonesia untuk seluruh antarmuka. Istilah teknis yang umum di industri (ontime, delay, leadtime, tenko, ritase) boleh tetap dipakai.
- Kalimat pendek dan langsung. Hindari kata kerja pasif yang berbelit.
- Format angka: pemisah ribuan titik (1.250 km), desimal koma (12,5 km), dan tanggal `09 Des 2026`.
- Zona waktu: WIB, ditampilkan jelas di riwayat dan laporan.

## 10. Aksesibilitas

- Kontras teks minimal 4.5:1 untuk teks normal dan 3:1 untuk teks besar.
- Status tidak hanya dibedakan dengan warna.
- Target sentuh minimal 44 px pada tablet dan HP.
- Fokus keyboard terlihat jelas di seluruh elemen interaktif.
- Form tenko harus bisa diisi tanpa hover.

## 11. Struktur File Figma

Susun file Figma dengan struktur berikut:

- **Cover**: nama produk, versi, dan tanggal.
- **Foundations**: warna, tipografi, grid, ikon, dan spacing.
- **Components**: library komponen dengan variant dan state.
- **Patterns**: empty, loading, error, filter, dan pola tabel.
- **Screens - Monitoring**: liveview, dashboard utama, riwayat, journal, ringkasan trip.
- **Screens - Performance**: leadtime, eco driving, CO2, dan kepatuhan tenko.
- **Screens - Tenko**: form input dan hasil.
- **Screens - Settings**.
- **Screens - Driver App (Android)**.
- **Prototype**: alur utama (login, dashboard, liveview, tenko).

**Konvensi penamaan layer dan komponen**:
- Komponen: `Button/Primary/M/Default`, `Badge/Status/Ontime`
- Frame layar: `[Modul]/[Nama Layar]/[Varian]`, contoh `Monitoring/Liveview/Desktop`
- Gunakan Auto Layout di semua komponen agar mudah diadaptasi.
- Gunakan variables atau styles untuk warna dan teks, jangan nilai hardcode.

## 12. Rekomendasi Proses

1. Buat foundations dan komponen inti dulu (warna, tipografi, button, input, tabel, badge, KPI card).
2. Desain layar Tahap 1, lalu uji dengan dispatcher atau petugas tenko yang sebenarnya.
3. Revisi berdasarkan feedback, baru lanjut ke Tahap 2.
4. Buat prototype untuk alur tenko dan liveview, karena dua alur ini paling sering diuji.

## 13. Pertanyaan Terbuka

Jawab hal berikut sebelum desain final:

- Apakah klien ingin dashboard dengan brand sendiri (white-label), atau cukup brand produk?
- Apakah ada kebutuhan mode gelap untuk dashboard di ruang kontrol?
- Berapa banyak armada yang biasanya tampil di liveview sekaligus? Ini memengaruhi desain clustering marker.
- Apakah petugas tenko perlu tanda tangan digital atau cukup centang?
- Bahasa: apakah ada klien yang butuh Inggris?
