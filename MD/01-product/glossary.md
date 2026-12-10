# Glossary

Istilah ini dipakai secara konsisten di seluruh dokumen dan kode. Jika ada istilah yang berbeda di lapangan, tambahkan di sini sebelum dipakai di kode.

## Istilah domain

| Istilah | Definisi |
|---|---|
| Tenant | Satu perusahaan klien. Data antar tenant tidak boleh saling terlihat. |
| Armada | Kendaraan yang dimonitor. Diidentifikasi dengan nomor polisi dan ID internal. |
| Driver | Orang yang mengemudikan armada pada suatu trip. |
| Perangkat | Smartphone driver (tahap merintis) atau perangkat GPS dedicated (tahap lanjut). |
| Trip | Satu perjalanan dari titik awal ke titik akhir, dimulai dan diselesaikan secara eksplisit. |
| Ritase | Satu siklus pengiriman di dalam trip, biasanya muat sampai bongkar. |
| Checkpoint | Titik lokasi dengan waktu target, misalnya muat, bongkar, atau transit. |
| Geofence | Area di sekitar checkpoint untuk mendeteksi kedatangan dan keberangkatan. |
| Customer | Pihak pemesan pengiriman yang punya standar leadtime sendiri. |
| Leadtime | Durasi dari checkpoint awal sampai checkpoint tujuan sesuai standar customer. |
| Ontime | Waktu aktual berada dalam toleransi terhadap waktu target. |
| Delay | Waktu aktual melewati batas toleransi. |
| Early | Waktu aktual lebih awal dari target. Dihitung sebagai ontime, dicatat terpisah. |
| Toleransi | Selisih menit yang masih dianggap ontime. Default 15 menit. |
| Tenko | Pemeriksaan kesehatan dan kelayakan driver sebelum berangkat, dilakukan di kantor. |
| Petugas tenko | Pengguna yang mengisi checksheet tenko atas nama driver. |
| Checksheet | Daftar item pemeriksaan tenko beserta tipe input dan aturan hasil. |
| Hasil Normal | Hasil pemeriksaan sesuai standar. Tidak memengaruhi trip. |
| Hasil Perhatian | Di luar standar ringan. Trip boleh jalan, supervisor diberi notifikasi. |
| Hasil Abnormal | Di luar standar yang membahayakan. Trip ditahan sampai ada keputusan. |
| Trip ditahan | Trip yang tidak boleh berangkat karena tenko tidak lolos atau belum ada. |
| Eco driving | Penilaian cara berkendara: akselerasi, pengereman, tikungan, dan kecepatan. |
| Event eco driving | Satu kejadian pelanggaran yang terdeteksi dari data GPS atau sensor. |
| Estimasi | Label untuk data yang berasal dari smartphone atau perhitungan tidak terukur langsung. |
| Emisi CO2 | Jumlah karbon dioksida dari bahan bakar, dihitung dari jarak, konsumsi, dan faktor emisi. |
| Faktor emisi | Nilai kg CO2 per liter bahan bakar. |
| Konsumsi BBM | Jarak yang bisa ditempuh per liter, dalam km per liter. |

## Istilah teknis

| Istilah | Definisi |
|---|---|
| Control plane | Database pusat yang memetakan tenant ke database dan konfigurasinya. |
| Tenant database | Database terpisah milik satu tenant, berisi data operasionalnya. |
| Ingestion | Proses menerima data titik GPS dari perangkat ke server. |
| Idempotency key | Kunci unik per titik atau batch agar data yang dikirim ulang tidak tercatat dua kali. |
| Foreground service | Layanan Android yang tetap berjalan saat app tidak terlihat, dengan notifikasi aktif. |
| Geofence event | Kejadian masuk atau keluar geofence yang dihasilkan dari titik GPS. |
| RBAC | Role-Based Access Control, pembatasan akses berdasarkan peran pengguna. |
| Audit log | Catatan perubahan yang tidak bisa diubah atau dihapus. |
| Delayed upload | Titik yang dikirim setelah waktu kejadiannya, karena offline. |
| RPO | Recovery Point Objective, jumlah data maksimal yang boleh hilang saat pemulihan. |
| RTO | Recovery Time Objective, waktu maksimal untuk memulihkan layanan. |
| UTC dan WIB | Penyimpanan waktu memakai UTC, tampilan memakai WIB. |
| ADR | Architecture Decision Record, catatan keputusan arsitektur. |
