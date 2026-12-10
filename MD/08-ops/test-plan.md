# Test Plan

## 1. Tujuan
Memastikan perhitungan bisnis benar, data tidak bocor antar tenant, dan alur utama berjalan di lapangan.

## 2. Lingkup
- Logika bisnis: ontime, leadtime, eco driving, CO2, status trip, dan tenko.
- API dan ingestion GPS.
- Web app: dashboard, liveview, form tenko.
- App Android: tracking, buffer offline, pengiriman batch.
- Keamanan: RBAC, isolasi tenant, dan audit log.

## 3. Jenis pengujian

| Jenis | Cakupan | Alat | Kapan dijalankan |
|---|---|---|---|
| Unit test | Rumus dan aturan bisnis | Jest atau Vitest, JUnit | Setiap commit |
| Integration test | Endpoint, database, worker | Jest dengan database uji | Setiap PR |
| Contract test | OpenAPI dan kontrak Android | Schemathesis atau Pact | Setiap PR yang mengubah kontrak |
| E2E test | Alur tenko, trip, liveview | Playwright | Setiap merge ke main |
| Android test | Foreground service, buffer, retry | Espresso, Robolectric | Setiap PR Android |
| Load test | Ingestion dan liveview | k6 | Sebelum rilis dan setiap ada perubahan besar |
| Keamanan | RBAC, isolasi tenant, SAST, SCA | Semgrep, OWASP ZAP, Trivy | Setiap PR dan sebelum rilis |
| Uji pengguna | Alur nyata dengan dispatcher dan petugas tenko | Sesi langsung | Sebelum M3 |

## 4. Fokus pengujian bisnis

### 4.1 Ontime dan leadtime
- Kedatangan tepat di batas toleransi: ONTIME.
- Kedatangan satu menit setelah batas: DELAY.
- Kedatangan lebih awal: EARLY, dihitung ONTIME.
- Armada hanya lewat geofence kurang dari 60 detik: tidak dihitung sebagai kedatangan.
- GPS mati di checkpoint: status PERLU_INPUT.
- Perubahan standar leadtime tidak mengubah trip yang sudah dibuat.

### 4.2 Eco driving
- Akselerasi di bawah threshold: tidak tercatat.
- Akselerasi di atas threshold selama kurang dari 2 detik: tidak tercatat.
- Dua event jenis sama dalam 10 detik: digabung.
- Titik dengan akurasi di atas 50 meter: dibuang dari perhitungan.
- Perubahan threshold tidak mengubah event lama.

### 4.3 CO2
- Hasil sama dengan rumus pada `domain-rules.md` untuk data uji tetap.
- Hasil menyimpan faktor dan konsumsi yang dipakai.
- Label estimasi muncul untuk sumber smartphone.

### 4.4 Tenko
- Hasil dinilai sesuai template: Normal, Perhatian, Abnormal.
- Trip tidak bisa berangkat tanpa tenko yang berlaku.
- Tenko yang kedaluwarsa saat trip berjalan memicu peringatan, bukan penghentian tracking.
- Revisi tidak menimpa data asli.
- Petugas tenko tidak bisa mengubah template.

### 4.5 Ingestion
- Batch yang dikirim ulang tidak menghasilkan data ganda.
- Titik offline diproses dengan waktu kejadian yang benar.
- Batch melebihi 500 titik ditolak dengan `400`.
- Titik dengan kode penolakan tercatat dengan alasan yang benar.

## 5. Uji isolasi tenant
- Token tenant A tidak bisa membaca endpoint tenant B, dengan ID tenant B di path, query, atau body.
- Pengujian ini wajib lolos di setiap rilis dan diberi tanda sebagai pengujian kritis.

## 6. Data uji
- Set data dummy dengan rute, checkpoint, dan driver fiktif.
- Simulator GPS untuk menghasilkan jejak perjalanan, termasuk skenario offline dan lompatan.
- Tidak menggunakan data nyata klien atau dokumen internal tempat kerja.

## 7. Kriteria lulus
- Unit dan integration test lulus 100 persen untuk modul bisnis.
- Tidak ada cacat kritis atau tinggi yang terbuka saat rilis.
- Load test: ingestion 20.000 titik per menit tanpa error di atas 0,5 persen.
- Latensi liveview memenuhi NFR-002 di staging.

## 8. Pelaporan cacat
- Cacat dicatat dengan langkah reproduksi, hasil yang diharapkan, dan hasil nyata.
- Tingkat keparahan: kritis (data salah atau bocor), tinggi (alur utama gagal), sedang, rendah.
