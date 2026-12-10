# Domain Rules: Fleet Monitoring SaaS

Dokumen ini berisi aturan bisnis yang menjadi dasar perhitungan di sistem: ontime, delay, leadtime, eco driving, CO2, tenko, dan status trip.

**Cara membaca dokumen ini**

- **[Default]** adalah nilai awal yang saya usulkan. Nilai ini belum tentu sesuai dengan kondisi lapangan dan perlu dikonfirmasi.
- **[Konfigurasi]** berarti nilai dibuat bisa diubah per klien lewat pengaturan, bukan ditulis tetap di kode.
- **[Perlu konfirmasi]** berarti keputusan ini membutuhkan masukan dari pengguna atau klien sebelum dikunci.

Seluruh nilai di sini harus dianggap sebagai titik awal. Validasi dengan data nyata setelah beberapa minggu pemakaian.

---

## 1. Entitas Inti dan Definisinya

| Istilah | Definisi |
|---|---|
| **Tenant** | Satu perusahaan klien. Data antar tenant tidak pernah boleh saling terlihat. |
| **Armada (vehicle)** | Kendaraan yang dimonitor. Diidentifikasi dengan nomor polisi dan ID internal. |
| **Driver** | Orang yang mengemudikan armada pada suatu trip. Satu driver bisa berpindah armada. |
| **Perangkat** | Smartphone driver untuk tahap merintis. Setiap perangkat terikat ke satu driver aktif. |
| **Trip** | Satu perjalanan dari titik awal ke titik akhir, yang dimulai dan diselesaikan secara eksplisit. |
| **Ritase** | Satu siklus pengiriman dalam trip, biasanya dari muat sampai bongkar. Satu trip bisa berisi lebih dari satu ritase. |
| **Checkpoint** | Titik lokasi yang punya waktu target, biasanya muat, bongkar, atau titik transit. |
| **Geofence** | Area lingkaran di sekitar checkpoint. Dipakai untuk mendeteksi kedatangan dan keberangkatan. |
| **Customer** | Pihak yang memesan pengiriman. Punya standar leadtime sendiri. |
| **Leadtime** | Durasi dari titik awal sampai titik tujuan sesuai standar customer. |

---

## 2. Status Trip

Trip memiliki siklus status yang jelas. Transisi hanya boleh terjadi dalam urutan berikut.

```
DIJADWALKAN → TENKO_OK → BERANGKAT → DI_TUJUAN → SELESAI
                  ↓ (tenko gagal)
              DITAHAN
```

| Status | Arti | Pemicu |
|---|---|---|
| **Dijadwalkan** | Trip sudah dibuat, belum ada tenko | Dibuat oleh dispatcher |
| **Tenko OK** | Driver sudah lolos tenko yang berlaku | Hasil tenko sesuai standar |
| **Ditahan** | Tenko tidak lolos atau kedaluwarsa, trip tidak boleh jalan | Hasil tenko abnormal atau tenko belum dilakukan |
| **Berangkat** | Trip dimulai, tracking aktif | Driver atau dispatcher memulai trip, dan tenko masih berlaku |
| **Di tujuan** | Armada masuk geofence checkpoint akhir | Deteksi geofence |
| **Selesai** | Trip ditutup dan ringkasan dihitung | Penutupan manual atau otomatis setelah checkpoint akhir |

**Aturan**
- Trip tidak boleh berstatus **Berangkat** tanpa tenko yang masih berlaku. Jika tenko kedaluwarsa saat trip berjalan, sistem memberi peringatan ke dispatcher, bukan menghentikan tracking.
- Trip yang belum selesai sampai akhir hari (WIB) ditandai **Tidak selesai** dan masuk daftar tinjauan. Tidak dihitung ontime atau delay sebelum diperiksa.

---

## 3. Ontime dan Delay

**Definisi**
- **Ontime**: waktu aktual kedatangan di checkpoint berada dalam toleransi terhadap waktu target.
- **Delay**: waktu aktual melewati batas toleransi.
- **Early**: waktu aktual lebih awal dari target. Ini bukan delay. Dihitung sebagai ontime, tetapi dicatat terpisah untuk analisis.

**Rumus**

```
selisih_menit = waktu_aktual - waktu_target
ontime  jika  selisih_menit <= toleransi_menit
delay   jika  selisih_menit >  toleransi_menit
```

**Aturan**
- **Toleransi** [Konfigurasi]: default 15 menit. Bisa dibuat per customer atau per checkpoint.
- **Waktu aktual kedatangan** adalah saat pertama kali armada masuk geofence checkpoint dan tetap berada di dalamnya minimal 60 detik. Ini mencegah deteksi palsu saat armada hanya melintas.
- **Waktu aktual keberangkatan** adalah saat armada keluar geofence checkpoint sebelumnya dan bergerak menuju checkpoint berikutnya.
- Jika deteksi geofence gagal (misalnya GPS mati di lokasi), status checkpoint menjadi **Perlu input manual**, bukan otomatis ontime atau delay.
- Keterlambatan yang disebabkan faktor di luar kendali (contoh: menunggu antrean gudang) dapat dicatat sebagai **alasan delay** dengan kategori. Kategori ini [Konfigurasi].

---

## 4. Leadtime

**Definisi**
Leadtime adalah durasi dari checkpoint awal sampai checkpoint tujuan.

```
leadtime_aktual = waktu_tiba_tujuan - waktu_berangkat_awal
leadtime_standar = nilai standar dari konfigurasi customer
selisih = leadtime_aktual - leadtime_standar
```

**Aturan**
- Standar leadtime [Konfigurasi] per customer, dan bisa dibuat per rute (pasangan checkpoint awal dan tujuan).
- Status ontime atau delay untuk leadtime mengikuti aturan toleransi di bagian 3, dengan toleransi leadtime [Konfigurasi].
- Waktu istirahat yang sudah terdaftar (misalnya istirahat wajib pengemudi) dapat dikurangkan dari leadtime aktual jika customer menyetujuinya. Ini [Perlu konfirmasi].
- Leadtime dihitung hanya dari trip berstatus **Selesai**.

**Contoh konfigurasi**
```
customer: PT Contoh
rute: Gudang A → Toko B
leadtime_standar: 4 jam
toleransi: 15 menit
```

---

## 5. Eco Driving

### 5.1 Jenis event

| Event | Deteksi | Default threshold [Konfigurasi] |
|---|---|---|
| **Akselerasi berlebih** | Kenaikan kecepatan dalam periode singkat | Lebih dari 0,25 g setara sekitar 8 km/jam per detik |
| **Pengereman mendadak** | Penurunan kecepatan dalam periode singkat | Lebih dari 0,35 g setara sekitar 11 km/jam per detik |
| **Tikungan tajam** | Perubahan arah dengan kecepatan tinggi | Kecepatan dan sudut belokan melewati nilai batas, dihitung dari sensor atau perubahan heading GPS |
| **Melebihi batas kecepatan** | Kecepatan melewati batas | Batas kecepatan per jalan (jika ada data), atau nilai default per klien |
| **Idle berlebih** | Mesin hidup tanpa pergerakan | Lebih dari 5 menit diam dengan status kontak menyala (perlu data dari perangkat dedicated) |

### 5.2 Aturan pendeteksian untuk smartphone

Karena data dari smartphone berisik, aturan berikut wajib diterapkan:

- **Filter akurasi**: titik GPS dengan akurasi di atas 50 meter dibuang.
- **Smoothing kecepatan**: kecepatan dihitung dengan rata-rata bergerak (misalnya 3 titik) sebelum dinilai.
- **Durasi minimal**: event hanya tercatat jika kondisi bertahan minimal 2 detik. Ini menghindari lonjakan sesaat.
- **Deduplikasi**: event yang terjadi dalam 10 detik dengan jenis sama digabung menjadi satu.
- **Label sumber**: setiap event menyimpan sumber data (`smartphone` atau `dedicated`). Dashboard menampilkan label "Estimasi" jika sumbernya smartphone.

### 5.3 Ringkasan eco driving

- **Skor per trip** [Default]: 100 dikurangi bobot setiap event, dengan batas minimal 0. Bobot awal: akselerasi 1, pengereman 2, tikungan 2, kecepatan 3 per menit pelanggaran. Bobot ini perlu dikalibrasi.
- **Pelanggaran per 100 km** sebagai pembanding antar driver dengan rute berbeda. Lebih adil daripada jumlah mentah.

---

## 6. CO2

**Rumus dasar**

```
bahan_bakar_liter = jarak_km / konsumsi_km_per_liter
co2_kg = bahan_bakar_liter × faktor_emisi_kg_per_liter
```

**Nilai default** [Konfigurasi]

| Parameter | Nilai awal | Keterangan |
|---|---|---|
| Faktor emisi solar | 2,68 kg CO2 per liter | Nilai umum yang dipakai di banyak metodologi. Verifikasi dengan standar yang dipilih. |
| Konsumsi BBM | 4 km per liter | Placeholder untuk truk. Harus diganti per jenis kendaraan. |
| Jarak | Dari GPS trip | Dihitung dari titik yang sudah difilter. |

**Aturan**
- Hasil CO2 dari smartphone adalah **estimasi**. Tampilkan label dan metode perhitungan di dashboard.
- Konsumsi BBM per kendaraan bisa diisi manual dan diperbarui. Jika data konsumsi aktual tersedia, gunakan nilai aktual, bukan default.
- Kalau klien memerlukan pelaporan resmi, metodologi harus disepakati dulu. GLEC Framework bisa menjadi acuan. [Perlu konfirmasi]
- Simpan faktor dan konsumsi yang dipakai di setiap perhitungan. Dengan begitu hasil lama tetap bisa dijelaskan walau konfigurasi berubah.

---

## 7. Tenko

**Aturan dasar**
- Tenko dilakukan di kantor **sebelum** driver berangkat.
- Tenko diisi oleh petugas tenko atas nama driver, dan driver mengonfirmasi.
- Setiap sesi tenko terikat ke satu driver dan satu tanggal.

**Masa berlaku** [Konfigurasi]
- Default: berlaku sampai akhir hari kerja yang sama (00.00 WIB berikutnya) dan hanya untuk satu trip pertama hari itu. [Perlu konfirmasi]
- Jika driver berangkat lebih dari satu kali dalam sehari, tenko berlaku untuk seluruh shift jika klien menyetujuinya.

**Hasil**
Setiap item checksheet memiliki salah satu hasil berikut:

| Hasil | Arti | Dampak ke trip |
|---|---|---|
| **Normal** | Sesuai standar | Tidak ada dampak |
| **Perhatian** | Di luar standar ringan | Trip boleh jalan, supervisor diberi notifikasi |
| **Abnormal** | Di luar standar yang membahayakan | Trip ditahan, butuh keputusan supervisor atau tim HSE |

**Contoh aturan awal** [Konfigurasi, Perlu konfirmasi dengan HSE klien]
- Tensi sistolik di atas 140 atau diastolik di atas 90: Perhatian.
- Tensi sistolik di atas 160 atau diastolik di atas 100: Abnormal.
- Hasil alkohol positif: Abnormal, trip ditahan.
- Item kelayakan kendaraan tidak lolos: Abnormal untuk armada, bukan driver.

**Aturan sistem**
- Hasil tenko **tidak boleh ditimpa**. Koreksi dibuat sebagai revisi baru yang mencatat siapa yang mengubah, kapan, dan alasannya.
- Keputusan supervisor untuk trip yang ditahan dicatat sebagai record terpisah dengan alasan.
- Tenko yang tidak dilakukan sebelum berangkat dicatat sebagai **Terlewat**, bukan dihapus.

---

## 8. Data GPS dan Kualitas Data

**Interval pengiriman titik**
- Saat bergerak: setiap 5 sampai 10 detik. Default 10 detik.
- Saat diam: setiap 60 detik atau saat ada perubahan lokasi lebih dari 50 meter.

**Filter kualitas**
- Titik dengan akurasi di atas 50 meter dibuang dari perhitungan, tetapi tetap disimpan sebagai data mentah.
- Titik yang melompat lebih dari 500 meter dalam 5 detik dianggap tidak valid.
- Kecepatan di atas 150 km/jam dianggap tidak valid untuk truk dan ditandai.

**Data tertunda (offline)**
- Titik yang dikirim terlambat tetap diproses, tetapi ditandai sebagai `delayed_upload`.
- Perhitungan ontime, leadtime, dan eco driving tetap menggunakan timestamp perangkat (waktu kejadian), bukan waktu sampai di server.
- Setiap titik memiliki idempotency key agar tidak terhitung dua kali.

**Waktu**
- Penyimpanan: UTC.
- Tampilan dan laporan: WIB, kecuali klien meminta zona lain.

**Retensi** [Perlu konfirmasi]
- Titik GPS mentah: 6 bulan, lalu dirangkum.
- Ringkasan trip, leadtime, dan event: sesuai kebutuhan klien, minimal 2 tahun.
- Hasil tenko: sesuai kebijakan klien dan regulasi, tidak dihapus sebelum masa retensi habis.

---

## 9. Geofence

- **Radius default** [Konfigurasi]: 150 meter untuk gudang dan toko, 300 meter untuk area luas seperti pelabuhan atau pabrik.
- Radius tidak boleh terlalu kecil karena noise GPS smartphone. Radius di bawah 100 meter perlu dihindari.
- Geofence bisa berbentuk poligon untuk area yang tidak bundar. Ini opsi lanjutan.
- Saat dua geofence berdekatan, sistem memakai checkpoint yang sesuai dengan rute trip, bukan yang terdekat saja.

---

## 10. Hak Akses (ringkas)

Detail lengkap ada di dokumen security. Aturan domain yang penting:

- Dispatcher hanya melihat armada dan trip dalam tenant-nya.
- Petugas tenko hanya bisa mengisi dan melihat tenko, tidak bisa mengubah konfigurasi.
- Hanya admin klien yang bisa mengubah standar leadtime dan template tenko.
- Driver hanya melihat trip dan status miliknya.
- Setiap perubahan konfigurasi dan hasil tenko wajib tercatat di audit log.

---

## 11. Pertanyaan Terbuka untuk Dijawab

1. Berapa toleransi ontime yang umum dipakai klien kamu? 15 menit sudah sesuai atau perlu berbeda?
2. Apakah waktu istirahat wajib pengemudi boleh dikurangkan dari leadtime?
3. Apakah tenko berlaku per trip atau per shift?
4. Siapa yang berwenang memutuskan trip yang ditahan, dan berapa lama batas waktu keputusannya?
5. Apakah ada standar CO2 tertentu yang diminta klien?
6. Berapa konsumsi BBM rata-rata armada yang bisa dijadikan acuan awal?
7. Apakah ada batas kecepatan resmi yang harus dipakai, atau cukup batas per klien?
8. Berapa lama data GPS mentah perlu disimpan?

---

## Catatan

Dokumen ini disusun dari pemahaman umum industri logistik dan praktik telematics. Nilai ambang batas dan rumus perlu divalidasi dengan data nyata dan, untuk tenko serta CO2, dengan pihak HSE atau sustainability dari klien. Jangan memasukkan SOP internal atau dokumen tempat kerja ke dokumen ini.
