# Security Baseline

Dokumen ini adalah kontrol keamanan minimum yang wajib dipenuhi sebelum rilis ke klien pertama.

## 1. Autentikasi
- Login memakai Keycloak atau Supabase Auth dengan password yang di-hash (Argon2 atau bcrypt).
- Multi-factor authentication wajib untuk admin klien dan auditor. Opsional untuk peran lain.
- Token JWT dengan masa berlaku pendek (15 menit) dan refresh token yang bisa dicabut.
- Sesi dikunci setelah 5 kali gagal login. Notifikasi dikirim ke email pengguna.
- Reset password lewat tautan sekali pakai yang kedaluwarsa dalam 30 menit.

## 2. Otorisasi
- RBAC sesuai `rbac.md`. Setiap endpoint menyatakan peran yang diizinkan.
- Pengecekan izin dilakukan di server, bukan hanya di tampilan.
- Pengguna hanya bisa mengakses tenant yang terdaftar untuk dirinya.

## 3. Isolasi tenant
- Setiap tenant memiliki database sendiri (ADR-002).
- Koneksi database diambil dari control plane. Kredensial disimpan di secret manager, bukan di kode atau konfigurasi.
- Akun database per tenant hanya punya izin ke database tenant tersebut.
- Pengujian otomatis memastikan token tenant A tidak bisa membaca data tenant B.

## 4. Enkripsi
- TLS 1.2 atau lebih baru untuk semua koneksi, termasuk ke database dan Redis.
- Enkripsi at rest di level disk dan object storage.
- Data sensitif tambahan (hasil tenko detail, nomor HP driver) dienkripsi di level kolom.
- Kunci enkripsi dirotasi minimal setahun sekali.

## 5. Secret dan konfigurasi
- Secret tidak boleh masuk ke repository. Pemindaian secret berjalan di setiap commit.
- Variabel lingkungan dikelola lewat secret manager.
- Environment dev tidak memakai data produksi.

## 6. Audit log
- Mencatat: perubahan konfigurasi, hasil dan revisi tenko, keputusan trip ditahan, perubahan role, login gagal berulang, dan akses ekspor data.
- Audit log hanya bisa ditambah. Akun aplikasi tidak punya izin UPDATE atau DELETE.
- Audit log disimpan terpisah secara logis dan dapat diekspor oleh auditor.

## 7. Aplikasi dan API
- Validasi input di setiap endpoint. Tolak field yang tidak dikenal.
- Rate limit per token dan per IP. Default 100 request per menit untuk API, dan sesuai kontrak untuk ingestion.
- Proteksi terhadap SQL injection lewat query parameter dan ORM.
- Header keamanan: HSTS, CSP, X-Content-Type-Options, dan Referrer-Policy.
- CORS dibatasi ke domain web resmi.
- Ekspor file dibuat dengan tautan sementara yang kedaluwarsa dalam 15 menit.

## 8. App Android
- Token disimpan di Android Keystore.
- Tidak ada data sensitif di log.
- Tidak ada penyimpanan kredensial di shared preferences tanpa enkripsi.
- Pemeriksaan root dan emulator sebagai peringatan, bukan pemblokiran, di tahap awal.
- Android App Bundle ditandatangani dan build release memakai ProGuard atau R8.

## 9. Dependensi dan build
- Pemindaian dependensi (SCA) di CI. Kerentanan kritikal memblokir rilis.
- Lockfile wajib dikomit.
- Image container dipindai sebelum deploy.

## 10. Respons insiden
- Setiap insiden keamanan dicatat dengan tingkat keparahan.
- Kebocoran data dilaporkan ke klien dalam waktu yang diatur kontrak dan sesuai regulasi PDP.
- Ada prosedur rotasi kredensial dan pencabutan token.

## 11. Pengujian keamanan
- Pentest sebelum rilis ke klien pertama dan minimal setahun sekali setelahnya.
- Uji isolasi tenant otomatis di setiap rilis.
- Tinjauan kode untuk perubahan di modul auth, tenko, dan ekspor.
